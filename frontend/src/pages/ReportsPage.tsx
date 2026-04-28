import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { FileBarChart, Download } from "lucide-react";
import { motion } from "framer-motion";

const reports = [
  { id: "r1", name: "Laporan Inventaris", description: "Level stok saat ini di seluruh cabang dan gudang" },
  { id: "r2", name: "Penggunaan Suku Cadang", description: "Suku cadang yang digunakan dalam perawatan per periode" },
  { id: "r3", name: "Riwayat Perawatan", description: "Catatan perawatan lengkap per kendaraan atau cabang" },
  { id: "r4", name: "Biaya Perawatan", description: "Analisis biaya dan rincian per jenis dan cabang" },
  { id: "r5", name: "Kinerja Cabang", description: "Metrik perbandingan antar cabang" },
];

export default function ReportsPage() {
  return (
    <div>
      <PageHeader title="LAPORAN" description="Buat dan ekspor laporan operasional" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reports.map((r, i) => (
          <motion.div key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-primary/10 text-primary"><FileBarChart className="w-4 h-4" /></div>
                <div>
                  <h3 className="text-sm font-medium text-foreground">{r.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{r.description}</p>
                </div>
              </div>
              <div className="flex gap-1.5">
                <Button variant="ghost" size="sm" className="h-7 text-xs font-mono text-muted-foreground"><Download className="w-3 h-3 mr-1" /> EXCEL</Button>
                <Button variant="ghost" size="sm" className="h-7 text-xs font-mono text-muted-foreground"><Download className="w-3 h-3 mr-1" /> PDF</Button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
