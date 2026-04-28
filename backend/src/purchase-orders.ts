import { Router } from "express";
import { z } from "zod";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { prisma } from "./prisma.js";
import { requireAuth, requireRole, AuthenticatedRequest } from "./middleware.js";

const router = Router();

// Schema untuk validasi item PO
const poItemSchema = z.object({
  sparePartId: z.number().int().positive(),
  quantity: z.number().int().positive(),
  unitPrice: z.number().int().nonnegative(),
});

// Schema untuk membuat PO baru
const createPoSchema = z.object({
  poNo: z.string().min(1).optional(), // Akan di-generate jika tidak ada
  poDate: z.string().optional(), // Bisa ISO string atau YYYY-MM-DD
  type: z.enum(["CUSTOMER_PO", "SUPPLIER_PO"]),
  customerId: z.number().int().positive().optional(),
  branchId: z.number().int().positive().optional(),
  supplierId: z.number().int().positive().optional(),
  prId: z.number().int().positive().optional(),
  paymentTerms: z.string().optional(),
  dueDate: z.string().optional(), // Bisa ISO string atau YYYY-MM-DD
  notes: z.string().optional(),
  items: z.array(poItemSchema).min(1),
});

// Helper untuk menghitung total PO
function calculatePoTotals(items: z.infer<typeof poItemSchema>[]) {
  let subtotal = 0;
  for (const item of items) {
    subtotal += item.quantity * item.unitPrice;
  }
  // Contoh sederhana, pajak 10%, biaya pengiriman 0
  const tax = Math.floor(subtotal * 0.1);
  const shippingCost = 0;
  const grandTotal = subtotal + tax + shippingCost;
  return { subtotal, tax, shippingCost, grandTotal };
}

// GET all Purchase Orders
router.get("/", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "SUPPLIER", "FINANCE_ISS", "MANAGEMENT_ISS"]), async (req: AuthenticatedRequest, res) => {
  const querySchema = z.object({
    q: z.string().optional(),
    status: z.enum(["DRAFT", "SUBMITTED", "APPROVED", "REJECTED", "COMPLETED", "CANCELLED"]).optional(),
    type: z.enum(["CUSTOMER_PO", "SUPPLIER_PO"]).optional(),
    supplierId: z.number().int().positive().optional(),
    customerId: z.number().int().positive().optional(),
    branchId: z.number().int().positive().optional(),
  });
  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST" });

  const { q, status, type, supplierId, customerId, branchId } = parsed.data;

  const where: any = {};
  if (q) {
    where.OR = [
      { poNo: { contains: q } },
      { notes: { contains: q } },
      { supplier: { supplierName: { contains: q } } },
      { customer: { companyName: { contains: q } } },
    ];
  }
  if (status) where.status = status;
  if (type) where.type = type;
  if (supplierId) where.supplierId = supplierId;
  if (customerId) where.customerId = customerId;
  if (branchId) where.branchId = branchId;

  // Filter berdasarkan role pengguna yang login
  if (req.auth?.roleName === "SUPPLIER") {
    where.supplierId = req.auth.userId; // Hanya PO yang terkait dengan supplier ini
  } else if (req.auth?.roleName === "ADMIN_CABANG") {
    const user = await prisma.user.findUnique({ where: { id: req.auth.userId } });
    if (user?.branchId) {
      where.branchId = user.branchId; // Hanya PO yang terkait dengan cabang ini
    }
  } else if (req.auth?.roleName === "ADMIN_CUSTOMER_PUSAT") {
    const user = await prisma.user.findUnique({ where: { id: req.auth.userId } });
    if (user?.customerId) {
      where.customerId = user.customerId; // Hanya PO yang terkait dengan customer ini
    }
  }

  const purchaseOrders = await prisma.purchaseOrder.findMany({
    where,
    include: {
      customer: { select: { companyName: true } },
      supplier: { select: { supplierName: true } },
      branch: { select: { name: true } },
      items: {
        include: {
          sparePart: { select: { name: true, partCode: true } },
        },
      },
    },
    orderBy: { poDate: "desc" },
  });

  return res.json(purchaseOrders);
});

