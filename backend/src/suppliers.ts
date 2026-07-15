import { Router } from "express";
import { prisma } from "./prisma.js";
import { requireAuth, requireRole, AuthenticatedRequest } from "./middleware.js";

const router = Router();

const MANAGE_ROLES = ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"];
const VIEW_ROLES = [...MANAGE_ROLES, "FINANCE_ISS", "MANAGEMENT_ISS", "ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG"];

// GET all suppliers
router.get("/", requireAuth, requireRole(VIEW_ROLES), async (_req, res) => {
  try {
    const suppliers = await prisma.supplier.findMany({
      orderBy: { supplierName: "asc" },
      include: { _count: { select: { purchaseOrds: true, spareParts: true } } },
    });
    return res.json(suppliers);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "INTERNAL_ERROR" });
  }
});

// GET supplier by ID
router.get("/:id", requireAuth, requireRole(VIEW_ROLES), async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

    const supplier = await prisma.supplier.findUnique({
      where: { id },
      include: { _count: { select: { purchaseOrds: true, spareParts: true } } },
    });
    if (!supplier) return res.status(404).json({ error: "NOT_FOUND" });
    return res.json(supplier);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "INTERNAL_ERROR" });
  }
});

// POST create supplier
router.post("/", requireAuth, requireRole(MANAGE_ROLES), async (req, res) => {
  try {
    const { supplierName, companyName, picName, email, phone, address, npwp, productCategory, leadTimeDays, paymentTerms, notes } = req.body ?? {};
    if (!supplierName?.trim()) return res.status(400).json({ error: "SUPPLIER_NAME_REQUIRED" });

    const supplier = await prisma.supplier.create({
      data: {
        supplierName: supplierName.trim(),
        companyName: companyName?.trim() || null,
        picName: picName?.trim() || null,
        email: email?.trim() || null,
        phone: phone?.trim() || null,
        address: address?.trim() || null,
        npwp: npwp?.trim() || null,
        productCategory: productCategory?.trim() || null,
        leadTimeDays: leadTimeDays ? Number(leadTimeDays) : null,
        paymentTerms: paymentTerms?.trim() || null,
        notes: notes?.trim() || null,
      },
    });
    return res.status(201).json(supplier);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "INTERNAL_ERROR" });
  }
});

// PUT update supplier
router.put("/:id", requireAuth, requireRole(MANAGE_ROLES), async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

    const existing = await prisma.supplier.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ error: "NOT_FOUND" });

    const { supplierName, companyName, picName, email, phone, address, npwp, productCategory, leadTimeDays, paymentTerms, notes, verification } = req.body ?? {};

    const supplier = await prisma.supplier.update({
      where: { id },
      data: {
        supplierName: supplierName?.trim() || existing.supplierName,
        companyName: companyName?.trim() ?? existing.companyName,
        picName: picName?.trim() ?? existing.picName,
        email: email?.trim() ?? existing.email,
        phone: phone?.trim() ?? existing.phone,
        address: address?.trim() ?? existing.address,
        npwp: npwp?.trim() ?? existing.npwp,
        productCategory: productCategory?.trim() ?? existing.productCategory,
        leadTimeDays: leadTimeDays !== undefined ? Number(leadTimeDays) : existing.leadTimeDays,
        paymentTerms: paymentTerms?.trim() ?? existing.paymentTerms,
        notes: notes?.trim() ?? existing.notes,
        verification: verification ?? existing.verification,
      },
    });
    return res.json(supplier);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "INTERNAL_ERROR" });
  }
});

// DELETE supplier
router.delete("/:id", requireAuth, requireRole(MANAGE_ROLES), async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

    const existing = await prisma.supplier.findUnique({
      where: { id },
      include: { _count: { select: { purchaseOrds: true } } },
    });
    if (!existing) return res.status(404).json({ error: "NOT_FOUND" });
    if (existing._count.purchaseOrds > 0) return res.status(400).json({ error: "SUPPLIER_HAS_PO" });

    await prisma.supplier.delete({ where: { id } });
    return res.status(204).send();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "INTERNAL_ERROR" });
  }
});

export default router;
