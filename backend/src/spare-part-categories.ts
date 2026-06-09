import { Router } from "express";
import { z } from "zod";
import { prisma } from "./prisma.js";
import { requireAuth, requireRole, type AuthenticatedRequest } from "./middleware.js";

const router = Router();

const ALLOWED_ROLES = ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"] as const;

const categoryBodySchema = z.object({
  name: z.string().min(1).max(100).trim(),
});

// GET /spare-part-categories — semua role yang login bisa lihat
router.get("/", requireAuth, async (_req, res) => {
  const categories = await prisma.sparePartCategory.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { spareParts: true } } },
  });
  return res.json(
    categories.map((c) => ({
      id: c.id,
      name: c.name,
      spare_parts_count: c._count.spareParts,
    })),
  );
});

// POST /spare-part-categories
router.post("/", requireAuth, requireRole([...ALLOWED_ROLES]), async (req: AuthenticatedRequest, res) => {
  const parsed = categoryBodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.flatten() });

  const existing = await prisma.sparePartCategory.findUnique({ where: { name: parsed.data.name } });
  if (existing) return res.status(409).json({ error: "DUPLICATE_NAME" });

  const category = await prisma.sparePartCategory.create({ data: { name: parsed.data.name } });
  return res.status(201).json({ id: category.id, name: category.name, spare_parts_count: 0 });
});

// PUT /spare-part-categories/:id
router.put("/:id", requireAuth, requireRole([...ALLOWED_ROLES]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const parsed = categoryBodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.flatten() });

  const existing = await prisma.sparePartCategory.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: "NOT_FOUND" });

  const duplicate = await prisma.sparePartCategory.findFirst({
    where: { name: parsed.data.name, NOT: { id } },
  });
  if (duplicate) return res.status(409).json({ error: "DUPLICATE_NAME" });

  const updated = await prisma.sparePartCategory.update({
    where: { id },
    data: { name: parsed.data.name },
    include: { _count: { select: { spareParts: true } } },
  });
  return res.json({ id: updated.id, name: updated.name, spare_parts_count: updated._count.spareParts });
});

// DELETE /spare-part-categories/:id — hanya Super Admin
router.delete("/:id", requireAuth, requireRole(["SUPER_ADMIN_ISS"]), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const existing = await prisma.sparePartCategory.findUnique({
    where: { id },
    include: { _count: { select: { spareParts: true } } },
  });
  if (!existing) return res.status(404).json({ error: "NOT_FOUND" });
  if (existing._count.spareParts > 0) {
    return res.status(409).json({ error: "CATEGORY_HAS_SPARE_PARTS", count: existing._count.spareParts });
  }

  await prisma.sparePartCategory.delete({ where: { id } });
  return res.status(204).end();
});

export default router;
