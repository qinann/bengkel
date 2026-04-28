import { PageHeader } from "@/components/PageHeader";
import { mockBranches } from "@/lib/mock-data";
import { Building2, MapPin } from "lucide-react";
import { motion } from "framer-motion";

export default function BranchesPage() {
  return (
    <div>
      <PageHeader title="CABANG" description="Cabang operasi armada dan lokasi" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {mockBranches.map((b, i) => (
          <motion.div key={b.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="rounded-xl border border-border bg-card p-4 hover:border-primary/30 transition-colors cursor-pointer">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-primary/10 text-primary"><Building2 className="w-4 h-4" /></div>
              <div>
                <h3 className="text-sm font-medium text-foreground">{b.name}</h3>
                <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground"><MapPin className="w-3 h-3" /> {b.city}</div>
                <p className="text-xs text-muted-foreground mt-0.5">{b.address}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
