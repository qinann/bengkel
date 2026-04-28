import { PageHeader } from "@/components/PageHeader";
import { mockWarehouses, mockBranches } from "@/lib/mock-data";
import { Warehouse } from "lucide-react";
import { motion } from "framer-motion";

export default function WarehousesPage() {
  return (
    <div>
      <PageHeader title="GUDANG" description="Lokasi penyimpanan inventaris multi-gudang" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {mockWarehouses.map((w, i) => {
          const branch = mockBranches.find((b) => b.id === w.branch_id);
          return (
            <motion.div key={w.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="rounded-xl border border-border bg-card p-4 hover:border-primary/30 transition-colors cursor-pointer">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-primary/10 text-primary"><Warehouse className="w-4 h-4" /></div>
                <div>
                  <h3 className="text-sm font-medium text-foreground">{w.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{branch?.name} — {w.location}</p>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
