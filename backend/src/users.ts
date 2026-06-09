import { Router } from "express";
import { z } from "zod";
import { prisma } from "./prisma.js";
import { requireAuth, requireRole, type AuthenticatedRequest } from "./middleware.js";
import { hashPassword } from "./auth.js";

const router = Router();

const ISS_ROLES = new Set(["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "FINANCE_ISS", "MANAGEMENT_ISS"]);
const CP_FORBIDDEN_ROLES = new Set([...ISS_ROLES, "ADMIN_CUSTOMER_PUSAT"]);
const CUSTOMER_ALLOWED_ROLES = new Set(["ADMIN_CABANG", "ADMIN_GUDANG"]);
const CABANG_ALLOWED_ROLES = new Set(["ADMIN_GUDANG"]);

async function getCabangBranchId(userId: number): Promise<number | null> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { branchId: true } });
  return user?.branchId ?? null;
}

async function cabangCanAccessUser(branchId: number, targetUser: { role: { name: string }; warehouseId: number | null }): Promise<boolean> {
  if (!CABANG_ALLOWED_ROLES.has(targetUser.role.name)) return false;
  if (!targetUser.warehouseId) return false;
  const wh = await prisma.warehouse.findUnique({ where: { id: targetUser.warehouseId }, select: { branchId: true } });
  return wh?.branchId === branchId;
}

const USER_INCLUDE = {
  role: true,
  branch: { select: { id: true, name: true } },
  warehouse: { select: { id: true, name: true } },
  customer: { select: { id: true, companyName: true } },
} as const;

const userShape = (u: any) => ({
  id: u.id,
  username: u.username,
  fullName: u.fullName,
  email: u.email ?? "",
  phone: u.phone ?? "",
  role: u.role.name,
  roleId: u.roleId,
  branchId: u.branchId ?? null,
  branch: u.branch ? { id: u.branch.id, name: u.branch.name } : null,
  warehouseId: u.warehouseId ?? null,
  warehouse: u.warehouse ? { id: u.warehouse.id, name: u.warehouse.name } : null,
  customerId: u.customerId ?? null,
  customer: u.customer ? { id: u.customer.id, name: u.customer.companyName } : null,
  status: u.status,
  lastLoginAt: u.lastLoginAt ?? null,
  createdAt: u.createdAt,
});

// null = global (Super Admin), positive number = scoped to customer, -1 = error
async function getScope(req: AuthenticatedRequest): Promise<number | null> {
  if (req.auth?.roleName === "SUPER_ADMIN_ISS") return null;
  const user = await prisma.user.findUnique({ where: { id: req.auth!.userId }, select: { customerId: true } });
  return user?.customerId ?? -1;
}

// GET /users
router.get("/", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG"]), async (req: AuthenticatedRequest, res) => {
  const role = req.auth?.roleName ?? "";

  if (role === "ADMIN_CABANG") {
    const branchId = await getCabangBranchId(req.auth!.userId);
    if (!branchId) return res.status(403).json({ error: "FORBIDDEN" });
    const branchWhs = await prisma.warehouse.findMany({ where: { branchId }, select: { id: true } });
    const whIds = branchWhs.map((w) => w.id);
    const users = await prisma.user.findMany({
      where: { role: { name: "ADMIN_GUDANG" }, warehouseId: { in: whIds } },
      orderBy: { fullName: "asc" },
      include: USER_INCLUDE,
    });
    return res.json(users.map(userShape));
  }

  const scope = await getScope(req);
  if (scope === -1) return res.status(403).json({ error: "FORBIDDEN" });
  const users = await prisma.user.findMany({
    where: scope !== null
      ? { customerId: scope, role: { name: { in: [...CUSTOMER_ALLOWED_ROLES] } } }
      : undefined,
    orderBy: { fullName: "asc" },
    include: USER_INCLUDE,
  });
  return res.json(users.map(userShape));
});

