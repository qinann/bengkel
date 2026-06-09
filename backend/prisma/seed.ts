import "dotenv/config";
import { prisma } from "../src/prisma.js";
import { hashPassword } from "../src/auth.js";

const roleNames = [
  "SUPER_ADMIN_ISS",
  "ADMIN_OPERASIONAL_ISS",
  "FINANCE_ISS",
  "MANAGEMENT_ISS",
  "ADMIN_CUSTOMER_PUSAT",
  "ADMIN_CABANG",
  "ADMIN_GUDANG",
  "TEKNISI",
  "SUPPLIER",
  "BANK",
  "AUDITOR_VIEWER",
] as const;

const sparePartCategories = [
  "Filter Oli",
  "Filter Udara",
  "Filter Solar",
  "Kampas Rem",
  "Sistem Rem",
  "Clutch Kit",
  "Komponen Transmisi",
  "Oli Mesin",
  "Pelumas",
  "Suspensi",
  "Shock Absorber",
  "Komponen Mesin",
  "Sistem Kelistrikan",
  "Aki / Battery",
  "Ban Kendaraan Niaga",
  "Lampu",
  "Wiper",
  "Radiator",
  "Belt",
  "Hose",
  "Suku cadang lain",
] as const;

async function main() {
  const roles = await Promise.all(
    roleNames.map((name) =>
      prisma.role.upsert({
        where: { name },
        update: {},
        create: { name },
      }),
    ),
  );

  const superAdminRole = roles.find((r) => r.name === "SUPER_ADMIN_ISS")!;

  const customer = await prisma.customer.upsert({
    where: { companyName: "PT Adonai Alfa Omega" },
    update: {},
    create: {
      companyName: "PT Adonai Alfa Omega",
      businessType: "Produsen roti dan distribusi",
      status: "Active",
    },
  });

  const jakarta = await prisma.branch.upsert({
    where: {
      id: 1,
    },
    update: {
      customerId: customer.id,
      name: "Jakarta Pusat",
      city: "Jakarta",
      province: "DKI Jakarta",
      status: "Active",
    },
    create: {
      customerId: customer.id,
      name: "Jakarta Pusat",
      city: "Jakarta",
      province: "DKI Jakarta",
      status: "Active",
    },
  });

  await prisma.warehouse.upsert({
    where: { id: 1 },
    update: {
      name: "Gudang Cabang Jakarta Pusat",
      type: "CABANG",
      branchId: jakarta.id,
      customerId: customer.id,
      status: "ACTIVE",
    },
    create: {
      name: "Gudang Cabang Jakarta Pusat",
      type: "CABANG",
      branchId: jakarta.id,
      customerId: customer.id,
      status: "ACTIVE",
    },
  });

  await Promise.all(
    sparePartCategories.map((name) =>
      prisma.sparePartCategory.upsert({
        where: { name },
        update: {},
        create: { name },
      }),
    ),
  );

  const password = process.env.ADMIN_DEFAULT_PASSWORD ?? "admin123";
  const passwordHash = await hashPassword(password);

  const supplier = await prisma.supplier.upsert({
    where: { id: 1 },
    update: { supplierName: "PT Denso Indonesia", email: "supplier@demo.local" },
    create: { supplierName: "PT Denso Indonesia", email: "supplier@demo.local", verification: "VERIFIED" },
  });

  const bank = await prisma.bank.upsert({
    where: { id: 1 },
    update: { name: "Bank Demo", email: "bank@demo.local" },
    create: { name: "Bank Demo", email: "bank@demo.local" },
  });

  const usersToEnsure = [
    { username: "admin", email: "admin@gmail.com", fullName: "Super Admin", roleName: "SUPER_ADMIN_ISS", branchId: jakarta.id },
    { username: "operasional", email: "operasional@gmail.com", fullName: "Admin Operasional", roleName: "ADMIN_OPERASIONAL_ISS", branchId: jakarta.id },
    { username: "finance", email: "finance@gmail.com", fullName: "Finance", roleName: "FINANCE_ISS", branchId: jakarta.id },
    { username: "management", email: "management@gmail.com", fullName: "Management", roleName: "MANAGEMENT_ISS", branchId: jakarta.id },
    { username: "customer", email: "customer@gmail.com", fullName: "Admin Customer Pusat", roleName: "ADMIN_CUSTOMER_PUSAT", branchId: jakarta.id },
    { username: "cabang", email: "cabang@gmail.com", fullName: "Admin Cabang", roleName: "ADMIN_CABANG", branchId: jakarta.id },
    { username: "teknisi", email: "teknisi@gmail.com", fullName: "Teknisi", roleName: "TEKNISI", branchId: jakarta.id },
    { username: "supplier", email: "supplier@gmail.com", fullName: "Supplier", roleName: "SUPPLIER", supplierId: supplier.id },
    { username: "bank", email: "bank@gmail.com", fullName: "Bank", roleName: "BANK", bankId: bank.id },
    { username: "auditor", email: "auditor@gmail.com", fullName: "Auditor", roleName: "AUDITOR_VIEWER", branchId: jakarta.id },
  ] as const;

  for (const user of usersToEnsure) {
    const role = roles.find((r) => r.name === user.roleName) ?? superAdminRole;
    await prisma.user.upsert({
      where: { username: user.username },
      update: {
        fullName: user.fullName,
        email: user.email,
        passwordHash,
        roleId: role.id,
        status: "ACTIVE",
        customerId: customer.id,
        branchId: "branchId" in user ? user.branchId : null,
        supplierId: "supplierId" in user ? user.supplierId : null,
        bankId: "bankId" in user ? user.bankId : null,
      },
      create: {
        username: user.username,
        fullName: user.fullName,
        email: user.email,
        passwordHash,
        roleId: role.id,
        status: "ACTIVE",
        customerId: customer.id,
        branchId: "branchId" in user ? user.branchId : null,
        supplierId: "supplierId" in user ? user.supplierId : null,
        bankId: "bankId" in user ? user.bankId : null,
      },
    });
  }

  const categoryFilterOli = await prisma.sparePartCategory.findUnique({ where: { name: "Filter Oli" } });
  const categoryKampasRem = await prisma.sparePartCategory.findUnique({ where: { name: "Kampas Rem" } });
  const categoryAki = await prisma.sparePartCategory.findUnique({ where: { name: "Aki / Battery" } });
  const categoryBan = await prisma.sparePartCategory.findUnique({ where: { name: "Ban Kendaraan Niaga" } });
  const categoryOli = await prisma.sparePartCategory.findUnique({ where: { name: "Oli Mesin" } });
  const categoryClutch = await prisma.sparePartCategory.findUnique({ where: { name: "Clutch Kit" } });
  const categoryShock = await prisma.sparePartCategory.findUnique({ where: { name: "Shock Absorber" } });
  const categoryFilterUdara = await prisma.sparePartCategory.findUnique({ where: { name: "Filter Udara" } });
  const categoryFilterSolar = await prisma.sparePartCategory.findUnique({ where: { name: "Filter Solar" } });

  const parts = [
    { partCode: "FO-001", name: "Filter Oli Toyota Avanza", categoryId: categoryFilterOli?.id, brand: "Denso", sellPrice: 85000, minStock: 10, maxStock: 100, stock: 45 },
    { partCode: "KR-012", name: "Kampas Rem Depan Set", categoryId: categoryKampasRem?.id, brand: "Brembo", sellPrice: 450000, minStock: 5, maxStock: 40, stock: 3 },
    { partCode: "AK-005", name: "Aki 12V 60Ah", categoryId: categoryAki?.id, brand: "GS Astra", sellPrice: 1200000, minStock: 3, maxStock: 20, stock: 0 },
    { partCode: "BN-008", name: "Ban 205/65R16", categoryId: categoryBan?.id, brand: "Bridgestone", sellPrice: 950000, minStock: 8, maxStock: 40, stock: 24 },
    { partCode: "OM-003", name: "Oli Mesin 10W-40 4L", categoryId: categoryOli?.id, brand: "Shell", sellPrice: 320000, minStock: 20, maxStock: 200, stock: 120 },
    { partCode: "CK-002", name: "Clutch Kit Isuzu Elf", categoryId: categoryClutch?.id, brand: "Exedy", sellPrice: 2800000, minStock: 3, maxStock: 20, stock: 2 },
    { partCode: "SA-007", name: "Shock Absorber Belakang", categoryId: categoryShock?.id, brand: "Kayaba", sellPrice: 650000, minStock: 4, maxStock: 60, stock: 8 },
    { partCode: "FU-004", name: "Filter Udara Mitsubishi L300", categoryId: categoryFilterUdara?.id, brand: "Sakura", sellPrice: 125000, minStock: 5, maxStock: 80, stock: 0 },
    { partCode: "FS-009", name: "Filter Solar Hino Dutro", categoryId: categoryFilterSolar?.id, brand: "Sakura", sellPrice: 95000, minStock: 5, maxStock: 80, stock: 15 },
  ];

  for (const part of parts) {
    if (!part.categoryId) continue;
    const status = part.stock <= 0 ? "HABIS" : part.stock < part.minStock ? "RENDAH" : "TERSEDIA";
    const saved = await prisma.sparePart.upsert({
      where: { partCode: part.partCode },
      update: {
        name: part.name,
        categoryId: part.categoryId,
        brand: part.brand,
        sellPrice: part.sellPrice,
        status,
        minStock: part.minStock,
        maxStock: part.maxStock,
      },
      create: {
        partCode: part.partCode,
        name: part.name,
        categoryId: part.categoryId,
        brand: part.brand,
        sellPrice: part.sellPrice,
        purchasePrice: Math.max(0, Math.floor(part.sellPrice * 0.8)),
        status,
        minStock: part.minStock,
        maxStock: part.maxStock,
      },
    });

    await prisma.inventoryStock.upsert({
      where: { warehouseId_sparePartId: { warehouseId: 1, sparePartId: saved.id } },
      update: { quantity: part.stock },
      create: { warehouseId: 1, sparePartId: saved.id, quantity: part.stock },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    process.stderr.write(String(e) + "\n");
    await prisma.$disconnect();
    process.exit(1);
  });
