import { Router } from "express";
import { z } from "zod";
import { prisma } from "./prisma.js";
import { requireAuth, requireRole, type AuthenticatedRequest } from "./middleware.js";

const router = Router();

const ISS_ROLES = ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"] as const;
const MANAGE_ROLES = ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG", "ADMIN_GUDANG", "TEKNISI"] as const;

const sparePartItemSchema = z.object({
  sparePartId: z.number().int().positive(),
  quantity: z.number().int().positive(),
  scheduleIntervalDays: z.number().int().min(0).optional().nullable(),
  scheduleIntervalKm: z.number().int().min(0).optional().nullable(),
});

const workOrderBodySchema = z.object({
  vehicleId: z.number().int().positive(),
  branchId: z.number().int().positive(),
  vehicleKm: z.number().int().min(0).optional(),
  jobType: z.enum(["PREVENTIVE_MAINTENANCE", "CORRECTIVE_MAINTENANCE", "EMERGENCY_REPAIR", "ROUTINE_SERVICE", "REPLACEMENT_PART", "INSPECTION"]),
  complaint: z.string().max(1000).trim().optional(),
  priority: z.enum(["NORMAL", "URGENT", "CRITICAL"]).optional(),
  technicianId: z.number().int().positive().nullable().optional(),
  estimatedCost: z.number().int().min(0).optional(),
  status: z.enum(["DRAFT", "OPEN", "ASSIGNED", "IN_PROGRESS", "WAITING_SPARE_PART", "COMPLETED", "APPROVED", "CANCELLED"]).optional(),
  resultNotes: z.string().max(1000).trim().optional(),
  spareParts: z.array(sparePartItemSchema).optional(),
});

async function generateWorkOrderNo(): Promise<string> {
  const now = new Date();
  const prefix = `WO-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const last = await prisma.workOrder.findFirst({
    where: { workOrderNo: { startsWith: prefix } },
    orderBy: { workOrderNo: "desc" },
  });
  const seq = last ? parseInt(last.workOrderNo.slice(-4)) + 1 : 1;
  return `${prefix}-${String(seq).padStart(4, "0")}`;
}

async function generateStockOutNo(): Promise<string> {
  const now = new Date();
  const prefix = `SO-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const last = await prisma.stockOut.findFirst({
    where: { transactionNo: { startsWith: prefix } },
    orderBy: { transactionNo: "desc" },
  });
  const seq = last ? parseInt(last.transactionNo.slice(-4)) + 1 : 1;
  return `${prefix}-${String(seq).padStart(4, "0")}`;
}

async function checkStock(
  branchId: number,
  spParts: { sparePartId: number; quantity: number }[]
): Promise<{ ok: boolean; insufficient: { name: string; required: number; available: number }[] }> {
  if (spParts.length === 0) return { ok: true, insufficient: [] };

  // Hanya cek stok di warehouse milik branch WO ini
  const branchWhs = await prisma.warehouse.findMany({ where: { branchId }, select: { id: true } });
  const warehouseIds = branchWhs.map((w) => w.id);
  if (warehouseIds.length === 0) return { ok: true, insufficient: [] };

  const insufficient: { name: string; required: number; available: number }[] = [];
  for (const sp of spParts) {
    const agg = await prisma.inventoryStock.aggregate({
      where: { sparePartId: sp.sparePartId, warehouseId: { in: warehouseIds } },
      _sum: { quantity: true },
    });
    const available = agg._sum.quantity ?? 0;
    if (available < sp.quantity) {
      const part = await prisma.sparePart.findUnique({ where: { id: sp.sparePartId }, select: { name: true } });
      insufficient.push({ name: part?.name ?? `Part #${sp.sparePartId}`, required: sp.quantity, available });
    }
  }
  return { ok: insufficient.length === 0, insufficient };
}

