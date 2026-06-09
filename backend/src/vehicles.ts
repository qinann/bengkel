import { Router } from "express";
import { z } from "zod";
import { prisma } from "./prisma.js";
import { requireAuth, requireRole, type AuthenticatedRequest } from "./middleware.js";

const router = Router();

const ISS_ROLES = ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"] as const;
const MANAGE_ROLES = ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG", "ADMIN_GUDANG"] as const;

const vehicleBodySchema = z.object({
  plateNumber: z.string().min(1).max(20).trim(),
  unitNumber: z.string().max(50).trim().optional(),
  type: z.string().max(50).trim().optional(),
  brand: z.string().max(50).trim().optional(),
  model: z.string().max(50).trim().optional(),
  year: z.number().int().min(1900).optional().nullable(),
  chassisNumber: z.string().max(50).trim().optional(),
  engineNumber: z.string().max(50).trim().optional(),
  branchId: z.number().int().positive(),
  lastKm: z.number().int().min(0).optional(),
  nextServiceAt: z.string().datetime().optional().nullable(),
  status: z.enum(["AKTIF", "MAINTENANCE", "NONAKTIF", "RUSAK", "DIJUAL"]).optional(),
  notes: z.string().max(500).trim().optional(),
});

const VEHICLE_INCLUDE = {
  branch: { select: { id: true, name: true } },
  customer: { select: { id: true, companyName: true } },
} as const;

const vehicleShape = (v: any) => ({
  id: v.id,
  plateNumber: v.plateNumber,
  unitNumber: v.unitNumber ?? "",
  type: v.type ?? "",
  brand: v.brand ?? "",
  model: v.model ?? "",
  year: v.year ?? null,
  chassisNumber: v.chassisNumber ?? "",
  engineNumber: v.engineNumber ?? "",
  branchId: v.branchId,
  branch: v.branch ? { id: v.branch.id, name: v.branch.name } : null,
  customerId: v.customerId ?? null,
  customer: v.customer ? { id: v.customer.id, companyName: v.customer.companyName } : null,
  lastKm: v.lastKm,
  nextServiceAt: v.nextServiceAt?.toISOString() ?? null,
  status: v.status,
  notes: v.notes ?? "",
});

async function getWhere(req: AuthenticatedRequest): Promise<any> {
  const role = req.auth?.roleName ?? "";
  if ((ISS_ROLES as readonly string[]).includes(role)) return {};
  if (role === "ADMIN_CABANG" || role === "ADMIN_GUDANG" || role === "TEKNISI") {
    const user = await prisma.user.findUnique({ where: { id: req.auth!.userId }, select: { branchId: true } });
    return user?.branchId ? { branchId: user.branchId } : { id: -1 };
  }
  const user = await prisma.user.findUnique({ where: { id: req.auth!.userId }, select: { customerId: true } });
  return user?.customerId ? { customerId: user.customerId } : { id: -1 };
}

async function checkAccess(req: AuthenticatedRequest, vehicle: { branchId: number; customerId: number | null }): Promise<boolean> {
  const role = req.auth?.roleName ?? "";
  if ((ISS_ROLES as readonly string[]).includes(role)) return true;
  if (role === "ADMIN_CABANG" || role === "ADMIN_GUDANG") {
    const user = await prisma.user.findUnique({ where: { id: req.auth!.userId }, select: { branchId: true } });
    return user?.branchId === vehicle.branchId;
  }
  const user = await prisma.user.findUnique({ where: { id: req.auth!.userId }, select: { customerId: true } });
  return !!user?.customerId && user.customerId === vehicle.customerId;
}

// GET /vehicles
router.get("/", requireAuth, async (req: AuthenticatedRequest, res) => {
  const where = await getWhere(req);
  const vehicles = await prisma.vehicle.findMany({
    where,
    orderBy: { plateNumber: "asc" },
    include: VEHICLE_INCLUDE,
  });
  return res.json(vehicles.map(vehicleShape));
});

