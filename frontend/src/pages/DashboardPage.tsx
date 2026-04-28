import { Package, AlertTriangle, XCircle, Truck, Calendar, Wrench, TrendingUp } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { StockBadge } from "@/components/StockBadge";
import { mockDashboardStats, mockSpareParts, mockMaintenanceRecords, mockVehicles, mockSchedules } from "@/lib/mock-data";
import { apiFetch } from "@/lib/api";
import { motion } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { useEffect, useMemo, useState } from "react";

const costData = [
  { month: "Jan", cost: 4200000 },
  { month: "Feb", cost: 3800000 },
  { month: "Mar", cost: 2720000 },
];

const categoryData = [
  { name: "Filter Oli", value: 45 },
  { name: "Kampas Rem", value: 28 },
  { name: "Oli Mesin", value: 120 },
  { name: "Aki / Battery", value: 12 },
  { name: "Ban", value: 24 },
];

const COLORS = [
  "hsl(199, 89%, 48%)",
  "hsl(142, 71%, 45%)",
  "hsl(38, 92%, 50%)",
  "hsl(0, 84%, 60%)",
  "hsl(262, 83%, 58%)",
];

const stats = mockDashboardStats;

type Me = {
  role: string;
  fullName: string;
  branch: { id: number; name: string } | null;
};

const roleLabels: Record<string, string> = {
  SUPER_ADMIN_ISS: "Super Admin",
  ADMIN_OPERASIONAL_ISS: "Admin Operasional",
  FINANCE_ISS: "Finance",
  MANAGEMENT_ISS: "Management",
  ADMIN_CUSTOMER_PUSAT: "Admin Customer",
  ADMIN_CABANG: "Admin Cabang",
  TEKNISI: "Teknisi",
  SUPPLIER: "Supplier",
  BANK: "Bank",
  AUDITOR_VIEWER: "Auditor",
};

