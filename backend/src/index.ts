import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { z } from "zod";
import { prisma } from "./prisma.js";
import { signAccessToken, verifyPassword } from "./auth.js";
import { requireAuth, type AuthenticatedRequest } from "./middleware.js";
import purchaseOrdersRouter from "./purchase-orders.js"; // Import router PO
import purchaseRequestsRouter from "./purchase-requests.js"; // Import router PR

const app = express();
app.use(express.json({ limit: "2mb" }));
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(",").map((s) => s.trim()) ?? true,
    credentials: true,
  }),
);

app.get("/health", (_req, res) => res.json({ ok: true }));

app.post("/auth/login", async (req, res) => {
  const bodySchema = z.object({
    username: z.string().min(1),
    password: z.string().min(1),
  });
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST" });

  const identifier = parsed.data.username.trim().toLowerCase();
  const user = identifier.includes("@")
    ? await prisma.user.findFirst({ where: { email: identifier }, include: { role: true } })
    : await prisma.user.findUnique({ where: { username: identifier }, include: { role: true } });
  if (!user || user.status !== "ACTIVE") return res.status(401).json({ error: "INVALID_CREDENTIALS" });

  const ok = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: "INVALID_CREDENTIALS" });

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  const token = signAccessToken({ sub: String(user.id), role: user.role.name });
  return res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      role: user.role.name,
    },
  });
});

app.get("/auth/me", requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.auth!.userId },
    include: { role: true, branch: true, customer: true, supplier: true, bank: true },
  });
  if (!user) return res.status(404).json({ error: "NOT_FOUND" });
  return res.json({
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role.name,
    status: user.status,
    branch: user.branch ? { id: user.branch.id, name: user.branch.name } : null,
    customer: user.customer ? { id: user.customer.id, companyName: user.customer.companyName } : null,
    supplier: user.supplier ? { id: user.supplier.id, supplierName: user.supplier.supplierName } : null,
    bank: user.bank ? { id: user.bank.id, name: user.bank.name } : null,
  });
});

app.get("/spare-parts", requireAuth, async (req, res) => {
  const querySchema = z.object({
    q: z.string().optional(),
    category: z.string().optional(),
  });
  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST" });

  const q = parsed.data.q?.trim();
  const category = parsed.data.category?.trim();

  const parts = await prisma.sparePart.findMany({
    where: {
      AND: [
        q
          ? {
              OR: [
                { name: { contains: q } },
                { partCode: { contains: q } },
                { brand: { contains: q } },
              ],
            }
          : {},
        category ? { category: { name: category } } : {},
      ],
    },
    include: { category: true, supplier: true, stocks: true },
    orderBy: { updatedAt: "desc" },
  });

  return res.json(
    parts.map((p) => ({
      id: p.id,
      part_code: p.partCode,
      name: p.name,
      category: p.category.name,
      brand: p.brand ?? "",
      price: p.sellPrice,
      purchase_price: p.purchasePrice,
      stock_quantity: p.stocks.reduce((acc, s) => acc + s.quantity, 0),
      minimum_stock: p.minStock,
      maximum_stock: p.maxStock,
      status: p.status,
      supplier: p.supplier ? { id: p.supplier.id, name: p.supplier.supplierName } : null,
    })),
  );
});

app.post("/spare-parts", requireAuth, async (req, res) => {
  const bodySchema = z.object({
    part_code: z.string().min(1),
    name: z.string().min(1),
    category: z.string().min(1),
    brand: z.string().optional(),
    sell_price: z.number().int().nonnegative().optional(),
    purchase_price: z.number().int().nonnegative().optional(),
    min_stock: z.number().int().nonnegative().optional(),
    max_stock: z.number().int().nonnegative().optional(),
    supplier_id: z.number().int().positive().optional(),
    description: z.string().optional(),
    unit: z.string().optional(),
    compatible_for: z.string().optional(),
  });
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST" });

  const category = await prisma.sparePartCategory.upsert({
    where: { name: parsed.data.category },
    update: {},
    create: { name: parsed.data.category },
  });

  const created = await prisma.sparePart.create({
    data: {
      partCode: parsed.data.part_code,
      name: parsed.data.name,
      categoryId: category.id,
      brand: parsed.data.brand,
      sellPrice: parsed.data.sell_price ?? 0,
      purchasePrice: parsed.data.purchase_price ?? 0,
      minStock: parsed.data.min_stock ?? 0,
      maxStock: parsed.data.max_stock ?? 0,
      supplierId: parsed.data.supplier_id,
      description: parsed.data.description,
      unit: parsed.data.unit,
      compatibleFor: parsed.data.compatible_for,
    },
    include: { category: true, supplier: true },
  });

  return res.status(201).json({
    id: created.id,
    part_code: created.partCode,
    name: created.name,
    category: created.category.name,
    brand: created.brand ?? "",
    price: created.sellPrice,
    purchase_price: created.purchasePrice,
    minimum_stock: created.minStock,
    maximum_stock: created.maxStock,
    status: created.status,
    supplier: created.supplier ? { id: created.supplier.id, name: created.supplier.supplierName } : null,
  });
});

