import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { mockSchedules, mockVehicles } from "@/lib/mock-data";
import { Calendar, Clock } from "lucide-react";
import { motion } from "framer-motion";

export default function SchedulePage() {
  return (
    <div>
      <PageHeader title="JADWAL PERAWATAN" description="Perencanaan perawatan preventif dan pengingat" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl border border-border bg-card">
          <div className="p-4 border-b border-border">
            <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Jadwal Mendatang</h3>
          </div>
          <div className="divide-y divide-border">
            {mockSchedules.map((s) => {
              const vehicle = mockVehicles.find((v) => v.id === s.vehicle_id);
              return (
                <div key={s.id} className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-sm text-primary">{vehicle?.vehicle_number}</span>
                    <StatusBadge status={s.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">{vehicle?.brand} {vehicle?.model}</p>
                  <div className="flex items-center gap-4 mt-2">
                    <span className="flex items-center gap-1 text-xs text-muted-foreground"><Calendar className="w-3 h-3" /> {s.schedule_date}</span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="w-3 h-3" /> Pengingat: {s.reminder_days} hari sebelum</span>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.05 }} className="rounded-xl border border-border bg-card p-4">
          <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-4">Tampilan Kalender</h3>
          <div className="flex items-center justify-center h-[300px] text-muted-foreground text-sm">
            <div className="text-center">
              <Calendar className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
              <p className="text-xs font-mono">Aktifkan Lovable Cloud untuk fitur kalender lengkap</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