// GET /users/roles
router.get("/roles", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG"]), async (req: AuthenticatedRequest, res) => {
  const role = req.auth?.roleName ?? "";
  const isSuperAdmin = role === "SUPER_ADMIN_ISS";
  const isCabang = role === "ADMIN_CABANG";
  const roles = await prisma.role.findMany({
    where: isSuperAdmin ? undefined : { name: { in: isCabang ? [...CABANG_ALLOWED_ROLES] : [...CUSTOMER_ALLOWED_ROLES] } },
    orderBy: { name: "asc" },
  });
  return res.json(roles.map((r) => ({ id: r.id, name: r.name, description: r.description ?? "" })));
});

// GET /users/customer-admins
router.get("/customer-admins", requireAuth, requireRole(["SUPER_ADMIN_ISS"]), async (_req, res) => {
  const admins = await prisma.user.findMany({
    where: { role: { name: "ADMIN_CUSTOMER_PUSAT" }, customerId: { not: null } },
    include: { customer: { select: { id: true, companyName: true } } },
    orderBy: { fullName: "asc" },
  });
  return res.json(admins.map((u) => ({
    userId: u.id,
    fullName: u.fullName,
    customerId: u.customerId,
    companyName: u.customer?.companyName ?? "",
  })));
});

const createSchema = z.object({
  username: z.string().min(3).max(50).trim(),
  fullName: z.string().min(1).max(100).trim(),
  email: z.string().email().trim().optional().or(z.literal("")),
  phone: z.string().max(20).trim().optional(),
  password: z.string().min(6),
  roleId: z.number().int().positive(),
  branchId: z.number().int().positive().nullable().optional(),
  warehouseId: z.number().int().positive().nullable().optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "PENDING", "SUSPENDED"]).optional(),
});

// POST /users
router.post("/", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG"]), async (req: AuthenticatedRequest, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.flatten() });

  const reqRole = req.auth?.roleName ?? "";
  const existing = await prisma.user.findUnique({ where: { username: parsed.data.username } });
  if (existing) return res.status(409).json({ error: "USERNAME_TAKEN" });

  const role = await prisma.role.findUnique({ where: { id: parsed.data.roleId }, select: { name: true } });

  // ADMIN_CABANG: hanya bisa buat ADMIN_GUDANG, di warehouse milik branch mereka
  if (reqRole === "ADMIN_CABANG") {
    if (!CABANG_ALLOWED_ROLES.has(role?.name ?? "")) return res.status(403).json({ error: "FORBIDDEN" });
    const branchId = await getCabangBranchId(req.auth!.userId);
    if (!branchId) return res.status(403).json({ error: "FORBIDDEN" });
    if (parsed.data.warehouseId) {
      const wh = await prisma.warehouse.findUnique({ where: { id: parsed.data.warehouseId }, select: { branchId: true } });
      if (wh?.branchId !== branchId) return res.status(403).json({ error: "FORBIDDEN" });
    }
    const branch = await prisma.branch.findUnique({ where: { id: branchId }, select: { customerId: true } });
    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        username: parsed.data.username,
        fullName: parsed.data.fullName,
        email: parsed.data.email || null,
        phone: parsed.data.phone || null,
        passwordHash,
        roleId: parsed.data.roleId,
        branchId,
        warehouseId: parsed.data.warehouseId ?? null,
        customerId: branch?.customerId ?? null,
        status: parsed.data.status ?? "ACTIVE",
      },
      include: USER_INCLUDE,
    });
    return res.status(201).json(userShape(user));
  }

  const scope = await getScope(req);
  if (scope === -1) return res.status(403).json({ error: "FORBIDDEN" });

  // ADMIN_CUSTOMER_PUSAT can only assign ADMIN_CABANG or ADMIN_GUDANG
  if (scope !== null && !CUSTOMER_ALLOWED_ROLES.has(role?.name ?? "")) {
    return res.status(403).json({ error: "FORBIDDEN" });
  }

  let customerId: number | null = null;
  if (scope !== null) {
    customerId = scope;
  } else if (role && !ISS_ROLES.has(role.name)) {
    const firstCustomer = await prisma.customer.findFirst({ orderBy: { id: "asc" } });
    customerId = firstCustomer?.id ?? null;
  }

  if (role?.name === "ADMIN_CUSTOMER_PUSAT" && customerId) {
    const existingAdmin = await prisma.user.findFirst({
      where: { customerId, role: { name: "ADMIN_CUSTOMER_PUSAT" } },
    });
    if (existingAdmin) return res.status(409).json({ error: "ADMIN_CUSTOMER_PUSAT_EXISTS" });
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const user = await prisma.user.create({
    data: {
      username: parsed.data.username,
      fullName: parsed.data.fullName,
      email: parsed.data.email || null,
      phone: parsed.data.phone || null,
      passwordHash,
      roleId: parsed.data.roleId,
      branchId: parsed.data.branchId ?? null,
      warehouseId: parsed.data.warehouseId ?? null,
      customerId,
      status: parsed.data.status ?? "ACTIVE",
    },
    include: USER_INCLUDE,
  });

  return res.status(201).json(userShape(user));
});