async function createWorkOrderStockOut(workOrder: any, officerId: number): Promise<void> {
  const spParts = (workOrder.spareParts ?? []).filter((sp: any) => sp.sparePartId && sp.quantity > 0);
  if (spParts.length === 0) return;

  // Cari semua warehouse milik branch WO ini
  const branchWhs = await prisma.warehouse.findMany({
    where: { branchId: workOrder.branchId },
    select: { id: true },
    orderBy: { id: "asc" },
  });
  if (branchWhs.length === 0) return;

  const branchWhIds = branchWhs.map((w) => w.id);
  const primaryWhId = branchWhs[0].id;

  const transactionNo = await generateStockOutNo();

  await prisma.$transaction(async (tx) => {
    await tx.stockOut.create({
      data: {
        transactionNo,
        warehouseId: primaryWhId,
        branchId: workOrder.branchId,
        vehicleId: workOrder.vehicleId ?? null,
        workOrderId: workOrder.id,
        officerId,
        notes: `Auto dari Work Order ${workOrder.workOrderNo}`,
        items: {
          create: spParts.map((sp: any) => ({
            sparePartId: sp.sparePartId,
            quantity: sp.quantity,
          })),
        },
      },
    });

    // Per spare part: kurangi dari warehouse branch dengan stok terbanyak
    for (const sp of spParts) {
      const bestStock = await tx.inventoryStock.findFirst({
        where: { sparePartId: sp.sparePartId, warehouseId: { in: branchWhIds }, quantity: { gt: 0 } },
        orderBy: { quantity: "desc" },
      });
      if (bestStock) {
        await tx.inventoryStock.update({
          where: { id: bestStock.id },
          data: { quantity: { decrement: sp.quantity } },
        });
      } else {
        // Stok 0 — upsert ke warehouse utama (quantity bisa negatif)
        await tx.inventoryStock.upsert({
          where: { warehouseId_sparePartId: { warehouseId: primaryWhId, sparePartId: sp.sparePartId } },
          update: { quantity: { decrement: sp.quantity } },
          create: { warehouseId: primaryWhId, sparePartId: sp.sparePartId, quantity: -sp.quantity },
        });
      }
    }
  });
}

const WO_INCLUDE = {
  vehicle: { select: { id: true, plateNumber: true, brand: true, model: true, customerId: true, lastKm: true } },
  branch: { select: { id: true, name: true } },
  technician: { select: { id: true, fullName: true } },
  spareParts: {
    include: {
      sparePart: { select: { id: true, partCode: true, name: true, unit: true, sellPrice: true } },
    },
  },
} as const;

const woShape = (w: any) => ({
  id: w.id,
  workOrderNo: w.workOrderNo,
  vehicleId: w.vehicleId,
  vehicle: w.vehicle
    ? { id: w.vehicle.id, plateNumber: w.vehicle.plateNumber, brand: w.vehicle.brand ?? "", model: w.vehicle.model ?? "", lastKm: w.vehicle.lastKm }
    : null,
  branchId: w.branchId,
  branch: w.branch ? { id: w.branch.id, name: w.branch.name } : null,
  vehicleKm: w.vehicleKm,
  jobType: w.jobType,
  complaint: w.complaint ?? "",
  priority: w.priority,
  technicianId: w.technicianId ?? null,
  technician: w.technician ? { id: w.technician.id, fullName: w.technician.fullName } : null,
  estimatedCost: w.estimatedCost,
  status: w.status,
  resultNotes: w.resultNotes ?? "",
  completedAt: w.completedAt?.toISOString() ?? null,
  createdAt: w.createdAt.toISOString(),
  spareParts: (w.spareParts ?? []).map((sp: any) => ({
    id: sp.id,
    sparePartId: sp.sparePartId,
    sparePart: sp.sparePart
      ? { id: sp.sparePart.id, partCode: sp.sparePart.partCode, name: sp.sparePart.name, unit: sp.sparePart.unit ?? "", sellPrice: sp.sparePart.sellPrice }
      : null,
    quantity: sp.quantity,
    scheduleIntervalDays: sp.scheduleIntervalDays ?? null,
    scheduleIntervalKm: sp.scheduleIntervalKm ?? null,
  })),
});

async function getWhere(req: AuthenticatedRequest): Promise<any> {
  const role = req.auth?.roleName ?? "";
  if ((ISS_ROLES as readonly string[]).includes(role)) return {};
  if (role === "ADMIN_CABANG" || role === "ADMIN_GUDANG" || role === "TEKNISI") {
    const user = await prisma.user.findUnique({ where: { id: req.auth!.userId }, select: { branchId: true } });
    return user?.branchId ? { branchId: user.branchId } : { id: -1 };
  }
  const user = await prisma.user.findUnique({ where: { id: req.auth!.userId }, select: { customerId: true } });
  return user?.customerId ? { vehicle: { customerId: user.customerId } } : { id: -1 };
}

