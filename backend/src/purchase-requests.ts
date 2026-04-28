import { Router } from "express";
import { z } from "zod";
import { prisma } from "./prisma.js";
import { requireAuth, requireRole, AuthenticatedRequest } from "./middleware.js";

const router = Router();

const prItemSchema = z.object({
  sparePartId: z.number().int().positive(),
  quantity: z.number().int().positive(),
});

const createPrSchema = z.object({
  prNo: z.string().min(1).optional(),
  prDate: z.string().optional(),
  branchId: z.number().int().positive(),
  warehouseId: z.number().int().positive(),
  vehicleId: z.number().int().positive().optional(),
  workOrderId: z.number().int().positive().optional(),
  reason: z.string().optional(),
  priority: z.enum(["URGENT", "HIGH", "NORMAL", "LOW"]).optional(),
  estimatedCost: z.number().int().nonnegative().optional(),
  items: z.array(prItemSchema).min(1),
});

const updatePrSchema = createPrSchema.partial();
updatePrSchema.omit({ items: true }).extend({
  status: z.enum(["DRAFT", "SUBMITTED", "APPROVED", "REJECTED"]).optional(),
  approverId: z.number().int().positive().optional(),
  approvalNote: z.string().optional(),
});

const approvalSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  approvalNote: z.string().optional(),
});

router.get("/", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT", "MANAGEMENT_ISS"]), async (req: AuthenticatedRequest, res) => {
  const querySchema = z.object({
    q: z.string().optional(),
    status: z.enum(["DRAFT", "SUBMITTED", "APPROVED", "REJECTED"]).optional(),
    priority: z.enum(["URGENT", "HIGH", "NORMAL", "LOW"]).optional(),
    branchId: z.number().int().positive().optional(),
    requesterId: z.number().int().positive().optional(),
  });
  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST" });

  const { q, status, priority, branchId, requesterId } = parsed.data;

  const where: any = {};
  if (q) {
    where.OR = [
      { prNo: { contains: q } },
      { reason: { contains: q } },
    ];
  }
  if (status) where.status = status;
  if (priority) where.priority = priority;
  if (branchId) where.branchId = branchId;
  if (requesterId) where.requesterId = requesterId;

  if (req.auth?.roleName === "ADMIN_CABANG") {
    const user = await prisma.user.findUnique({ where: { id: req.auth.userId } });
    if (user?.branchId) {
      where.branchId = user.branchId;
    }
  } else if (req.auth?.roleName === "ADMIN_CUSTOMER_PUSAT") {
    const user = await prisma.user.findUnique({ where: { id: req.auth.userId } });
    if (user?.customerId) {
      where.branch = { customerId: user.customerId };
    }
  }

  const purchaseRequests = await prisma.purchaseRequest.findMany({
    where,
    include: {
      branch: { select: { name: true } },
      warehouse: { select: { name: true } },
      requester: { select: { fullName: true } },
      approver: { select: { fullName: true } },
      items: {
        include: {
          sparePart: { select: { name: true, partCode: true } },
        },
      },
    },
    orderBy: { prDate: "desc" },
  });

  return res.json(purchaseRequests);
});

router.get("/:id", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT", "MANAGEMENT_ISS"]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const pr = await prisma.purchaseRequest.findUnique({
    where: { id },
    include: {
      branch: { select: { name: true } },
      warehouse: { select: { name: true } },
      requester: { select: { fullName: true } },
      approver: { select: { fullName: true } },
      vehicle: { select: { plateNumber: true } },
      workOrder: { select: { woNumber: true } },
      items: {
        include: {
          sparePart: { select: { name: true, partCode: true, purchase_price: true } },
        },
      },
      purchaseOrder: { select: { poNo: true } },
    },
  });

  if (!pr) return res.status(404).json({ error: "NOT_FOUND" });

  if (req.auth?.roleName === "ADMIN_CABANG") {
    const user = await prisma.user.findUnique({ where: { id: req.auth.userId } });
    if (user?.branchId && pr.branchId !== user.branchId) {
      return res.status(403).json({ error: "FORBIDDEN" });
    }
  }

  return res.json(pr);
});

router.post("/", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT", "MANAGEMENT_ISS"]), async (req: AuthenticatedRequest, res) => {
  const parsed = createPrSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.errors });

  const { items, ...prData } = parsed.data;

  let prNo = prData.prNo;
  if (!prNo) {
    const latestPr = await prisma.purchaseRequest.findFirst({
      orderBy: { id: "desc" },
      select: { prNo: true },
    });
    const lastNumber = latestPr ? parseInt(latestPr.prNo.split("-")[1] || "0") : 0;
    prNo = `PR-${String(lastNumber + 1).padStart(5, "0")}`;
  }

  const newPr = await prisma.purchaseRequest.create({
    data: {
      ...prData,
      prNo,
      prDate: prData.prDate ? new Date(prData.prDate) : new Date(),
      requesterId: req.auth!.userId,
      status: "DRAFT",
      items: {
        create: items.map((item) => ({
          sparePartId: item.sparePartId,
          quantity: item.quantity,
        })),
      },
    },
    include: { items: true },
  });

  return res.status(201).json(newPr);
});

