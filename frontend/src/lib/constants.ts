export const SPARE_PART_CATEGORIES = [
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
  "Suku Cadang Lainnya",
] as const;

export const VEHICLE_STATUSES = ["aktif", "maintenance", "nonaktif"] as const;
export const MAINTENANCE_TYPES = ["perbaikan", "servis", "penggantian"] as const;
export const MAINTENANCE_STATUSES = ["menunggu", "dalam_proses", "selesai"] as const;
export const PART_STATUSES = ["tersedia", "stok_rendah", "habis"] as const;
export const USER_ROLES = ["admin", "kepala_cabang", "mekanik", "viewer"] as const;

export type VehicleStatus = typeof VEHICLE_STATUSES[number];
export type MaintenanceType = typeof MAINTENANCE_TYPES[number];
export type MaintenanceStatus = typeof MAINTENANCE_STATUSES[number];
export type PartStatus = typeof PART_STATUSES[number];
export type UserRole = typeof USER_ROLES[number];