async function checkAccess(req: AuthenticatedRequest, branchId: number, vehicleCustomerId: number | null): Promise<boolean> {
  const role = req.auth?.roleName ?? "";
  if ((ISS_ROLES as readonly string[]).includes(role)) return true;
  if (role === "ADMIN_CABANG" || role === "ADMIN_GUDANG" || role === "TEKNISI") {
    const user = await prisma.user.findUnique({ where: { id: req.auth!.userId }, select: { branchId: true } });
    return user?.branchId === branchId;
  }
  const user = await prisma.user.findUnique({ where: { id: req.auth!.userId }, select: { customerId: true } });
  return !!user?.customerId && user.customerId === vehicleCustomerId;
}

// GET /work-orders
router.get("/", requireAuth, async (req: AuthenticatedRequest, res) => {
  const where = await getWhere(req);
  const workOrders = await prisma.workOrder.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: WO_INCLUDE,
  });
  return res.json(workOrders.map(woShape));
});

// POST /work-orders
router.post("/", requireAuth, requireRole([...MANAGE_ROLES]), async (req: AuthenticatedRequest, res) => {
  const parsed = workOrderBodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.flatten() });

  const vehicle = await prisma.vehicle.findUnique({ where: { id: parsed.data.vehicleId }, select: { branchId: true, customerId: true, lastKm: true } });
  if (!vehicle) return res.status(400).json({ error: "VEHICLE_NOT_FOUND" });

  const allowed = await checkAccess(req, vehicle.branchId, vehicle.customerId);
  if (!allowed) return res.status(403).json({ error: "FORBIDDEN" });

  // Cek stok jika ada spare part — tolak jika stok tidak cukup
  if (parsed.data.spareParts?.length) {
    const stock = await checkStock(
      parsed.data.branchId,
      parsed.data.spareParts.map((sp) => ({ sparePartId: sp.sparePartId, quantity: sp.quantity }))
    );
    if (!stock.ok) return res.status(409).json({ error: "INSUFFICIENT_STOCK", details: stock.insufficient });
  }

  const workOrderNo = await generateWorkOrderNo();

  const workOrder = await prisma.workOrder.create({
    data: {
      workOrderNo,
      vehicleId: parsed.data.vehicleId,
      branchId: parsed.data.branchId,
      vehicleKm: parsed.data.vehicleKm ?? 0,
      vehicleKmBefore: vehicle.lastKm,
      jobType: parsed.data.jobType,
      complaint: parsed.data.complaint || null,
      priority: parsed.data.priority ?? "NORMAL",
      technicianId: parsed.data.technicianId ?? null,
      estimatedCost: parsed.data.estimatedCost ?? 0,
      status: parsed.data.status ?? "DRAFT",
      resultNotes: parsed.data.resultNotes || null,
      spareParts: parsed.data.spareParts?.length
        ? {
            create: parsed.data.spareParts.map((sp) => ({
              sparePartId: sp.sparePartId,
              quantity: sp.quantity,
              scheduleIntervalDays: sp.scheduleIntervalDays ?? null,
              scheduleIntervalKm: sp.scheduleIntervalKm ?? null,
            })),
          }
        : undefined,
    },
    include: WO_INCLUDE,
  });

  // Update vehicle lastKm if the new km is greater
  if (parsed.data.vehicleKm && parsed.data.vehicleKm > (workOrder.vehicle?.lastKm ?? 0)) {
    prisma.vehicle.update({
      where: { id: workOrder.vehicleId },
      data: { lastKm: parsed.data.vehicleKm },
    }).catch((e) => console.error("Failed to update vehicle lastKm:", e));
  }

  // Kurangi stok langsung saat WO dibuat dengan spare parts
  if ((workOrder.spareParts ?? []).length > 0) {
    createWorkOrderStockOut(workOrder, req.auth!.userId).catch((e) =>
      console.error("StockOut creation failed:", e)
    );
  }

  return res.status(201).json(woShape(workOrder));
});

