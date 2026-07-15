import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { z } from "zod";
import { prisma } from "./prisma.js";
import { signAccessToken, verifyPassword } from "./auth.js";
import { requireAuth, type AuthenticatedRequest } from "./middleware.js";
import purchaseOrdersRouter from "./purchase-orders.js";
import purchaseRequestsRouter from "./purchase-requests.js";
import invoicesRouter from "./invoices.js";
import sparePartCategoriesRouter from "./spare-part-categories.js";
import branchesRouter from "./branches.js";
import warehousesRouter from "./warehouses.js";
import usersRouter from "./users.js";
import vehiclesRouter from "./vehicles.js";
import workOrdersRouter from "./work-orders.js";
import notificationsRouter from "./notifications.js";
import suppliersRouter from "./suppliers.js";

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
    include: {
      role: true,
      branch: true,
      warehouse: { select: { id: true, name: true, branch: { select: { id: true, name: true } } } },
      customer: true,
      supplier: true,
      bank: true,
    },
  });
  if (!user) return res.status(404).json({ error: "NOT_FOUND" });
  const wh = user.warehouse as any;
  const effectiveBranch = user.branch
    ?? (wh?.branch ? { id: wh.branch.id, name: wh.branch.name } : null);
  return res.json({
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role.name,
    status: user.status,
    branch: effectiveBranch,
    warehouseId: user.warehouseId ?? null,
    warehouse: user.warehouse ? { id: user.warehouse.id, name: user.warehouse.name } : null,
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

  // Scope stok berdasarkan role:
  // ISS          → semua warehouse (null = no filter)
  // CP           → warehouse milik customer (langsung + via cabang)
  // ADMIN_CABANG / TEKNISI → warehouse milik cabang mereka
  // ADMIN_GUDANG → warehouse mereka sendiri
  const authReq = req as AuthenticatedRequest;
  const role = authReq.auth?.roleName ?? "";
  let warehouseFilter: number[] | null = null; // null = global

  if (["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"].includes(role)) {
    warehouseFilter = null;
  } else if (role === "ADMIN_CUSTOMER_PUSAT") {
    const user = await prisma.user.findUnique({
      where: { id: authReq.auth!.userId },
      select: { customerId: true },
    });
    if (user?.customerId) {
      const directWhs = await prisma.warehouse.findMany({
        where: { customerId: user.customerId },
        select: { id: true },
      });
      const branches = await prisma.branch.findMany({
        where: { customerId: user.customerId },
        select: { id: true },
      });
      const branchWhs = branches.length
        ? await prisma.warehouse.findMany({
            where: { branchId: { in: branches.map((b) => b.id) } },
            select: { id: true },
          })
        : [];
      warehouseFilter = [...directWhs, ...branchWhs].map((w) => w.id);
    } else {
      warehouseFilter = [];
    }
  } else if (role === "ADMIN_CABANG" || role === "TEKNISI") {
    const user = await prisma.user.findUnique({
      where: { id: authReq.auth!.userId },
      select: { branchId: true },
    });
    if (user?.branchId) {
      const whs = await prisma.warehouse.findMany({
        where: { branchId: user.branchId },
        select: { id: true },
      });
      warehouseFilter = whs.map((w) => w.id);
    } else {
      warehouseFilter = [];
    }
  } else if (role === "ADMIN_GUDANG") {
    const user = await prisma.user.findUnique({
      where: { id: authReq.auth!.userId },
      select: { warehouseId: true },
    });
    warehouseFilter = user?.warehouseId ? [user.warehouseId] : [];
  } else {
    warehouseFilter = [];
  }

  const parts = await prisma.sparePart.findMany({
    where: {
      AND: [
        q ? { OR: [{ name: { contains: q } }, { partCode: { contains: q } }, { brand: { contains: q } }] } : {},
        category ? { category: { name: category } } : {},
      ],
    },
    include: {
      category: true,
      supplier: true,
      // Untuk ADMIN_CUSTOMER_PUSAT, hitung stok hanya dari gudang mereka
      stocks: warehouseFilter !== null ? { where: { warehouseId: { in: warehouseFilter } } } : true,
    },
    orderBy: { name: "asc" },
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
    initial_stock: z.number().int().nonnegative().optional(),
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

  // Stok dimulai dari 0 — ditambah melalui alur stock-in / purchase order
  return res.status(201).json({
    id: created.id,
    part_code: created.partCode,
    name: created.name,
    category: created.category.name,
    brand: created.brand ?? "",
    price: created.sellPrice,
    purchase_price: created.purchasePrice,
    stock_quantity: 0,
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
    stock_quantity: z.number().int().nonnegative().optional(),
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
    include: { category: true, supplier: true, stocks: true },
  });

  if (parsed.data.stock_quantity !== undefined) {
    const authReq = req as AuthenticatedRequest;
    const roleName = authReq.auth?.roleName ?? "";
    const userId = authReq.auth!.userId;
    let warehouseId: number | null = null;

    if (["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"].includes(roleName)) {
      const wh = await prisma.warehouse.findFirst({ orderBy: { id: "asc" } });
      warehouseId = wh?.id ?? null;
    } else if (["ADMIN_CABANG", "TEKNISI"].includes(roleName)) {
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { branchId: true } });
      if (user?.branchId) {
        const wh = await prisma.warehouse.findFirst({ where: { branchId: user.branchId } });
        warehouseId = wh?.id ?? null;
      }
    } else if (roleName === "ADMIN_GUDANG") {
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { warehouseId: true } });
      warehouseId = user?.warehouseId ?? null;
    } else if (roleName === "ADMIN_CUSTOMER_PUSAT") {
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { customerId: true } });
      if (user?.customerId) {
        const wh = await prisma.warehouse.findFirst({ where: { customerId: user.customerId } });
        warehouseId = wh?.id ?? null;
      }
    }

    if (warehouseId) {
      await prisma.inventoryStock.upsert({
        where: { warehouseId_sparePartId: { warehouseId, sparePartId: id } },
        update: { quantity: parsed.data.stock_quantity },
        create: { warehouseId, sparePartId: id, quantity: parsed.data.stock_quantity },
      });
    }
  }

  const stockQty = parsed.data.stock_quantity ?? updated.stocks.reduce((acc, s) => acc + s.quantity, 0);

  return res.json({
    id: updated.id,
    part_code: updated.partCode,
    name: updated.name,
    category: updated.category.name,
    brand: updated.brand ?? "",
    price: updated.sellPrice,
    purchase_price: updated.purchasePrice,
    stock_quantity: stockQty,
    minimum_stock: updated.minStock,
    maximum_stock: updated.maxStock,
    status: updated.status,
    supplier: updated.supplier ? { id: updated.supplier.id, name: updated.supplier.supplierName } : null,
  });
});