// GET single Purchase Order by ID
router.get("/:id", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "SUPPLIER", "FINANCE_ISS", "MANAGEMENT_ISS"]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const purchaseOrder = await prisma.purchaseOrder.findUnique({
    where: { id },
    include: {
      customer: { select: { companyName: true } },
      supplier: { select: { supplierName: true } },
      branch: { select: { name: true } },
      pr: { select: { prNo: true } },
      items: {
        include: {
          sparePart: { select: { name: true, partCode: true } },
        },
      },
    },
  });

  if (!purchaseOrder) return res.status(404).json({ error: "NOT_FOUND" });

  // Validasi akses berdasarkan role
  if (req.auth?.roleName === "SUPPLIER" && purchaseOrder.supplierId !== req.auth.userId) {
    return res.status(403).json({ error: "FORBIDDEN" });
  }
  if (req.auth?.roleName === "ADMIN_CABANG") {
    const user = await prisma.user.findUnique({ where: { id: req.auth.userId } });
    if (user?.branchId && purchaseOrder.branchId !== user.branchId) {
      return res.status(403).json({ error: "FORBIDDEN" });
    }
  }
  if (req.auth?.roleName === "ADMIN_CUSTOMER_PUSAT") {
    const user = await prisma.user.findUnique({ where: { id: req.auth.userId } });
    if (user?.customerId && purchaseOrder.customerId !== user.customerId) {
      return res.status(403).json({ error: "FORBIDDEN" });
    }
  }

  return res.json(purchaseOrder);
});

// POST create new Purchase Order
router.post("/", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT"]), async (req: AuthenticatedRequest, res) => {
  const parsed = createPoSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.errors });

  const { items, ...poData } = parsed.data;
  const { subtotal, tax, shippingCost, grandTotal } = calculatePoTotals(items);

  // Generate PO number if not provided
  let poNo = poData.poNo;
  if (!poNo) {
    const latestPo = await prisma.purchaseOrder.findFirst({
      orderBy: { id: "desc" },
      select: { poNo: true },
    });
    const lastNumber = latestPo ? parseInt(latestPo.poNo.split("-")[1] || "0") : 0;
    poNo = `PO-${String(lastNumber + 1).padStart(5, "0")}`;
  }

  const newPo = await prisma.purchaseOrder.create({
    data: {
      ...poData,
      poNo,
      poDate: poData.poDate ? new Date(poData.poDate) : new Date(),
      subtotal,
      tax,
      shippingCost,
      grandTotal,
      items: {
        create: items.map((item) => ({
          sparePartId: item.sparePartId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.quantity * item.unitPrice,
        })),
      },
    },
    include: { items: true },
  });

  return res.status(201).json(newPo);
});

// PUT update Purchase Order
router.put("/:id", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT"]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const parsed = createPoSchema.partial().safeParse(req.body); // Partial untuk update
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.errors });

  const existingPo = await prisma.purchaseOrder.findUnique({ where: { id }, include: { items: true } });
  if (!existingPo) return res.status(404).json({ error: "NOT_FOUND" });

  const { items, ...poData } = parsed.data;
  let updatedTotals = { subtotal: existingPo.subtotal, tax: existingPo.tax, shippingCost: existingPo.shippingCost, grandTotal: existingPo.grandTotal };

  if (items) {
    // Hapus item lama dan buat yang baru
    await prisma.purchaseOrderItem.deleteMany({ where: { poId: id } });
    updatedTotals = calculatePoTotals(items);
  }

  const updatedPo = await prisma.purchaseOrder.update({
    where: { id },
    data: {
      ...poData,
      poDate: poData.poDate ? new Date(poData.poDate) : undefined,
      ...updatedTotals,
      items: items ? {
        create: items.map((item) => ({
          sparePartId: item.sparePartId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.quantity * item.unitPrice,
        })),
      } : undefined,
    },
    include: { items: true },
  });

  return res.json(updatedPo);
});

// DELETE Purchase Order
router.delete("/:id", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"]), async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const existingPo = await prisma.purchaseOrder.findUnique({ where: { id } });
  if (!existingPo) return res.status(404).json({ error: "NOT_FOUND" });

  await prisma.purchaseOrder.delete({ where: { id } });
  return res.status(204).send();
});

