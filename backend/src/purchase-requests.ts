import { Router } from "express";
import { z } from "zod";
import { WorkOrderPriority } from "@prisma/client";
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
  estimatedCost: z.number().nonnegative().optional(),
  status: z.enum(["DRAFT", "SUBMITTED"]).optional(),
  items: z.array(prItemSchema).min(1),
});

const approvalSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  approvalNote: z.string().optional(),
});

const ALL_PR_ROLES = ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT", "MANAGEMENT_ISS", "ADMIN_GUDANG"] as const;

const PR_FULL_INCLUDE = {
  branch: { select: { name: true } },
  warehouse: { select: { name: true } },
  requester: { select: { fullName: true } },
  approver: { select: { fullName: true } },
  vehicle: { select: { plateNumber: true } },
  workOrder: { select: { workOrderNo: true } },
  items: {
    include: {
      sparePart: { select: { name: true, partCode: true, purchasePrice: true, sellPrice: true } },
    },
  },
  purchaseOrder: { select: { id: true, poNo: true } },
} as const;

router.get(
  "/",
  requireAuth,
  requireRole([...ALL_PR_ROLES]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const querySchema = z.object({
        q: z.string().optional(),
        status: z.enum(["DRAFT", "SUBMITTED", "CABANG_APPROVED", "APPROVED", "REJECTED", "CONVERTED_TO_PO"]).optional(),
        priority: z.enum(["URGENT", "HIGH", "NORMAL", "LOW"]).optional(),
        branchId: z.coerce.number().int().positive().optional(),
        requesterId: z.coerce.number().int().positive().optional(),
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
        if (user?.branchId) where.branchId = user.branchId;
      } else if (req.auth?.roleName === "ADMIN_GUDANG") {
        const user = await prisma.user.findUnique({ where: { id: req.auth.userId } });
        if (user?.warehouseId) where.warehouseId = user.warehouseId;
      } else if (req.auth?.roleName === "ADMIN_CUSTOMER_PUSAT") {
        const user = await prisma.user.findUnique({ where: { id: req.auth.userId } });
        if (user?.customerId) where.branch = { customerId: user.customerId };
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
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "INTERNAL_ERROR" });
    }
  }
);

router.get(
  "/:id",
  requireAuth,
  requireRole([...ALL_PR_ROLES]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

      const pr = await prisma.purchaseRequest.findUnique({
        where: { id },
        include: PR_FULL_INCLUDE,
      });

      if (!pr) return res.status(404).json({ error: "NOT_FOUND" });

      if (req.auth?.roleName === "ADMIN_CABANG") {
        const user = await prisma.user.findUnique({ where: { id: req.auth.userId } });
        if (user?.branchId && pr.branchId !== user.branchId) {
          return res.status(403).json({ error: "FORBIDDEN" });
        }
      } else if (req.auth?.roleName === "ADMIN_GUDANG") {
        const user = await prisma.user.findUnique({ where: { id: req.auth.userId } });
        if (user?.warehouseId && pr.warehouseId !== user.warehouseId) {
          return res.status(403).json({ error: "FORBIDDEN" });
        }
      }

      return res.json(pr);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "INTERNAL_ERROR" });
    }
  }
);

router.post(
  "/",
  requireAuth,
  requireRole([...ALL_PR_ROLES]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const parsed = createPrSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.errors });

      const { items, ...prData } = parsed.data;

      let prNo = prData.prNo;
      if (!prNo) {
        const latestPr = await prisma.purchaseRequest.findFirst({
          orderBy: { id: "desc" },
          select: { prNo: true },
        });
        const match = latestPr?.prNo?.match(/(\d+)$/);
        const lastNumber = match ? parseInt(match[1]) : 0;
        prNo = `PR-${String(lastNumber + 1).padStart(5, "0")}`;
      }

      const newPr = await prisma.purchaseRequest.create({
        data: {
          ...prData,
          prNo,
          priority: prData.priority as WorkOrderPriority | undefined,
          estimatedCost: prData.estimatedCost ? Math.floor(prData.estimatedCost) : 0,
          prDate: prData.prDate ? new Date(prData.prDate) : new Date(),
          requesterId: req.auth!.userId,
          status: prData.status ?? "DRAFT",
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
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "INTERNAL_ERROR" });
    }
  }
);

