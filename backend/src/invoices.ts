import { Router } from "express";
import { prisma } from "./prisma.js";
import { requireAuth, requireRole, AuthenticatedRequest } from "./middleware.js";

const router = Router();

const INVOICE_ROLES = ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "FINANCE_ISS", "MANAGEMENT_ISS"];
const BUYER_ROLES = ["ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG", "ADMIN_GUDANG"];
const ALL_INVOICE_ROLES = [...INVOICE_ROLES, ...BUYER_ROLES];

const INVOICE_INCLUDE = {
  po: { select: { poNo: true, id: true } },
  branch: { select: { name: true } },
  supplier: { select: { supplierName: true } },
  customer: { select: { companyName: true } },
  items: {
    include: { sparePart: { select: { name: true, partCode: true } } },
  },
} as const;

// GET all invoices
router.get("/", requireAuth, requireRole(ALL_INVOICE_ROLES), async (req: AuthenticatedRequest, res) => {
  try {
    const role = req.auth?.roleName ?? "";
    const where: any = {};

    // CP/Cabang/Gudang hanya melihat CUSTOMER invoice milik cabang mereka
    if (BUYER_ROLES.includes(role)) {
      where.type = "CUSTOMER";
      const user = await prisma.user.findUnique({ where: { id: req.auth!.userId } });
      if (user?.branchId) where.branchId = user.branchId;
    }

    const invoices = await prisma.invoice.findMany({
      where,
      include: INVOICE_INCLUDE,
      orderBy: { invoiceDate: "desc" },
    });
    return res.json(invoices);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "INTERNAL_ERROR" });
  }
});

// GET invoice by ID
router.get("/:id", requireAuth, requireRole(ALL_INVOICE_ROLES), async (req: AuthenticatedRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });
    const role = req.auth?.roleName ?? "";

    const invoice = await prisma.invoice.findUnique({ where: { id }, include: INVOICE_INCLUDE });
    if (!invoice) return res.status(404).json({ error: "NOT_FOUND" });

    // CP/Cabang/Gudang hanya boleh lihat CUSTOMER invoice cabang mereka
    if (BUYER_ROLES.includes(role)) {
      if (invoice.type !== "CUSTOMER") return res.status(403).json({ error: "FORBIDDEN" });
      const user = await prisma.user.findUnique({ where: { id: req.auth!.userId } });
      if (user?.branchId && invoice.branchId !== user.branchId) return res.status(403).json({ error: "FORBIDDEN" });
    }

    return res.json(invoice);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "INTERNAL_ERROR" });
  }
});

// POST CP/Cabang/Gudang kirim bukti bayar
router.post("/:id/submit-proof", requireAuth, requireRole([...BUYER_ROLES, "SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "FINANCE_ISS"]), async (req: AuthenticatedRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

    const invoice = await prisma.invoice.findUnique({ where: { id } });
    if (!invoice) return res.status(404).json({ error: "NOT_FOUND" });
    if (invoice.type !== "CUSTOMER") return res.status(400).json({ error: "NOT_CUSTOMER_INVOICE" });
    if (invoice.status === "PAID") return res.status(400).json({ error: "ALREADY_PAID" });

    const { notes, proofBase64 } = req.body ?? {};
    if (!proofBase64) return res.status(400).json({ error: "PROOF_REQUIRED" });

    const updated = await prisma.invoice.update({
      where: { id },
      data: {
        status: "WAITING_PAYMENT",
        notes: notes || invoice.notes,
        attachmentUrl: proofBase64,
      },
      include: INVOICE_INCLUDE,
    });
    return res.json(updated);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "INTERNAL_ERROR" });
  }
});

// POST mark invoice as paid (Finance)
router.post("/:id/pay", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "FINANCE_ISS"]), async (req: AuthenticatedRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

    const invoice = await prisma.invoice.findUnique({ where: { id } });
    if (!invoice) return res.status(404).json({ error: "NOT_FOUND" });
    if (invoice.status === "PAID") return res.status(400).json({ error: "ALREADY_PAID" });

    const { notes, proofBase64 } = req.body ?? {};

    const updated = await prisma.invoice.update({
      where: { id },
      data: {
        status: "PAID",
        notes: notes || invoice.notes,
        attachmentUrl: proofBase64 || invoice.attachmentUrl,
      },
      include: INVOICE_INCLUDE,
    });

    if (invoice.poId) {
      await prisma.purchaseOrder.update({
        where: { id: invoice.poId },
        data: { status: "PAID" },
      });
    }

    return res.json(updated);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "INTERNAL_ERROR" });
  }
});

export default router;