export default function DashboardPage() {
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch<Me>("/auth/me")
      .then((data) => {
        if (cancelled) return;
        setMe(data);
      })
      .catch(() => {
        if (cancelled) return;
        setMe(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const headerDescription = useMemo(() => {
    const roleLabel = me?.role ? roleLabels[me.role] ?? me.role : "";
    const branchLabel = me?.branch?.name ? ` — ${me.branch.name}` : "";
    return roleLabel ? `${roleLabel}${branchLabel}` : "ADONAI ALFA OMEGA — Sistem Manajemen Suku Cadang & Perawatan Armada";
  }, [me?.role, me?.branch?.name]);

  const financeCards = useMemo(
    () => ({
      invoiceOutstanding: 12,
      invoiceDueThisWeek: 4,
      financingInReview: 3,
      cashOutThisMonth: 18750000,
    }),
    [],
  );

  const supplierCards = useMemo(
    () => ({
      poWaiting: 6,
      deliveriesToday: 2,
      invoiceDraft: 3,
      rating: 4.6,
    }),
    [],
  );

  const auditRows = useMemo(
    () => [
      { id: "a1", time: "2026-04-27 09:12", actor: "admin@gmail.com", action: "LOGIN", target: "auth" },
      { id: "a2", time: "2026-04-27 09:20", actor: "operasional@gmail.com", action: "CREATE_SPARE_PART", target: "FO-001" },
      { id: "a3", time: "2026-04-27 09:33", actor: "finance@gmail.com", action: "EXPORT_REPORT", target: "Biaya Perawatan" },
      { id: "a4", time: "2026-04-27 09:50", actor: "teknisi@gmail.com", action: "UPDATE_WORK_ORDER", target: "WO-00021" },
    ],
    [],
  );

  const techTasks = useMemo(
    () =>
      mockMaintenanceRecords.map((record) => {
        const vehicle = mockVehicles.find((v) => v.id === record.vehicle_id);
        return {
          id: record.id,
          vehicleNumber: vehicle?.vehicle_number ?? "-",
          title: record.description,
          date: record.date,
          status: record.status,
        };
      }),
    [],
  );

  const role = me?.role ?? "ADMIN_CABANG";

  return (
    <div>
      <PageHeader title="DASHBOARD" description={headerDescription} />

      {role === "FINANCE_ISS" || role === "BANK" ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard label="Invoice Outstanding" value={financeCards.invoiceOutstanding} icon={<Truck className="w-4 h-4" />} />
            <StatCard label="Jatuh Tempo Minggu Ini" value={financeCards.invoiceDueThisWeek} icon={<Calendar className="w-4 h-4" />} variant="warning" />
            <StatCard label="Pembiayaan Diproses" value={financeCards.financingInReview} icon={<TrendingUp className="w-4 h-4" />} />
            <StatCard label="Cash Out Bulan Ini" value={`Rp ${financeCards.cashOutThisMonth.toLocaleString("id-ID")}`} icon={<TrendingUp className="w-4 h-4" />} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card">
              <div className="p-4 border-b border-border">
                <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Daftar Tagihan Prioritas</h3>
              </div>
              <div className="divide-y divide-border">
                {[
                  { id: "inv1", no: "INV-00031", customer: "PT Adonai Alfa Omega", due: "2026-04-29", amount: 6250000, status: "OPEN" },
                  { id: "inv2", no: "INV-00032", customer: "PT Adonai Alfa Omega", due: "2026-04-30", amount: 4100000, status: "OPEN" },
                  { id: "inv3", no: "INV-00033", customer: "PT Adonai Alfa Omega", due: "2026-05-02", amount: 8400000, status: "PARTIAL" },
                ].map((row) => (
                  <div key={row.id} className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-mono text-foreground">{row.no}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{row.customer}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Due: {row.due}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-mono text-foreground">Rp {row.amount.toLocaleString("id-ID")}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{row.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="rounded-xl border border-border bg-card p-4">
              <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-4">Trend Cash Out</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={[
                    { month: "Jan", cost: 12250000 },
                    { month: "Feb", cost: 9800000 },
                    { month: "Mar", cost: 15400000 },
                    { month: "Apr", cost: financeCards.cashOutThisMonth },
                  ]}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(215, 25%, 18%)" />
                  <XAxis dataKey="month" tick={{ fill: "hsl(215, 15%, 55%)", fontSize: 12 }} />
                  <YAxis tick={{ fill: "hsl(215, 15%, 55%)", fontSize: 12 }} tickFormatter={(v) => `${Math.round(v / 1000000)}jt`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "hsl(224, 71%, 7%)", border: "1px solid hsl(215, 25%, 18%)", borderRadius: 8, fontSize: 12 }}
                    labelStyle={{ color: "hsl(210, 20%, 90%)" }}
                    formatter={(value: number) => [`Rp ${value.toLocaleString("id-ID")}`, "Cash Out"]}
                  />
                  <Bar dataKey="cost" fill="hsl(262, 83%, 58%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </motion.div>
          </div>
        </>
      ) : role === "SUPPLIER" ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard label="PO Menunggu Konfirmasi" value={supplierCards.poWaiting} icon={<Package className="w-4 h-4" />} />
            <StatCard label="Pengiriman Hari Ini" value={supplierCards.deliveriesToday} icon={<Truck className="w-4 h-4" />} />
            <StatCard label="Invoice Draft" value={supplierCards.invoiceDraft} icon={<TrendingUp className="w-4 h-4" />} />
            <StatCard label="Rating" value={supplierCards.rating} icon={<TrendingUp className="w-4 h-4" />} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card">
              <div className="p-4 border-b border-border">
                <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">PO Terbaru</h3>
              </div>
              <div className="divide-y divide-border">
                {[
                  { id: "po1", no: "PO-00012", date: "2026-04-26", items: 8, status: "DRAFT" },
                  { id: "po2", no: "PO-00013", date: "2026-04-27", items: 5, status: "SENT" },
                  { id: "po3", no: "PO-00014", date: "2026-04-27", items: 11, status: "SENT" },
                ].map((row) => (
                  <div key={row.id} className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-mono text-foreground">{row.no}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{row.date} • {row.items} item</p>
                    </div>
                    <p className="text-xs font-mono text-muted-foreground">{row.status}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="rounded-xl border border-border bg-card">
              <div className="p-4 border-b border-border">
                <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Peringatan Stok (Referensi)</h3>
              </div>
              <div className="divide-y divide-border">
                {mockSpareParts
                  .filter((p) => p.status !== "tersedia")
                  .map((part) => (
                    <div key={part.id} className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-mono text-foreground">{part.part_code}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{part.name}</p>
                      </div>
                      <StockBadge quantity={part.stock_quantity} minimum={part.minimum_stock} />
                    </div>
                  ))}
              </div>
            </motion.div>
          </div>
        </>
      ) : role === "TEKNISI" ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard label="Tugas Aktif" value={techTasks.filter((t) => t.status !== "selesai").length} icon={<Wrench className="w-4 h-4" />} />
            <StatCard label="Jadwal Mendatang" value={mockSchedules.length} icon={<Calendar className="w-4 h-4" />} />
            <StatCard label="Kendaraan" value={mockVehicles.length} icon={<Truck className="w-4 h-4" />} />
            <StatCard label="Suku Cadang Dipakai" value={mockMaintenanceRecords.reduce((acc, r) => acc + r.parts_used.length, 0)} icon={<Package className="w-4 h-4" />} />
          </div>

          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card">
            <div className="p-4 border-b border-border">
              <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Tugas Teknisi</h3>
            </div>
            <div className="divide-y divide-border">
              {techTasks.map((task) => (
                <div key={task.id} className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-mono text-foreground">{task.vehicleNumber}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{task.title}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-muted-foreground">{task.date}</span>
                    <StatusBadge status={task.status} />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </>
      ) : role === "AUDITOR_VIEWER" ? (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card">
          <div className="p-4 border-b border-border">
            <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Aktivitas Sistem (Dummy)</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/20 text-muted-foreground">
                <tr className="h-10">
                  <th className="px-4 text-left font-mono text-xs">WAKTU</th>
                  <th className="px-4 text-left font-mono text-xs">AKTOR</th>
                  <th className="px-4 text-left font-mono text-xs">AKSI</th>
                  <th className="px-4 text-left font-mono text-xs">TARGET</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {auditRows.map((row) => (
                  <tr key={row.id} className="h-12 hover:bg-muted/20 transition-colors">
                    <td className="px-4 font-mono text-xs text-muted-foreground">{row.time}</td>
                    <td className="px-4 text-foreground">{row.actor}</td>
                    <td className="px-4 font-mono text-xs text-foreground">{row.action}</td>
                    <td className="px-4 font-mono text-xs text-muted-foreground">{row.target}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      ) : (
        <>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Suku Cadang" value={stats.totalParts} icon={<Package className="w-4 h-4" />} />
        <StatCard label="Stok Rendah" value={stats.lowStockItems} icon={<AlertTriangle className="w-4 h-4" />} variant="warning" />
        <StatCard label="Stok Habis" value={stats.outOfStockItems} icon={<XCircle className="w-4 h-4" />} variant="danger" />
        <StatCard label="Kendaraan Maintenance" value={stats.vehiclesInMaintenance} icon={<Wrench className="w-4 h-4" />} variant="warning" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <StatCard label="Jadwal Perawatan" value={stats.upcomingMaintenance} icon={<Calendar className="w-4 h-4" />} />
        <StatCard label="Perawatan Bulan Ini" value={stats.maintenanceThisMonth} icon={<TrendingUp className="w-4 h-4" />} />
        <StatCard label="Total Biaya (IDR)" value={`Rp ${(stats.totalMaintenanceCost / 1000000).toFixed(1)}jt`} icon={<TrendingUp className="w-4 h-4" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card p-4">
          <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-4">Tren Biaya Perawatan</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={costData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(215, 25%, 18%)" />
              <XAxis dataKey="month" tick={{ fill: "hsl(215, 15%, 55%)", fontSize: 12 }} />
              <YAxis tick={{ fill: "hsl(215, 15%, 55%)", fontSize: 12 }} tickFormatter={(v) => `${v / 1000000}jt`} />
              <Tooltip contentStyle={{ backgroundColor: "hsl(224, 71%, 7%)", border: "1px solid hsl(215, 25%, 18%)", borderRadius: 8, fontSize: 12 }} labelStyle={{ color: "hsl(210, 20%, 90%)" }} formatter={(value: number) => [`Rp ${value.toLocaleString("id-ID")}`, "Biaya"]} />
              <Bar dataKey="cost" fill="hsl(199, 89%, 48%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="rounded-xl border border-border bg-card p-4">
          <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-4">Stok per Kategori</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={categoryData} cx="50%" cy="50%" outerRadius={80} dataKey="value" stroke="none">
                {categoryData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: "hsl(224, 71%, 7%)", border: "1px solid hsl(215, 25%, 18%)", borderRadius: 8, fontSize: 12 }} formatter={(value: number, name: string) => [value, name]} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap gap-3 mt-2">
            {categoryData.map((cat, i) => (
              <div key={cat.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                {cat.name}
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="rounded-xl border border-border bg-card">
          <div className="p-4 border-b border-border">
            <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Catatan Perawatan Terakhir</h3>
          </div>
          <div className="divide-y divide-border">
            {mockMaintenanceRecords.map((record) => {
              const vehicle = mockVehicles.find((v) => v.id === record.vehicle_id);
              return (
                <div key={record.id} className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-mono text-foreground">{vehicle?.vehicle_number}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{record.description}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-muted-foreground">{record.date}</span>
                    <StatusBadge status={record.status} />
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="rounded-xl border border-border bg-card">
          <div className="p-4 border-b border-border">
            <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Peringatan Stok</h3>
          </div>
          <div className="divide-y divide-border">
            {mockSpareParts
              .filter((p) => p.status !== "tersedia")
              .map((part) => (
                <div key={part.id} className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-mono text-foreground">{part.part_code}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{part.name}</p>
                  </div>
                  <StockBadge quantity={part.stock_quantity} minimum={part.minimum_stock} />
                </div>
              ))}
          </div>
        </motion.div>
      </div>
        </>
      )}
    </div>
  );
}
