import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Package, Wrench, ShieldCheck, Warehouse } from "lucide-react";
import { motion } from "framer-motion";

const highlights = [
  {
    title: "Stok Real-Time",
    description: "Pantau ketersediaan suku cadang lintas cabang secara instan.",
    icon: Package,
  },
  {
    title: "Perawatan Terjadwal",
    description: "Atur jadwal perawatan kendaraan agar operasional tetap optimal.",
    icon: Wrench,
  },
  {
    title: "Kontrol Akses",
    description: "Hak akses admin terkelola dengan pelacakan aktivitas.",
    icon: ShieldCheck,
  },
  {
    title: "Gudang Terintegrasi",
    description: "Sinkronisasi gudang, supplier, dan distribusi part.",
    icon: Warehouse,
  },
];

const metrics = [
  { label: "Part Aktif", value: "2.450+" },
  { label: "Cabang Terkoneksi", value: "16" },
  { label: "Perawatan/Bulan", value: "320" },
  { label: "Penghematan Biaya", value: "18%" },
];

export default function LandingSpareParts() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold leading-none">ADONAI</p>
              <p className="text-xs text-muted-foreground">Suku Cadang & Fleet</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" asChild>
              <Link to="/login">Masuk Admin</Link>
            </Button>
            <Button asChild>
              <Link to="/admin/dashboard">Dashboard</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-16 lg:flex-row lg:items-center">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex-1 space-y-6">
            <Badge variant="secondary" className="w-fit">
              Sistem Manajemen Suku Cadang
            </Badge>
            <h1 className="text-4xl font-semibold leading-tight md:text-5xl">
              Kontrol penuh inventaris, perawatan, dan distribusi suku cadang.
            </h1>
            <p className="text-base text-muted-foreground md:text-lg">
              Pantau stok, jadwal perawatan, dan performa gudang dalam satu platform yang cepat, aman, dan mudah digunakan
              oleh tim operasional.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="lg" asChild>
                <Link to="/login">Login Admin</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/admin/spare-parts">Lihat Demo</Link>
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-4 md:grid-cols-4">
              {metrics.map((metric) => (
                <div key={metric.label} className="rounded-xl border border-border bg-card px-4 py-3">
                  <p className="text-lg font-semibold">{metric.value}</p>
                  <p className="text-xs text-muted-foreground">{metric.label}</p>
                </div>
              ))}
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex-1"
          >
            <div className="rounded-3xl border border-border bg-card p-6 shadow-xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground">Ringkasan Operasional</p>
                  <p className="text-lg font-semibold">Monitoring Suku Cadang</p>
                </div>
                <Badge variant="outline">Live</Badge>
              </div>
              <div className="mt-6 space-y-4">
                {highlights.map((item) => (
                  <div key={item.title} className="flex items-start gap-3 rounded-2xl border border-border/60 bg-background p-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <item.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </section>

        <section className="border-t border-border bg-muted/30">
          <div className="mx-auto w-full max-w-6xl px-6 py-12">
            <div className="grid gap-6 md:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card p-5">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Monitoring</p>
                <p className="mt-2 text-lg font-semibold">Notifikasi stok rendah otomatis</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Kurangi risiko kehabisan part dengan threshold yang bisa diatur per kategori.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-5">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Distribusi</p>
                <p className="mt-2 text-lg font-semibold">Rantai pasok terkoordinasi</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Kelola pengiriman antar gudang dan cabang dengan status yang jelas.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-5">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Analitik</p>
                <p className="mt-2 text-lg font-semibold">Laporan biaya dan penggunaan</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Pantau tren biaya perawatan dan performa armada secara berkala.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
