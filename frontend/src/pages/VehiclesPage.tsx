import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search } from "lucide-react";
import { mockVehicles, mockBranches } from "@/lib/mock-data";
import { motion } from "framer-motion";

export default function VehiclesPage() {
  const [search, setSearch] = useState("");
  const filtered = mockVehicles.filter((v) =>
    v.vehicle_number.toLowerCase().includes(search.toLowerCase()) ||
    v.model.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader title="KENDARAAN" description="Manajemen armada kendaraan dan status operasional">
        <Sheet>
          <SheetTrigger asChild>
            <Button size="sm" className="gap-1.5"><Plus className="w-3.5 h-3.5" />Tambah</Button>
          </SheetTrigger>
          <SheetContent className="bg-card border-border w-[400px] sm:w-[540px]">
            <SheetHeader><SheetTitle className="text-foreground font-mono">TAMBAH KENDARAAN</SheetTitle></SheetHeader>
            <div className="mt-6 space-y-4">
              <div><Label className="text-xs text-muted-foreground">Nomor Kendaraan</Label><Input placeholder="cth. B-9928-XF" className="mt-1 bg-input border-border font-mono" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs text-muted-foreground">Merek</Label><Input placeholder="cth. Toyota" className="mt-1 bg-input border-border" /></div>
                <div><Label className="text-xs text-muted-foreground">Model</Label><Input placeholder="cth. Hilux" className="mt-1 bg-input border-border" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs text-muted-foreground">Tipe</Label><Input placeholder="Truk / Van / Pickup" className="mt-1 bg-input border-border" /></div>
                <div><Label className="text-xs text-muted-foreground">Tahun</Label><Input type="number" placeholder="2024" className="mt-1 bg-input border-border font-mono" /></div>
              </div>
              <div><Label className="text-xs text-muted-foreground">Cabang</Label>
                <Select><SelectTrigger className="mt-1 bg-input border-border"><SelectValue placeholder="Pilih cabang" /></SelectTrigger>
                  <SelectContent>{mockBranches.map((b) => (<SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>))}</SelectContent>
                </Select>
              </div>
              <Button className="w-full mt-4">Daftarkan Kendaraan</Button>
            </div>
          </SheetContent>
        </Sheet>
      </PageHeader>

      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Cari kendaraan..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 h-9 bg-input border-border text-sm" />
        </div>
      </div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">No. Kendaraan</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Tipe</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Merek / Model</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Tahun</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Cabang</th>
                <th className="text-center px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((v) => {
                const branch = mockBranches.find((b) => b.id === v.branch_id);
                return (
                  <tr key={v.id} className="h-12 hover:bg-muted/20 transition-colors cursor-pointer">
                    <td className="px-4 font-mono text-primary text-xs">{v.vehicle_number}</td>
                    <td className="px-4 text-muted-foreground text-xs">{v.vehicle_type}</td>
                    <td className="px-4 text-foreground">{v.brand} {v.model}</td>
                    <td className="px-4 font-mono text-xs text-muted-foreground">{v.year}</td>
                    <td className="px-4 text-xs text-muted-foreground">{branch?.name}</td>
                    <td className="px-4 text-center"><StatusBadge status={v.status} /></td>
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