const updateSchema = z.object({
  fullName: z.string().min(1).max(100).trim().optional(),
  email: z.string().email().trim().optional().or(z.literal("")),
  phone: z.string().max(20).trim().optional(),
  password: z.string().min(6).optional(),
  roleId: z.number().int().positive().optional(),
  branchId: z.number().int().positive().nullable().optional(),
  warehouseId: z.number().int().positive().nullable().optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "PENDING", "SUSPENDED"]).optional(),
});

// PUT /users/:id
router.put("/:id", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG"]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "BAD_REQUEST", details: parsed.error.flatten() });

  const existing = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!existing) return res.status(404).json({ error: "NOT_FOUND" });

  const reqRole = req.auth?.roleName ?? "";

  // ADMIN_CABANG: hanya bisa edit ADMIN_GUDANG di warehouse branch mereka
  if (reqRole === "ADMIN_CABANG") {
    const branchId = await getCabangBranchId(req.auth!.userId);
    if (!branchId) return res.status(403).json({ error: "FORBIDDEN" });
    const canAccess = await cabangCanAccessUser(branchId, existing as any);
    if (!canAccess) return res.status(403).json({ error: "FORBIDDEN" });
    if (parsed.data.roleId) {
      const newRole = await prisma.role.findUnique({ where: { id: parsed.data.roleId }, select: { name: true } });
      if (!CABANG_ALLOWED_ROLES.has(newRole?.name ?? "")) return res.status(403).json({ error: "FORBIDDEN" });
    }
    if (parsed.data.warehouseId) {
      const wh = await prisma.warehouse.findUnique({ where: { id: parsed.data.warehouseId }, select: { branchId: true } });
      if (wh?.branchId !== branchId) return res.status(403).json({ error: "FORBIDDEN" });
    }
    const data: Record<string, unknown> = {};
    if (parsed.data.fullName !== undefined) data.fullName = parsed.data.fullName;
    if (parsed.data.email !== undefined) data.email = parsed.data.email || null;
    if (parsed.data.phone !== undefined) data.phone = parsed.data.phone || null;
    if (parsed.data.roleId !== undefined) data.roleId = parsed.data.roleId;
    if (parsed.data.warehouseId !== undefined) data.warehouseId = parsed.data.warehouseId;
    if (parsed.data.status !== undefined) data.status = parsed.data.status;
    if (parsed.data.password) data.passwordHash = await hashPassword(parsed.data.password);
    const updated = await prisma.user.update({ where: { id }, data, include: USER_INCLUDE });
    return res.json(userShape(updated));
  }

  const scope = await getScope(req);
  if (scope === -1) return res.status(403).json({ error: "FORBIDDEN" });
  if (scope !== null && existing.customerId !== scope) return res.status(403).json({ error: "FORBIDDEN" });

  // ADMIN_CUSTOMER_PUSAT can only edit ADMIN_CABANG or ADMIN_GUDANG users
  if (scope !== null && !CUSTOMER_ALLOWED_ROLES.has(existing.role.name)) {
    return res.status(403).json({ error: "FORBIDDEN" });
  }

  if (parsed.data.roleId && parsed.data.roleId !== existing.roleId) {
    const newRole = await prisma.role.findUnique({ where: { id: parsed.data.roleId }, select: { name: true } });

    // ADMIN_CUSTOMER_PUSAT can only assign ADMIN_CABANG or ADMIN_GUDANG
    if (scope !== null && !CUSTOMER_ALLOWED_ROLES.has(newRole?.name ?? "")) {
      return res.status(403).json({ error: "FORBIDDEN" });
    }

    if (newRole?.name === "ADMIN_CUSTOMER_PUSAT" && existing.customerId) {
      const existingAdmin = await prisma.user.findFirst({
        where: { customerId: existing.customerId, role: { name: "ADMIN_CUSTOMER_PUSAT" }, NOT: { id } },
      });
      if (existingAdmin) return res.status(409).json({ error: "ADMIN_CUSTOMER_PUSAT_EXISTS" });
    }
  }

  const data: Record<string, unknown> = {};
  if (parsed.data.fullName !== undefined) data.fullName = parsed.data.fullName;
  if (parsed.data.email !== undefined) data.email = parsed.data.email || null;
  if (parsed.data.phone !== undefined) data.phone = parsed.data.phone || null;
  if (parsed.data.roleId !== undefined) data.roleId = parsed.data.roleId;
  if (parsed.data.branchId !== undefined) data.branchId = parsed.data.branchId;
  if (parsed.data.warehouseId !== undefined) data.warehouseId = parsed.data.warehouseId;
  if (parsed.data.status !== undefined) data.status = parsed.data.status;
  if (parsed.data.password) data.passwordHash = await hashPassword(parsed.data.password);

  const updated = await prisma.user.update({
    where: { id },
    data,
    include: USER_INCLUDE,
  });

  return res.json(userShape(updated));
});

