import { Router } from "express";
import { z } from "zod";
import { prisma } from "./prisma.js";
import { requireAuth, requireRole, type AuthenticatedRequest } from "./middleware.js";

const router = Router();

const ALLOWED_ROLES = ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CUSTOMER_PUSAT"] as const;
const SUPER_ROLES = ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"] as const;

const branchBodySchema = z.object({
  name: z.string().min(1).max(100).trim(),
  city: z.string().max(100).trim().optional(),
  province: z.string().max(100).trim().optional(),
  address: z.string().max(500).trim().optional(),
  picName: z.string().max(100).trim().optional(),
  picPhone: z.string().max(20).trim().optional(),
  picEmail: z.string().email().trim().optional().or(z.literal("")),
  status: z.enum(["Active", "Inactive"]).optional(),
  customerId: z.number().int().positive().nullable().optional(),
});

// Kembalikan customerId scope: null = akses global, number = hanya customer itu
async function getScope(req: AuthenticatedRequest): Promise<number | null> {
  if ((SUPER_ROLES as readonly string[]).includes(req.auth?.roleName ?? "")) return null;
  const user = await prisma.user.findUnique({
    where: { id: req.auth!.userId },
    select: { customerId: true },
  });
  return user?.customerId ?? -1;
}

const BRANCH_INCLUDE = {
  customer: {
    select: {
      id: true,
      companyName: true,
      users: {
        where: { role: { name: "ADMIN_CUSTOMER_PUSAT" } },
        select: { id: true, fullName: true },
        take: 1,
      },
    },
  },
  warehouses: { select: { _count: { select: { stocks: true } } } },
  _count: { select: { warehouses: true, vehicles: true, users: true } },
} as const;

const branchShape = (b: any) => ({
  id: b.id,
  name: b.name,
  city: b.city ?? "",
  province: b.province ?? "",
  address: b.address ?? "",
  picName: b.picName ?? "",
  picPhone: b.picPhone ?? "",
  picEmail: b.picEmail ?? "",
  status: b.status,
  adminNames: (b.customer?.users ?? []).map((u: any) => u.fullName as string),
  stock_items_count: (b.warehouses ?? []).reduce((sum: number, w: any) => sum + (w._count?.stocks ?? 0), 0),
  warehouse_count: b._count.warehouses,
  vehicle_count: b._count.vehicles,
  user_count: b._count.users,
});

// GET /branches
router.get("/", requireAuth, async (req: AuthenticatedRequest, res) => {
  if (req.auth?.roleName === "ADMIN_CABANG") {
    const user = await prisma.user.findUnique({ where: { id: req.auth.userId }, select: { branchId: true } });
    const branches = await prisma.branch.findMany({
      where: user?.branchId ? { id: user.branchId } : { id: -1 },
      orderBy: { name: "asc" },
      include: BRANCH_INCLUDE,
    });
    return res.json(branches.map(branchShape));
  }
  const scope = await getScope(req);
  const branches = await prisma.branch.findMany({
    where: scope !== null ? { customerId: scope } : undefined,
    orderBy: { name: "asc" },
    include: BRANCH_INCLUDE,
  });
  return res.json(branches.map(branchShape));
});

// POST /branches
router.post("/", requireAuth, requireRole([...ALLOWED_ROLES]), async (req: AuthenticatedRequest, res) => {
  const parsed = branchBodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.flatten() });

  const scope = await getScope(req);
  let customerId: number;
  if (scope !== null) {
    if (scope === -1) return res.status(403).json({ error: "NO_CUSTOMER" });
    customerId = scope;
  } else {
    if (!parsed.data.customerId) return res.status(400).json({ error: "CUSTOMER_REQUIRED" });
    customerId = parsed.data.customerId;
  }

  const branch = await prisma.branch.create({
    data: {
      name: parsed.data.name,
      customerId,
      city: parsed.data.city || null,
      province: parsed.data.province || null,
      address: parsed.data.address || null,
      picName: parsed.data.picName || null,
      picPhone: parsed.data.picPhone || null,
      picEmail: parsed.data.picEmail || null,
      status: parsed.data.status ?? "Active",
    },
    include: BRANCH_INCLUDE,
  });

  return res.status(201).json(branchShape(branch));
});

// PUT /branches/:id
router.put("/:id", requireAuth, requireRole([...ALLOWED_ROLES]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const parsed = branchBodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.flatten() });

  const existing = await prisma.branch.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: "NOT_FOUND" });

  const scope = await getScope(req);
  if (scope !== null && existing.customerId !== scope) return res.status(403).json({ error: "FORBIDDEN" });

  const updated = await prisma.branch.update({
    where: { id },
    data: {
      name: parsed.data.name,
      city: parsed.data.city ?? existing.city,
      province: parsed.data.province ?? existing.province,
      address: parsed.data.address ?? existing.address,
      picName: parsed.data.picName ?? existing.picName,
      picPhone: parsed.data.picPhone ?? existing.picPhone,
      picEmail: parsed.data.picEmail !== undefined ? (parsed.data.picEmail || null) : existing.picEmail,
      status: parsed.data.status ?? existing.status,
    },
    include: BRANCH_INCLUDE,
  });

  return res.json(branchShape(updated));
});

// DELETE /branches/:id
router.delete("/:id", requireAuth, requireRole([...ALLOWED_ROLES]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const existing = await prisma.branch.findUnique({
    where: { id },
    include: { _count: { select: { warehouses: true, vehicles: true, users: true } } },
  });
  if (!existing) return res.status(404).json({ error: "NOT_FOUND" });

  const scope = await getScope(req);
  if (scope !== null && existing.customerId !== scope) return res.status(403).json({ error: "FORBIDDEN" });

  if (existing._count.warehouses > 0 || existing._count.vehicles > 0 || existing._count.users > 0) {
    return res.status(409).json({
      error: "BRANCH_IN_USE",
      warehouses: existing._count.warehouses,
      vehicles: existing._count.vehicles,
      users: existing._count.users,
    });
  }

  await prisma.branch.delete({ where: { id } });
  return res.status(204).end();
});

export default router;