// GET PDF for Purchase Order
router.get("/:id/pdf", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "SUPPLIER", "FINANCE_ISS", "MANAGEMENT_ISS"]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const purchaseOrder = await prisma.purchaseOrder.findUnique({
    where: { id },
    include: {
      customer: true,
      supplier: true,
      branch: true,
      pr: true,
      items: {
        include: {
          sparePart: true,
        },
      },
    },
  });

  if (!purchaseOrder) return res.status(404).json({ error: "NOT_FOUND" });

  // Validasi akses berdasarkan role (sama seperti GET /:id)
  if (req.auth?.roleName === "SUPPLIER" && purchaseOrder.supplierId !== req.auth.userId) {
    return res.status(403).json({ error: "FORBIDDEN" });
  }
  // ... (tambahkan validasi untuk ADMIN_CABANG dan ADMIN_CUSTOMER_PUSAT jika diperlukan)

  // --- Logika pembuatan PDF (Real Implementation) ---
  try {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([600, 800]);
    const { width, height } = page.getSize();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    let y = height - 50;

    // Header
    page.drawText("PURCHASE ORDER", { x: 50, y, size: 20, font: boldFont });
    y -= 30;
    page.drawLine({ start: { x: 50, y }, end: { x: 550, y }, thickness: 1 });
    y -= 30;

    // PO Info
    page.drawText(`Nomor PO: ${purchaseOrder.poNo}`, { x: 50, y, size: 12, font });
    page.drawText(`Tanggal: ${purchaseOrder.poDate.toLocaleDateString()}`, { x: 350, y, size: 12, font });
    y -= 20;
    page.drawText(`Tipe: ${purchaseOrder.type}`, { x: 50, y, size: 12, font });
    page.drawText(`Status: ${purchaseOrder.status}`, { x: 350, y, size: 12, font });
    y -= 40;

    // Parties
    if (purchaseOrder.customer) {
      page.drawText("Pelanggan:", { x: 50, y, size: 12, font: boldFont });
      page.drawText(purchaseOrder.customer.companyName, { x: 130, y, size: 12, font });
      y -= 20;
    }
    if (purchaseOrder.supplier) {
      page.drawText("Supplier:", { x: 50, y, size: 12, font: boldFont });
      page.drawText(purchaseOrder.supplier.supplierName, { x: 130, y, size: 12, font });
      y -= 20;
    }
    if (purchaseOrder.branch) {
      page.drawText("Cabang:", { x: 50, y, size: 12, font: boldFont });
      page.drawText(purchaseOrder.branch.name, { x: 130, y, size: 12, font });
      y -= 20;
    }
    y -= 20;

    // Items Table Header
    page.drawText("Item", { x: 50, y, size: 12, font: boldFont });
    page.drawText("Qty", { x: 300, y, size: 12, font: boldFont });
    page.drawText("Harga", { x: 380, y, size: 12, font: boldFont });
    page.drawText("Total", { x: 480, y, size: 12, font: boldFont });
    y -= 10;
    page.drawLine({ start: { x: 50, y }, end: { x: 550, y }, thickness: 0.5 });
    y -= 20;

    // Items
    for (const item of purchaseOrder.items) {
      const itemName = `${item.sparePart.name} (${item.sparePart.partCode})`;
      page.drawText(itemName.substring(0, 40), { x: 50, y, size: 10, font });
      page.drawText(String(item.quantity), { x: 300, y, size: 10, font });
      page.drawText(item.unitPrice.toLocaleString(), { x: 380, y, size: 10, font });
      page.drawText(item.totalPrice.toLocaleString(), { x: 480, y, size: 10, font });
      y -= 15;
    }

    y -= 20;
    page.drawLine({ start: { x: 350, y: y + 10 }, end: { x: 550, y: y + 10 }, thickness: 0.5 });

    // Totals
    page.drawText("Subtotal:", { x: 350, y, size: 10, font });
    page.drawText(purchaseOrder.subtotal.toLocaleString(), { x: 480, y, size: 10, font });
    y -= 15;
    page.drawText("Pajak (10%):", { x: 350, y, size: 10, font });
    page.drawText(purchaseOrder.tax.toLocaleString(), { x: 480, y, size: 10, font });
    y -= 15;
    page.drawText("Total:", { x: 350, y, size: 12, font: boldFont });
    page.drawText(purchaseOrder.grandTotal.toLocaleString(), { x: 480, y, size: 12, font: boldFont });

    y -= 40;
    if (purchaseOrder.notes) {
      page.drawText("Catatan:", { x: 50, y, size: 10, font: boldFont });
      page.drawText(purchaseOrder.notes, { x: 50, y: y - 15, size: 10, font });
    }

    const pdfBytes = await pdfDoc.save();
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="PO_${purchaseOrder.poNo}.pdf"`);
    res.send(Buffer.from(pdfBytes));
  } catch (error) {
    console.error("PDF Generation Error:", error);
    res.status(500).json({ error: "INTERNAL_SERVER_ERROR", message: "Gagal membuat PDF" });
  }
});

export default router;