router.put(
  "/:id",
  requireAuth,
  requireRole([...ALL_PR_ROLES]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

      const existingPr = await prisma.purchaseRequest.findUnique({ where: { id }, include: { items: true } });
      if (!existingPr) return res.status(404).json({ error: "NOT_FOUND" });

      if (existingPr.status !== "DRAFT") {
        return res.status(400).json({ error: "CANNOT_UPDATE_NON_DRAFT_PR" });
      }

      const parsed = createPrSchema.partial().safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.errors });

      const { items, ...prData } = parsed.data as any;

      const updatedPr = await prisma.purchaseRequest.update({
        where: { id },
        data: {
          ...prData,
          estimatedCost: prData.estimatedCost !== undefined ? Math.floor(prData.estimatedCost) : undefined,
          prDate: prData.prDate ? new Date(prData.prDate) : undefined,
          items: items
            ? {
                deleteMany: {},
                create: items.map((item: { sparePartId: number; quantity: number }) => ({
                  sparePartId: item.sparePartId,
                  quantity: item.quantity,
                })),
              }
            : undefined,
        },
        include: { items: true },
      });

      return res.json(updatedPr);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "INTERNAL_ERROR" });
    }
  }
);

router.post(
  "/:id/submit",
  requireAuth,
  requireRole([...ALL_PR_ROLES]),
  async (req: AuthenticatedRequest, res) => {
    try {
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
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "INTERNAL_ERROR" });
    }
  }
);

// ADMIN_CABANG meneruskan PR ke Admin Customer Pusat
router.post(
  "/:id/forward-to-cp",
  requireAuth,
  requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG"]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

      const existingPr = await prisma.purchaseRequest.findUnique({ where: { id } });
      if (!existingPr) return res.status(404).json({ error: "NOT_FOUND" });

      if (existingPr.status !== "SUBMITTED") {
        return res.status(400).json({ error: "PR_MUST_BE_SUBMITTED_TO_FORWARD" });
      }

      if (req.auth?.roleName === "ADMIN_CABANG") {
        const user = await prisma.user.findUnique({ where: { id: req.auth.userId } });
        if (user?.branchId && existingPr.branchId !== user.branchId) {
          return res.status(403).json({ error: "FORBIDDEN" });
        }
      }

      const note = (req.body?.note as string | undefined)?.trim() || undefined;
      const updatedPr = await prisma.purchaseRequest.update({
        where: { id },
        data: { status: "CABANG_APPROVED", approverId: req.auth!.userId, approvalNote: note },
        include: PR_FULL_INCLUDE,
      });

      return res.json(updatedPr);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "INTERNAL_ERROR" });
    }
  }
);

// Approval final oleh ADMIN_CUSTOMER_PUSAT / super admin
// ADMIN_CABANG hanya bisa REJECT langsung (tidak bisa APPROVE — gunakan forward-to-cp)
router.post(
  "/:id/approve",
  requireAuth,
  requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CUSTOMER_PUSAT", "MANAGEMENT_ISS", "ADMIN_CABANG"]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

      const parsed = approvalSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.errors });

      const existingPr = await prisma.purchaseRequest.findUnique({ where: { id } });
      if (!existingPr) return res.status(404).json({ error: "NOT_FOUND" });

      const role = req.auth?.roleName;
      const { status, approvalNote } = parsed.data;

      // ADMIN_CABANG hanya boleh menolak PR di cabangnya sendiri
      if (role === "ADMIN_CABANG") {
        if (status !== "REJECTED") {
          return res.status(403).json({ error: "ADMIN_CABANG_CAN_ONLY_REJECT" });
        }
        if (existingPr.status !== "SUBMITTED") {
          return res.status(400).json({ error: "CANNOT_REJECT_PR_IN_CURRENT_STATUS" });
        }
        const user = await prisma.user.findUnique({ where: { id: req.auth!.userId } });
        if (user?.branchId && existingPr.branchId !== user.branchId) {
          return res.status(403).json({ error: "FORBIDDEN" });
        }
      } else {
        // Role lain: bisa APPROVE atau REJECT dari status SUBMITTED atau CABANG_APPROVED
        if (!["SUBMITTED", "CABANG_APPROVED"].includes(existingPr.status)) {
          return res.status(400).json({ error: "CANNOT_APPROVE_PR_IN_CURRENT_STATUS" });
        }
      }

      const updatedPr = await prisma.purchaseRequest.update({
        where: { id },
        data: { status, approverId: req.auth!.userId, approvalNote },
        include: PR_FULL_INCLUDE,
      });

      return res.json(updatedPr);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "INTERNAL_ERROR" });
    }
  }
);