router.put("/:id", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT", "MANAGEMENT_ISS"]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const existingPr = await prisma.purchaseRequest.findUnique({ where: { id }, include: { items: true } });
  if (!existingPr) return res.status(404).json({ error: "NOT_FOUND" });

  if (existingPr.status !== "DRAFT") {
    return res.status(400).json({ error: "CANNOT_UPDATE_NON_DRAFT_PR" });
  }

  const parsed = updatePrSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.errors });

  const { items, ...prData } = parsed.data as any;

  const updatedPr = await prisma.purchaseRequest.update({
    where: { id },
    data: {
      ...prData,
      prDate: prData.prDate ? new Date(prData.prDate) : undefined,
      items: items ? {
        deleteMany: {},
        create: items.map((item: { sparePartId: number; quantity: number }) => ({
          sparePartId: item.sparePartId,
          quantity: item.quantity,
        })),
      } : undefined,
    },
    include: { items: true },
  });

  return res.json(updatedPr);
});

router.post("/:id/submit", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT", "MANAGEMENT_ISS"]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const existingPr = await prisma.purchaseRequest.findUnique({ where: { id } });
  if (!existingPr) return res.status(404).json({ error: "NOT_FOUND" });

  if (existingPr.status !== "DRAFT") {
    return res.status(400).json({ error: "CANNOT_SUBMIT_NON_DRAFT_PR" });
  }

  const updatedPr = await prisma.purchaseRequest.update({
    where: { id },
    data: { status: "SUBMITTED" },
  });

  return res.json(updatedPr);
});

router.post("/:id/approve", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "MANAGEMENT_ISS"]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const parsed = approvalSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.errors });

  const existingPr = await prisma.purchaseRequest.findUnique({ where: { id } });
  if (!existingPr) return res.status(404).json({ error: "NOT_FOUND" });

  if (existingPr.status !== "SUBMITTED") {
    return res.status(400).json({ error: "CANNOT_APPROVE_NON_SUBMITTED_PR" });
  }

  const { status, approvalNote } = parsed.data;

  const updatedPr = await prisma.purchaseRequest.update({
    where: { id },
    data: {
      status,
      approverId: req.auth!.userId,
      approvalNote,
    },
  });

  return res.json(updatedPr);
});

router.delete("/:id", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"]), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const existingPr = await prisma.purchaseRequest.findUnique({ where: { id } });
  if (!existingPr) return res.status(404).json({ error: "NOT_FOUND" });

  if (existingPr.purchaseOrderId) {
    return res.status(400).json({ error: "CANNOT_DELETE_PR_LINKED_TO_PO" });
  }

  await prisma.purchaseRequest.delete({ where: { id } });
  return res.status(204).send();
});

router.post("/:id/create-po", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "MANAGEMENT_ISS"]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const pr = await prisma.purchaseRequest.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          sparePart: true,
        },
      },
    },
  });

  if (!pr) return res.status(404).json({ error: "NOT_FOUND" });

  if (pr.status !== "APPROVED") {
    return res.status(400).json({ error: "PR_NOT_APPROVED" });
  }

  // Check if PO already exists for this PR
  const existingPo = await prisma.purchaseOrder.findUnique({
    where: { prId: id },
  });
  if (existingPo) {
    return res.status(400).json({ error: "PO_ALREADY_EXISTS_FOR_THIS_PR" });
  }

  // Calculate totals
  let subtotal = 0;
  const poItemsData = pr.items.map((item) => {
    const unitPrice = item.sparePart.purchasePrice || 0;
    const totalPrice = item.quantity * unitPrice;
    subtotal += totalPrice;
    return {
      sparePartId: item.sparePartId,
      quantity: item.quantity,
      unitPrice,
      totalPrice,
    };
  });

  const tax = Math.floor(subtotal * 0.1);
  const grandTotal = subtotal + tax;

  // Generate PO number
  const latestPo = await prisma.purchaseOrder.findFirst({
    orderBy: { id: "desc" },
    select: { poNo: true },
  });
  const lastNumber = latestPo ? parseInt(latestPo.poNo.split("-")[1] || "0") : 0;
  const poNo = `PO-${String(lastNumber + 1).padStart(5, "0")}`;

  // Create PO
  const newPo = await prisma.purchaseOrder.create({
    data: {
      poNo,
      poDate: new Date(),
      type: "SUPPLIER_PO", // Default for PR
      branchId: pr.branchId,
      prId: pr.id,
      subtotal,
      tax,
      grandTotal,
      status: "DRAFT",
      items: {
        create: poItemsData,
      },
    },
  });

  return res.status(201).json(newPo);
});

export default router;