import { Router } from "express";
import { z } from "zod";
import { prisma } from "./prisma.js";
import { requireAuth, requireRole, type AuthenticatedRequest } from "./middleware.js";

const router = Router();

const ALLOWED_ROLES = ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG"] as const;
const SUPER_ROLES = ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"] as const;

const warehouseBodySchema = z.object({
  name: z.string().min(1).max(100).trim(),
  type: z.enum(["ISS_PUSAT", "CABANG", "CUSTOMER", "SUPPLIER"]),
  branchId: z.number().int().positive().nullable().optional(),
  address: z.string().max(500).trim().optional(),
  picName: z.string().max(100).trim().optional(),
  picPhone: z.string().max(20).trim().optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
  customerId: z.number().int().positive().nullable().optional(),
});

async function getScope(req: AuthenticatedRequest): Promise<number | null> {
  if ((SUPER_ROLES as readonly string[]).includes(req.auth?.roleName ?? "")) return null;
  const user = await prisma.user.findUnique({
    where: { id: req.auth!.userId },
    select: { customerId: true },
  });
  return user?.customerId ?? -1;
}

const WAREHOUSE_INCLUDE = {
  branch: { select: { id: true, name: true } },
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
  _count: { select: { stocks: true } },
} as const;

const warehouseShape = (w: any) => ({
  id: w.id,
  name: w.name,
  type: w.type,
  branch: w.branch ? { id: w.branch.id, name: w.branch.name } : null,
  adminNames: (w.customer?.users ?? []).map((u: any) => u.fullName as string),
  address: w.address ?? "",
  picName: w.picName ?? "",
  picPhone: w.picPhone ?? "",
  status: w.status,
  stock_items_count: w._count?.stocks ?? 0,
});

// GET /warehouses
router.get("/", requireAuth, async (req: AuthenticatedRequest, res) => {
  if (req.auth?.roleName === "ADMIN_CABANG") {
    const user = await prisma.user.findUnique({ where: { id: req.auth.userId }, select: { branchId: true } });
    const warehouses = await prisma.warehouse.findMany({
      where: user?.branchId ? { branchId: user.branchId } : { id: -1 },
      orderBy: { name: "asc" },
      include: WAREHOUSE_INCLUDE,
    });
    return res.json(warehouses.map(warehouseShape));
  }
  if (req.auth?.roleName === "ADMIN_GUDANG") {
    const user = await prisma.user.findUnique({ where: { id: req.auth.userId }, select: { warehouseId: true } });
    const warehouses = user?.warehouseId
      ? await prisma.warehouse.findMany({ where: { id: user.warehouseId }, include: WAREHOUSE_INCLUDE })
      : [];
    return res.json(warehouses.map(warehouseShape));
  }
  const scope = await getScope(req);
  const warehouses = await prisma.warehouse.findMany({
    where: scope !== null ? { customerId: scope } : undefined,
    orderBy: { name: "asc" },
    include: WAREHOUSE_INCLUDE,
  });
  return res.json(warehouses.map(warehouseShape));
});

// POST /warehouses
router.post("/", requireAuth, requireRole([...ALLOWED_ROLES]), async (req: AuthenticatedRequest, res) => {
  const parsed = warehouseBodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.flatten() });

  // ADMIN_CABANG: buat gudang khusus untuk branch mereka
  if (req.auth?.roleName === "ADMIN_CABANG") {
    const cabangUser = await prisma.user.findUnique({ where: { id: req.auth.userId }, select: { branchId: true } });
    if (!cabangUser?.branchId) return res.status(403).json({ error: "FORBIDDEN" });
    const branch = await prisma.branch.findUnique({ where: { id: cabangUser.branchId }, select: { customerId: true } });
    const warehouse = await prisma.warehouse.create({
      data: {
        name: parsed.data.name,
        type: "CABANG",
        branchId: cabangUser.branchId,
        customerId: branch?.customerId ?? null,
        address: parsed.data.address || null,
        picName: parsed.data.picName || null,
        picPhone: parsed.data.picPhone || null,
        status: parsed.data.status ?? "ACTIVE",
      },
      include: WAREHOUSE_INCLUDE,
    });
    return res.status(201).json(warehouseShape(warehouse));
  }

  const scope = await getScope(req);
  if (scope === -1) return res.status(403).json({ error: "NO_CUSTOMER" });

  const effectiveCustomerId = scope !== null ? scope : (parsed.data.customerId ?? null);
  if (scope === null && !effectiveCustomerId) return res.status(400).json({ error: "CUSTOMER_REQUIRED" });

  // Jika branchId diberikan, pastikan branch milik customer yang sama
  if (parsed.data.branchId && effectiveCustomerId !== null) {
    const branch = await prisma.branch.findUnique({ where: { id: parsed.data.branchId }, select: { customerId: true } });
    if (!branch || branch.customerId !== effectiveCustomerId) return res.status(403).json({ error: "FORBIDDEN" });
  }

  const warehouse = await prisma.warehouse.create({
    data: {
      name: parsed.data.name,
      type: parsed.data.type,
      branchId: parsed.data.branchId ?? null,
      customerId: effectiveCustomerId ?? undefined,
      address: parsed.data.address || null,
      picName: parsed.data.picName || null,
      picPhone: parsed.data.picPhone || null,
      status: parsed.data.status ?? "ACTIVE",
    },
    include: WAREHOUSE_INCLUDE,
  });

  return res.status(201).json(warehouseShape(warehouse));
});