router.delete(
  "/:id",
  requireAuth,
  requireRole([...ALL_PR_ROLES]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

      const existingPr = await prisma.purchaseRequest.findUnique({
        where: { id },
        include: { purchaseOrder: { select: { id: true } } },
      });
      if (!existingPr) return res.status(404).json({ error: "NOT_FOUND" });

      // Non-superadmin hanya boleh hapus PR milik cabang/gudangnya sendiri dan hanya DRAFT
      const role = req.auth?.roleName;
      if (!["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"].includes(role ?? "")) {
        if (existingPr.status !== "DRAFT") {
          return res.status(403).json({ error: "CANNOT_DELETE_NON_DRAFT_PR" });
        }
        if (role === "ADMIN_CABANG") {
          const user = await prisma.user.findUnique({ where: { id: req.auth!.userId } });
          if (user?.branchId && existingPr.branchId !== user.branchId) {
            return res.status(403).json({ error: "FORBIDDEN" });
          }
        } else if (role === "ADMIN_GUDANG") {
          const user = await prisma.user.findUnique({ where: { id: req.auth!.userId } });
          if (user?.warehouseId && existingPr.warehouseId !== user.warehouseId) {
            return res.status(403).json({ error: "FORBIDDEN" });
          }
        } else if (role === "ADMIN_CUSTOMER_PUSAT") {
          const user = await prisma.user.findUnique({ where: { id: req.auth!.userId }, include: { customer: { select: { branches: { select: { id: true } } } } } });
          const allowedBranches = user?.customer?.branches?.map((b: any) => b.id) ?? [];
          if (!allowedBranches.includes(existingPr.branchId)) {
            return res.status(403).json({ error: "FORBIDDEN" });
          }
        }
      }

      if (existingPr.purchaseOrder) {
        return res.status(400).json({ error: "CANNOT_DELETE_PR_LINKED_TO_PO" });
      }

      await prisma.purchaseRequest.delete({ where: { id } });
      return res.status(204).send();
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "INTERNAL_ERROR" });
    }
  }
);

router.post(
  "/:id/create-po",
  requireAuth,
  requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT", "MANAGEMENT_ISS"]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

      const pr = await prisma.purchaseRequest.findUnique({
        where: { id },
        include: {
          items: { include: { sparePart: true } },
          purchaseOrder: { select: { id: true } },
        },
      });

      if (!pr) return res.status(404).json({ error: "NOT_FOUND" });
      if (pr.status !== "APPROVED") return res.status(400).json({ error: "PR_NOT_APPROVED" });
      if (pr.purchaseOrder) return res.status(400).json({ error: "PO_ALREADY_EXISTS_FOR_THIS_PR" });

      let subtotal = 0;
      const poItemsData = pr.items.map((item) => {
        const unitPrice = item.sparePart.purchasePrice || item.sparePart.sellPrice || 0;
        const totalPrice = item.quantity * unitPrice;
        subtotal += totalPrice;
        return { sparePartId: item.sparePartId, quantity: item.quantity, unitPrice, totalPrice };
      });

      const tax = Math.floor(subtotal * 0.11);
      const grandTotal = subtotal + tax;

      const latestPo = await prisma.purchaseOrder.findFirst({
        orderBy: { id: "desc" },
        select: { poNo: true },
      });
      const match = latestPo?.poNo?.match(/(\d+)$/);
      const lastNumber = match ? parseInt(match[1]) : 0;
      const poNo = `PO-${String(lastNumber + 1).padStart(5, "0")}`;

      const newPo = await prisma.purchaseOrder.create({
        data: {
          poNo,
          poDate: new Date(),
          type: "SUPPLIER_PO",
          branchId: pr.branchId,
          prId: pr.id,
          subtotal,
          tax,
          grandTotal,
          status: "DRAFT",
          items: { create: poItemsData },
        },
      });

      return res.status(201).json(newPo);
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "INTERNAL_ERROR" });
    }
  }
);

export default router;