// DELETE /users/:id
router.delete("/:id", requireAuth, requireRole(["SUPER_ADMIN_ISS", "ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG"]), async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isFinite(id)) return res.status(400).json({ error: "BAD_REQUEST" });

  if (id === req.auth?.userId) return res.status(409).json({ error: "CANNOT_DELETE_SELF" });

  const existing = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!existing) return res.status(404).json({ error: "NOT_FOUND" });

  const reqRole = req.auth?.roleName ?? "";

  // ADMIN_CABANG: hanya bisa hapus ADMIN_GUDANG di warehouse branch mereka
  if (reqRole === "ADMIN_CABANG") {
    const branchId = await getCabangBranchId(req.auth!.userId);
    if (!branchId) return res.status(403).json({ error: "FORBIDDEN" });
    const canAccess = await cabangCanAccessUser(branchId, existing as any);
    if (!canAccess) return res.status(403).json({ error: "FORBIDDEN" });
    await prisma.user.delete({ where: { id } });
    return res.status(204).end();
  }

  const scope = await getScope(req);
  if (scope === -1) return res.status(403).json({ error: "FORBIDDEN" });
  if (scope !== null && existing.customerId !== scope) return res.status(403).json({ error: "FORBIDDEN" });

  // ADMIN_CUSTOMER_PUSAT can only delete ADMIN_CABANG or ADMIN_GUDANG users
  if (scope !== null && !CUSTOMER_ALLOWED_ROLES.has(existing.role.name)) {
    return res.status(403).json({ error: "FORBIDDEN" });
  }

  await prisma.user.delete({ where: { id } });
  return res.status(204).end();
});

export default router;
