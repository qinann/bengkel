export const mockBranches = [
  { id: "b1", name: "Jakarta Pusat", city: "Jakarta", address: "Jl. Sudirman No. 45" },
  { id: "b2", name: "Surabaya Timur", city: "Surabaya", address: "Jl. Raya Darmo No. 12" },
  { id: "b3", name: "Bandung Utara", city: "Bandung", address: "Jl. Setiabudi No. 88" },
];

export const mockWarehouses = [
  { id: "w1", branch_id: "b1", name: "Gudang Utama JKT", location: "Lantai 1" },
  { id: "w2", branch_id: "b1", name: "Gudang Cadangan JKT", location: "Lantai 2" },
  { id: "w3", branch_id: "b2", name: "Gudang Utama SBY", location: "Area A" },
  { id: "w4", branch_id: "b3", name: "Gudang Utama BDG", location: "Blok C" },
];

export const mockSpareParts = [
  { id: "sp1", part_code: "FO-001", name: "Filter Oli Toyota Avanza", category: "Filter Oli", brand: "Denso", vehicle_type: "Toyota Avanza", stock_quantity: 45, minimum_stock: 10, warehouse_id: "w1", price: 85000, supplier: "PT Denso Indonesia", status: "tersedia" as const },
  { id: "sp2", part_code: "KR-012", name: "Kampas Rem Depan Set", category: "Kampas Rem", brand: "Brembo", vehicle_type: "Universal", stock_quantity: 3, minimum_stock: 5, warehouse_id: "w1", price: 450000, supplier: "Brembo Asia", status: "stok_rendah" as const },
  { id: "sp3", part_code: "AK-005", name: "Aki 12V 60Ah", category: "Aki / Battery", brand: "GS Astra", vehicle_type: "Universal", stock_quantity: 0, minimum_stock: 3, warehouse_id: "w3", price: 1200000, supplier: "GS Battery", status: "habis" as const },
  { id: "sp4", part_code: "BN-008", name: "Ban 205/65R16", category: "Ban Kendaraan Niaga", brand: "Bridgestone", vehicle_type: "SUV", stock_quantity: 24, minimum_stock: 8, warehouse_id: "w1", price: 950000, supplier: "Bridgestone Indonesia", status: "tersedia" as const },
  { id: "sp5", part_code: "OM-003", name: "Oli Mesin 10W-40 4L", category: "Oli Mesin", brand: "Shell", vehicle_type: "Universal", stock_quantity: 120, minimum_stock: 20, warehouse_id: "w2", price: 320000, supplier: "Shell Indonesia", status: "tersedia" as const },
  { id: "sp6", part_code: "CK-002", name: "Clutch Kit Isuzu Elf", category: "Clutch Kit", brand: "Exedy", vehicle_type: "Isuzu Elf", stock_quantity: 2, minimum_stock: 3, warehouse_id: "w3", price: 2800000, supplier: "Exedy Japan", status: "stok_rendah" as const },
  { id: "sp7", part_code: "SA-007", name: "Shock Absorber Belakang", category: "Shock Absorber", brand: "Kayaba", vehicle_type: "Toyota Hilux", stock_quantity: 8, minimum_stock: 4, warehouse_id: "w4", price: 650000, supplier: "KYB Indonesia", status: "tersedia" as const },
  { id: "sp8", part_code: "FU-004", name: "Filter Udara Mitsubishi L300", category: "Filter Udara", brand: "Sakura", vehicle_type: "Mitsubishi L300", stock_quantity: 0, minimum_stock: 5, warehouse_id: "w1", price: 125000, supplier: "ADR Group", status: "habis" as const },
  { id: "sp9", part_code: "FS-009", name: "Filter Solar Hino Dutro", category: "Filter Solar", brand: "Sakura", vehicle_type: "Hino Dutro", stock_quantity: 15, minimum_stock: 5, warehouse_id: "w2", price: 95000, supplier: "ADR Group", status: "tersedia" as const },
  { id: "sp10", part_code: "KM-010", name: "Gasket Head Cylinder", category: "Komponen Mesin", brand: "NOK", vehicle_type: "Mitsubishi Colt Diesel", stock_quantity: 4, minimum_stock: 3, warehouse_id: "w1", price: 380000, supplier: "NOK Indonesia", status: "tersedia" as const },
  { id: "sp11", part_code: "SK-011", name: "Sistem Kelistrikan Alternator", category: "Sistem Kelistrikan", brand: "Denso", vehicle_type: "Universal", stock_quantity: 1, minimum_stock: 2, warehouse_id: "w3", price: 1750000, supplier: "PT Denso Indonesia", status: "stok_rendah" as const },
  { id: "sp12", part_code: "PL-013", name: "Pelumas Gemuk Serbaguna 1kg", category: "Pelumas", brand: "Total", vehicle_type: "Universal", stock_quantity: 30, minimum_stock: 10, warehouse_id: "w2", price: 75000, supplier: "Total Energies", status: "tersedia" as const },
  { id: "sp13", part_code: "SR-014", name: "Sistem Rem Master Cylinder", category: "Sistem Rem", brand: "Aisin", vehicle_type: "Toyota Dyna", stock_quantity: 0, minimum_stock: 2, warehouse_id: "w1", price: 890000, supplier: "Aisin Indonesia", status: "habis" as const },
  { id: "sp14", part_code: "SS-015", name: "Per Daun Suspensi Belakang", category: "Suspensi", brand: "Alco", vehicle_type: "Mitsubishi L300", stock_quantity: 6, minimum_stock: 4, warehouse_id: "w4", price: 520000, supplier: "Alco Spring", status: "tersedia" as const },
  { id: "sp15", part_code: "KT-016", name: "Komponen Transmisi Gear Set", category: "Komponen Transmisi", brand: "Aisin", vehicle_type: "Isuzu Elf", stock_quantity: 1, minimum_stock: 2, warehouse_id: "w3", price: 3200000, supplier: "Aisin Japan", status: "stok_rendah" as const },
];

