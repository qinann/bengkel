import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Search } from "lucide-react";
import { mockMaintenanceRecords, mockVehicles, mockBranches } from "@/lib/mock-data";
import { MAINTENANCE_TYPES } from "@/lib/constants";
import { motion } from "framer-motion";

const typeLabels: Record<string, string> = {
  perbaikan: "Perbaikan",
  servis: "Servis",
  penggantian: "Penggantian",
};

export default function MaintenancePage() {
  const [search, setSearch] = useState("");
  const filtered = mockMaintenanceRecords.filter((r) => {
    const vehicle = mockVehicles.find((v) => v.id === r.vehicle_id);
    return vehicle?.vehicle_number.toLowerCase().includes(search.toLowerCase()) || r.description.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div>
      <PageHeader title="PERAWATAN" description="Catatan perbaikan, servis, dan penggantian komponen">
        <Sheet>
          <SheetTrigger asChild>
            <Button size="sm" className="gap-1.5"><Plus className="w-3.5 h-3.5" />Buat Catatan</Button>
          </SheetTrigger>
          <SheetContent className="bg-card border-border w-[400px] sm:w-[540px]">
            <SheetHeader><SheetTitle className="text-foreground font-mono">BUAT CATATAN PERAWATAN</SheetTitle></SheetHeader>
            <div className="mt-6 space-y-4">
              <div><Label className="text-xs text-muted-foreground">Kendaraan</Label>
                <Select><SelectTrigger className="mt-1 bg-input border-border"><SelectValue placeholder="Pilih kendaraan" /></SelectTrigger>
                  <SelectContent>{mockVehicles.map((v) => (<SelectItem key={v.id} value={v.id}>{v.vehicle_number} — {v.brand} {v.model}</SelectItem>))}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs text-muted-foreground">Jenis</Label>
                  <Select><SelectTrigger className="mt-1 bg-input border-border"><SelectValue placeholder="Pilih jenis" /></SelectTrigger>
                    <SelectContent>{MAINTENANCE_TYPES.map((t) => (<SelectItem key={t} value={t}>{typeLabels[t] || t}</SelectItem>))}</SelectContent>
                  </Select>
                </div>
                <div><Label className="text-xs text-muted-foreground">Mekanik</Label><Input placeholder="Nama mekanik" className="mt-1 bg-input border-border" /></div>
              </div>
              <div><Label className="text-xs text-muted-foreground">Deskripsi</Label><Textarea placeholder="Jelaskan pekerjaan perawatan..." className="mt-1 bg-input border-border min-h-[80px]" /></div>
              <div><Label className="text-xs text-muted-foreground">Biaya (Rp)</Label><Input type="number" placeholder="0" className="mt-1 bg-input border-border font-mono" /></div>
              <Button className="w-full mt-4">Simpan Catatan Perawatan</Button>
            </div>
          </SheetContent>
        </Sheet>
      </PageHeader>

      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Cari catatan..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 h-9 bg-input border-border text-sm" />
        </div>
      </div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Kendaraan</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Jenis</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Tanggal</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Mekanik</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Deskripsi</th>
                <th className="text-right px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Biaya</th>
                <th className="text-center px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((r) => {
                const vehicle = mockVehicles.find((v) => v.id === r.vehicle_id);
                return (
                  <tr key={r.id} className="h-12 hover:bg-muted/20 transition-colors cursor-pointer">
                    <td className="px-4 font-mono text-primary text-xs">{vehicle?.vehicle_number}</td>
                    <td className="px-4 text-xs text-muted-foreground">{typeLabels[r.type] || r.type}</td>
                    <td className="px-4 font-mono text-xs text-muted-foreground">{r.date}</td>
                    <td className="px-4 text-xs text-foreground">{r.mechanic}</td>
                    <td className="px-4 text-xs text-muted-foreground max-w-[200px] truncate">{r.description}</td>
                    <td className="px-4 text-right font-mono text-xs text-foreground">Rp {r.cost.toLocaleString("id-ID")}</td>
                    <td className="px-4 text-center"><StatusBadge status={r.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t border-border">
          <span className="text-xs text-muted-foreground font-mono">{filtered.length} DATA</span>
        </div>
      </motion.div>
    </div>
  );
}