// PUT /spare-parts/:id/stock — update stok per gudang (bisa diakses semua role yang bisa lihat suku cadang)
app.put("/spare-parts/:id/stock", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const bodySchema = z.object({
    warehouseId: z.number().int().positive(),
    quantity: z.number().int().nonnegative(),
  });
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.flatten() });

  const authReq = req as AuthenticatedRequest;
  const roleName = authReq.auth?.roleName;
  const userId = authReq.auth?.userId!;

  // Role selain super admin / operasional: validasi akses ke warehouse
  if (!["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"].includes(roleName ?? "")) {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { customerId: true, branchId: true, warehouseId: true } });
    const warehouse = await prisma.warehouse.findUnique({ where: { id: parsed.data.warehouseId }, select: { customerId: true, branchId: true } });
    if (!warehouse) return res.status(403).json({ error: "FORBIDDEN" });

    if (["ADMIN_CABANG", "TEKNISI"].includes(roleName ?? "")) {
      // Hanya boleh update warehouse branch sendiri
      if (!user?.branchId || warehouse.branchId !== user.branchId) return res.status(403).json({ error: "FORBIDDEN" });
    } else if (roleName === "ADMIN_GUDANG") {
      // Hanya boleh update warehouse sendiri
      if (parsed.data.warehouseId !== user?.warehouseId) return res.status(403).json({ error: "FORBIDDEN" });
    } else if (roleName === "ADMIN_CUSTOMER_PUSAT") {
      // Boleh update semua warehouse milik customer mereka
      if (!user?.customerId || warehouse.customerId !== user.customerId) return res.status(403).json({ error: "FORBIDDEN" });
    } else {
      return res.status(403).json({ error: "FORBIDDEN" });
    }
  }

  const part = await prisma.sparePart.findUnique({ where: { id } });
  if (!part) return res.status(404).json({ error: "NOT_FOUND" });

  await prisma.inventoryStock.upsert({
    where: { warehouseId_sparePartId: { warehouseId: parsed.data.warehouseId, sparePartId: id } },
    update: { quantity: parsed.data.quantity },
    create: { warehouseId: parsed.data.warehouseId, sparePartId: id, quantity: parsed.data.quantity },
  });

  return res.json({ ok: true });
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

app.use("/branches", branchesRouter);
app.use("/warehouses", warehousesRouter);
app.use("/users", usersRouter);
app.use("/vehicles", vehiclesRouter);
app.use("/work-orders", workOrdersRouter);

app.use("/purchase-orders", purchaseOrdersRouter);
app.use("/purchase-requests", purchaseRequestsRouter);
app.use("/invoices", invoicesRouter);
app.use("/spare-part-categories", sparePartCategoriesRouter);
app.use("/notifications", notificationsRouter);
app.use("/suppliers-mgmt", suppliersRouter);

const port = Number(process.env.PORT ?? 3001);
app.listen(port, () => {
  process.stdout.write(`API listening on http://localhost:${port}\n`);
});