export const mockVehicles = [
  { id: "v1", vehicle_number: "B-9928-XF", vehicle_type: "Truk", brand: "Mitsubishi", model: "Colt Diesel", year: 2020, branch_id: "b1", status: "aktif" as const },
  { id: "v2", vehicle_number: "L-4412-AB", vehicle_type: "Van", brand: "Isuzu", model: "Elf NMR", year: 2021, branch_id: "b2", status: "maintenance" as const },
  { id: "v3", vehicle_number: "D-7721-CD", vehicle_type: "Pickup", brand: "Toyota", model: "Hilux", year: 2019, branch_id: "b3", status: "aktif" as const },
  { id: "v4", vehicle_number: "B-1155-EF", vehicle_type: "Truk", brand: "Hino", model: "Dutro", year: 2022, branch_id: "b1", status: "nonaktif" as const },
  { id: "v5", vehicle_number: "L-8899-GH", vehicle_type: "Van", brand: "Mitsubishi", model: "L300", year: 2018, branch_id: "b2", status: "aktif" as const },
];

export const mockMaintenanceRecords = [
  { id: "m1", vehicle_id: "v2", branch_id: "b2", type: "perbaikan" as const, date: "2026-03-10", mechanic: "Ahmad Rizki", description: "Ganti kampas rem depan dan servis sistem rem", parts_used: ["sp2"], cost: 750000, status: "dalam_proses" as const },
  { id: "m2", vehicle_id: "v1", branch_id: "b1", type: "servis" as const, date: "2026-03-08", mechanic: "Budi Santoso", description: "Servis rutin 10.000 km — ganti oli dan filter", parts_used: ["sp1", "sp5"], cost: 520000, status: "selesai" as const },
  { id: "m3", vehicle_id: "v3", branch_id: "b3", type: "penggantian" as const, date: "2026-03-12", mechanic: "Deni Kurniawan", description: "Penggantian shock absorber belakang kiri-kanan", parts_used: ["sp7"], cost: 1450000, status: "menunggu" as const },
];

export const mockSchedules = [
  { id: "s1", vehicle_id: "v1", type: "servis" as const, schedule_date: "2026-04-01", reminder_days: 7, status: "terjadwal" },
  { id: "s2", vehicle_id: "v3", type: "servis" as const, schedule_date: "2026-03-20", reminder_days: 3, status: "terjadwal" },
  { id: "s3", vehicle_id: "v5", type: "perbaikan" as const, schedule_date: "2026-03-15", reminder_days: 1, status: "terlambat" },
];

export const mockDashboardStats = {
  totalParts: 15,
  lowStockItems: 4,
  outOfStockItems: 3,
  vehiclesInMaintenance: 1,
  upcomingMaintenance: 3,
  maintenanceThisMonth: 3,
  totalMaintenanceCost: 2720000,
};