app.get("/spare-parts/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const part = await prisma.sparePart.findUnique({
    where: { id },
    include: { category: true, supplier: true, stocks: true },
  });
  if (!part) return res.status(404).json({ error: "NOT_FOUND" });
  return res.json({
    id: part.id,
    part_code: part.partCode,
    name: part.name,
    category: part.category.name,
    brand: part.brand ?? "",
    price: part.sellPrice,
    purchase_price: part.purchasePrice,
    stock_quantity: part.stocks.reduce((acc, s) => acc + s.quantity, 0),
    minimum_stock: part.minStock,
    maximum_stock: part.maxStock,
    status: part.status,
    supplier: part.supplier ? { id: part.supplier.id, name: part.supplier.supplierName } : null,
    description: part.description ?? "",
    unit: part.unit ?? "",
    compatible_for: part.compatibleFor ?? "",
  });
});

app.put("/spare-parts/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const bodySchema = z.object({
    part_code: z.string().min(1).optional(),
    name: z.string().min(1).optional(),
    category: z.string().min(1).optional(),
    brand: z.string().optional(),
    sell_price: z.number().int().nonnegative().optional(),
    purchase_price: z.number().int().nonnegative().optional(),
    min_stock: z.number().int().nonnegative().optional(),
    max_stock: z.number().int().nonnegative().optional(),
    supplier_id: z.number().int().positive().nullable().optional(),
    description: z.string().optional(),
    unit: z.string().optional(),
    compatible_for: z.string().optional(),
    status: z.enum(["TERSEDIA", "RENDAH", "HABIS", "DISCONTINUED"]).optional(),
  });
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST" });

  const existing = await prisma.sparePart.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: "NOT_FOUND" });

  const categoryId = parsed.data.category
    ? (
        await prisma.sparePartCategory.upsert({
          where: { name: parsed.data.category },
          update: {},
          create: { name: parsed.data.category },
        })
      ).id
    : undefined;

  const updated = await prisma.sparePart.update({
    where: { id },
    data: {
      partCode: parsed.data.part_code,
      name: parsed.data.name,
      categoryId,
      brand: parsed.data.brand,
      sellPrice: parsed.data.sell_price,
      purchasePrice: parsed.data.purchase_price,
      minStock: parsed.data.min_stock,
      maxStock: parsed.data.max_stock,
      supplierId: parsed.data.supplier_id === null ? null : parsed.data.supplier_id,
      description: parsed.data.description,
      unit: parsed.data.unit,
      compatibleFor: parsed.data.compatible_for,
      status: parsed.data.status,
    },
    include: { category: true, supplier: true },
  });

  return res.json({
    id: updated.id,
    part_code: updated.partCode,
    name: updated.name,
    category: updated.category.name,
    brand: updated.brand ?? "",
    price: updated.sellPrice,
    purchase_price: updated.purchasePrice,
    minimum_stock: updated.minStock,
    maximum_stock: updated.maxStock,
    status: updated.status,
    supplier: updated.supplier ? { id: updated.supplier.id, name: updated.supplier.supplierName } : null,
  });
});

app.delete("/spare-parts/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });
  const existing = await prisma.sparePart.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: "NOT_FOUND" });
  await prisma.sparePart.delete({ where: { id } });
  return res.status(204).send();
});

// GET all Customers
app.get("/customers", requireAuth, async (_req, res) => {
  const customers = await prisma.customer.findMany({
    orderBy: { companyName: "asc" },
  });
  return res.json(customers);
});

// GET all Suppliers
app.get("/suppliers", requireAuth, async (_req, res) => {
  const suppliers = await prisma.supplier.findMany({
    orderBy: { supplierName: "asc" },
  });
  return res.json(suppliers);
});

// GET all Branches
app.get("/branches", requireAuth, async (_req, res) => {
  const branches = await prisma.branch.findMany({
    orderBy: { name: "asc" },
  });
  return res.json(branches);
});

app.use("/purchase-orders", purchaseOrdersRouter); // Gunakan router Purchase Orders
app.use("/purchase-requests", purchaseRequestsRouter); // Gunakan router Purchase Requests

const port = Number(process.env.PORT ?? 3001);
app.listen(port, () => {
  process.stdout.write(`API listening on http://localhost:${port}\n`);
});