// PUT /warehouses/:id
router.put("/:id", requireAuth, requireRole([...ALLOWED_ROLES, "ADMIN_GUDANG"]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const parsed = warehouseBodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.flatten() });

  const existing = await prisma.warehouse.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: "NOT_FOUND" });

  // ADMIN_GUDANG: can only edit their own assigned warehouse
  if (req.auth?.roleName === "ADMIN_GUDANG") {
    const gudangUser = await prisma.user.findUnique({ where: { id: req.auth.userId }, select: { warehouseId: true } });
    if (!gudangUser?.warehouseId || existing.id !== gudangUser.warehouseId) {
      return res.status(403).json({ error: "FORBIDDEN" });
    }
    const updated = await prisma.warehouse.update({
      where: { id },
      data: {
        name: parsed.data.name,
        address: parsed.data.address ?? existing.address,
        picName: parsed.data.picName ?? existing.picName,
        picPhone: parsed.data.picPhone ?? existing.picPhone,
        status: parsed.data.status ?? existing.status,
      },
      include: WAREHOUSE_INCLUDE,
    });
    return res.json(warehouseShape(updated));
  }

  // ADMIN_CABANG: can only edit warehouses within their own branch
  if (req.auth?.roleName === "ADMIN_CABANG") {
    const cabangUser = await prisma.user.findUnique({ where: { id: req.auth.userId }, select: { branchId: true } });
    if (!cabangUser?.branchId || existing.branchId !== cabangUser.branchId) {
      return res.status(403).json({ error: "FORBIDDEN" });
    }
    const updated = await prisma.warehouse.update({
      where: { id },
      data: {
        name: parsed.data.name,
        address: parsed.data.address ?? existing.address,
        picName: parsed.data.picName ?? existing.picName,
        picPhone: parsed.data.picPhone ?? existing.picPhone,
        status: parsed.data.status ?? existing.status,
      },
      include: WAREHOUSE_INCLUDE,
    });
    return res.json(warehouseShape(updated));
  }

  const scope = await getScope(req);
  if (scope !== null && existing.customerId !== scope) return res.status(403).json({ error: "FORBIDDEN" });

  if (parsed.data.branchId && scope !== null) {
    const branch = await prisma.branch.findUnique({ where: { id: parsed.data.branchId }, select: { customerId: true } });
    if (!branch || branch.customerId !== scope) return res.status(403).json({ error: "FORBIDDEN" });
  }

  const updated = await prisma.warehouse.update({
    where: { id },
    data: {
      name: parsed.data.name,
      type: parsed.data.type,
      branchId: parsed.data.branchId !== undefined ? parsed.data.branchId : existing.branchId,
      address: parsed.data.address ?? existing.address,
      picName: parsed.data.picName ?? existing.picName,
      picPhone: parsed.data.picPhone ?? existing.picPhone,
      status: parsed.data.status ?? existing.status,
    },
    include: WAREHOUSE_INCLUDE,
  });

  return res.json(warehouseShape(updated));
});

// DELETE /warehouses/:id
router.delete("/:id", requireAuth, requireRole([...ALLOWED_ROLES]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const existing = await prisma.warehouse.findUnique({
    where: { id },
    include: { _count: { select: { stocks: true } } },
  });
  if (!existing) return res.status(404).json({ error: "NOT_FOUND" });

  if (req.auth?.roleName === "ADMIN_CABANG") {
    const cabangUser = await prisma.user.findUnique({ where: { id: req.auth.userId }, select: { branchId: true } });
    if (!cabangUser?.branchId || existing.branchId !== cabangUser.branchId) {
      return res.status(403).json({ error: "FORBIDDEN" });
    }
  } else {
    const scope = await getScope(req);
    if (scope !== null && existing.customerId !== scope) return res.status(403).json({ error: "FORBIDDEN" });
  }

  if (existing._count.stocks > 0) {
    return res.status(409).json({ error: "WAREHOUSE_HAS_STOCK", count: existing._count.stocks });
  }

  await prisma.warehouse.delete({ where: { id } });
  return res.status(204).end();
});

export default router;