// PUT /work-orders/:id
router.put("/:id", requireAuth, requireRole([...MANAGE_ROLES]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const parsed = workOrderBodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.flatten() });

  const existing = await prisma.workOrder.findUnique({ where: { id }, include: { vehicle: { select: { customerId: true } } } });
  if (!existing) return res.status(404).json({ error: "NOT_FOUND" });

  const allowed = await checkAccess(req, existing.branchId, existing.vehicle?.customerId ?? null);
  if (!allowed) return res.status(403).json({ error: "FORBIDDEN" });

  const wasCompleted = existing.status === "COMPLETED";

  // Cek stok jika spare part diubah atau baru transisi ke COMPLETED
  if (parsed.data.spareParts?.length) {
    const stock = await checkStock(
      existing.branchId,
      parsed.data.spareParts.map((sp) => ({ sparePartId: sp.sparePartId, quantity: sp.quantity }))
    );
    if (!stock.ok) return res.status(409).json({ error: "INSUFFICIENT_STOCK", details: stock.insufficient });
  } else if (!wasCompleted && parsed.data.status === "COMPLETED") {
    const spParts = await prisma.workOrderSparePart.findMany({ where: { workOrderId: id }, select: { sparePartId: true, quantity: true } });
    if (spParts.length) {
      const stock = await checkStock(existing.branchId, spParts);
      if (!stock.ok) return res.status(409).json({ error: "INSUFFICIENT_STOCK", details: stock.insufficient });
    }
  }

  const updated = await prisma.workOrder.update({
    where: { id },
    data: {
      vehicleId: parsed.data.vehicleId,
      branchId: parsed.data.branchId,
      vehicleKm: parsed.data.vehicleKm ?? existing.vehicleKm,
      jobType: parsed.data.jobType,
      complaint: parsed.data.complaint !== undefined ? (parsed.data.complaint || null) : existing.complaint,
      priority: parsed.data.priority ?? existing.priority,
      technicianId: parsed.data.technicianId !== undefined ? parsed.data.technicianId : existing.technicianId,
      estimatedCost: parsed.data.estimatedCost ?? existing.estimatedCost,
      status: parsed.data.status ?? existing.status,
      resultNotes: parsed.data.resultNotes !== undefined ? (parsed.data.resultNotes || null) : existing.resultNotes,
      completedAt: parsed.data.status === "COMPLETED" && !existing.completedAt ? new Date() : existing.completedAt,
      spareParts: parsed.data.spareParts !== undefined
        ? {
            deleteMany: {},
            create: parsed.data.spareParts.map((sp) => ({
              sparePartId: sp.sparePartId,
              quantity: sp.quantity,
              scheduleIntervalDays: sp.scheduleIntervalDays ?? null,
              scheduleIntervalKm: sp.scheduleIntervalKm ?? null,
            })),
          }
        : undefined,
    },
    include: WO_INCLUDE,
  });

  // Update vehicle lastKm if the new km is greater
  if (parsed.data.vehicleKm && parsed.data.vehicleKm > (updated.vehicle?.lastKm ?? 0)) {
    prisma.vehicle.update({
      where: { id: updated.vehicleId },
      data: { lastKm: parsed.data.vehicleKm },
    }).catch((e) => console.error("Failed to update vehicle lastKm:", e));
  }

  // Kurangi stok jika spare parts diubah dan belum ada StockOut
  if ((updated.spareParts ?? []).length > 0) {
    const alreadyHasStockOut = await prisma.stockOut.findFirst({ where: { workOrderId: updated.id } });
    if (!alreadyHasStockOut) {
      createWorkOrderStockOut(updated, req.auth!.userId).catch((e) =>
        console.error("StockOut creation failed:", e)
      );
    }
  }

  return res.json(woShape(updated));
});

// DELETE /work-orders/:id
router.delete("/:id", requireAuth, requireRole([...MANAGE_ROLES]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const existing = await prisma.workOrder.findUnique({ where: { id }, include: { vehicle: { select: { customerId: true } } } });
  if (!existing) return res.status(404).json({ error: "NOT_FOUND" });

  const allowed = await checkAccess(req, existing.branchId, existing.vehicle?.customerId ?? null);
  if (!allowed) return res.status(403).json({ error: "FORBIDDEN" });

  await prisma.workOrder.delete({ where: { id } });

  // Setelah hapus WO, kembalikan lastKm ke max WO tersisa; jika tidak ada, pakai vehicleKmBefore
  const maxKmResult = await prisma.workOrder.aggregate({
    where: { vehicleId: existing.vehicleId },
    _max: { vehicleKm: true },
  });
  const restoredKm = maxKmResult._max.vehicleKm ?? (existing as any).vehicleKmBefore ?? 0;
  await prisma.vehicle.update({
    where: { id: existing.vehicleId },
    data: { lastKm: restoredKm },
  });

  return res.status(204).end();
});

export default router;