// POST /vehicles
router.post("/", requireAuth, requireRole([...MANAGE_ROLES]), async (req: AuthenticatedRequest, res) => {
  const parsed = vehicleBodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.flatten() });

  const branch = await prisma.branch.findUnique({ where: { id: parsed.data.branchId }, select: { customerId: true } });
  if (!branch) return res.status(400).json({ error: "BRANCH_NOT_FOUND" });

  const allowed = await checkAccess(req, { branchId: parsed.data.branchId, customerId: branch.customerId });
  if (!allowed) return res.status(403).json({ error: "FORBIDDEN" });

  const vehicle = await prisma.vehicle.create({
    data: {
      plateNumber: parsed.data.plateNumber,
      unitNumber: parsed.data.unitNumber || null,
      type: parsed.data.type || null,
      brand: parsed.data.brand || null,
      model: parsed.data.model || null,
      year: parsed.data.year ?? null,
      chassisNumber: parsed.data.chassisNumber || null,
      engineNumber: parsed.data.engineNumber || null,
      branchId: parsed.data.branchId,
      customerId: branch.customerId,
      lastKm: parsed.data.lastKm ?? 0,
      nextServiceAt: parsed.data.nextServiceAt ? new Date(parsed.data.nextServiceAt) : null,
      status: parsed.data.status ?? "AKTIF",
      notes: parsed.data.notes || null,
    },
    include: VEHICLE_INCLUDE,
  });

  return res.status(201).json(vehicleShape(vehicle));
});

// PUT /vehicles/:id
router.put("/:id", requireAuth, requireRole([...MANAGE_ROLES]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const parsed = vehicleBodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.flatten() });

  const existing = await prisma.vehicle.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: "NOT_FOUND" });

  const allowed = await checkAccess(req, { branchId: existing.branchId, customerId: existing.customerId });
  if (!allowed) return res.status(403).json({ error: "FORBIDDEN" });

  const updated = await prisma.vehicle.update({
    where: { id },
    data: {
      plateNumber: parsed.data.plateNumber,
      unitNumber: parsed.data.unitNumber !== undefined ? (parsed.data.unitNumber || null) : existing.unitNumber,
      type: parsed.data.type !== undefined ? (parsed.data.type || null) : existing.type,
      brand: parsed.data.brand !== undefined ? (parsed.data.brand || null) : existing.brand,
      model: parsed.data.model !== undefined ? (parsed.data.model || null) : existing.model,
      year: parsed.data.year !== undefined ? parsed.data.year : existing.year,
      chassisNumber: parsed.data.chassisNumber !== undefined ? (parsed.data.chassisNumber || null) : existing.chassisNumber,
      engineNumber: parsed.data.engineNumber !== undefined ? (parsed.data.engineNumber || null) : existing.engineNumber,
      lastKm: parsed.data.lastKm !== undefined ? parsed.data.lastKm : existing.lastKm,
      nextServiceAt: parsed.data.nextServiceAt !== undefined ? (parsed.data.nextServiceAt ? new Date(parsed.data.nextServiceAt) : null) : existing.nextServiceAt,
      status: parsed.data.status ?? existing.status,
      notes: parsed.data.notes !== undefined ? (parsed.data.notes || null) : existing.notes,
    },
    include: VEHICLE_INCLUDE,
  });

  return res.json(vehicleShape(updated));
});

// DELETE /vehicles/:id
router.delete("/:id", requireAuth, requireRole([...MANAGE_ROLES]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const existing = await prisma.vehicle.findUnique({
    where: { id },
    include: { _count: { select: { workOrders: true } } },
  });
  if (!existing) return res.status(404).json({ error: "NOT_FOUND" });

  const allowed = await checkAccess(req, { branchId: existing.branchId, customerId: existing.customerId });
  if (!allowed) return res.status(403).json({ error: "FORBIDDEN" });

  if (existing._count.workOrders > 0) {
    return res.status(409).json({ error: "VEHICLE_HAS_WORK_ORDERS", count: existing._count.workOrders });
  }

  await prisma.vehicle.delete({ where: { id } });
  return res.status(204).end();
});

export default router;
