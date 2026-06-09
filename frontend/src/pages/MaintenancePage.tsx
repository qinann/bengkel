import { useState, useEffect } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, Search, X } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { motion } from "framer-motion";

const JOB_TYPES = [
  { value: "CORRECTIVE_MAINTENANCE", label: "Perbaikan" },
  { value: "REPLACEMENT_PART", label: "Penggantian" },
];

const PRIORITIES = [
  { value: "NORMAL", label: "Normal" },
  { value: "URGENT", label: "Urgent" },
  { value: "CRITICAL", label: "Critical" },
];

const WO_STATUSES = [
  { value: "DRAFT", label: "Draft" },
  { value: "OPEN", label: "Open" },
  { value: "ASSIGNED", label: "Assigned" },
  { value: "IN_PROGRESS", label: "Dalam Proses" },
  { value: "WAITING_SPARE_PART", label: "Menunggu Part" },
  { value: "COMPLETED", label: "Selesai" },
  { value: "APPROVED", label: "Disetujui" },
  { value: "CANCELLED", label: "Dibatalkan" },
];

type SparePartItem = {
  sparePartId: string;
  quantity: string;
  scheduleIntervalDays: string;
  scheduleIntervalKm: string;
};

type WOSparePart = {
  id: number;
  sparePartId: number;
  sparePart: { id: number; partCode: string; name: string; unit: string; sellPrice: number } | null;
  quantity: number;
  scheduleIntervalDays: number | null;
  scheduleIntervalKm: number | null;
};

type WorkOrder = {
  id: number;
  workOrderNo: string;
  vehicleId: number;
  vehicle: { id: number; plateNumber: string; brand: string; model: string; lastKm: number } | null;
  branchId: number;
  branch: { id: number; name: string } | null;
  vehicleKm: number;
  jobType: string;
  complaint: string;
  priority: string;
  technicianId: number | null;
  technician: { id: number; fullName: string } | null;
  estimatedCost: number;
  status: string;
  resultNotes: string;
  completedAt: string | null;
  createdAt: string;
  spareParts: WOSparePart[];
};

type Vehicle = { id: number; plateNumber: string; brand: string; model: string; branchId: number; lastKm: number };
type Branch = { id: number; name: string };
type SparePart = { id: number; partCode: string; name: string; unit?: string; price: number };

type WOForm = {
  vehicleId: string;
  branchId: string;
  vehicleKm: string;
  jobType: string;
  complaint: string;
  priority: string;
  status: string;
  resultNotes: string;
};

const emptyForm: WOForm = {
  vehicleId: "",
  branchId: "",
  vehicleKm: "0",
  jobType: "CORRECTIVE_MAINTENANCE",
  complaint: "",
  priority: "NORMAL",
  status: "DRAFT",
  resultNotes: "",
};

const emptyItem: SparePartItem = { sparePartId: "", quantity: "1", scheduleIntervalDays: "", scheduleIntervalKm: "" };

function jobLabel(j: string) {
  return JOB_TYPES.find((x) => x.value === j)?.label ?? j;
}
function priorityClass(p: string) {
  if (p === "URGENT") return "bg-yellow-500/10 border-yellow-500/40 text-yellow-500";
  if (p === "CRITICAL") return "bg-destructive/10 border-destructive/40 text-destructive";
  return "bg-muted border-border text-muted-foreground";
}
function statusClass(s: string) {
  if (s === "COMPLETED" || s === "APPROVED") return "bg-success/10 border-success/40 text-success";
  if (s === "IN_PROGRESS" || s === "ASSIGNED") return "bg-primary/10 border-primary/30 text-primary";
  if (s === "CANCELLED") return "bg-destructive/10 border-destructive/40 text-destructive";
  if (s === "WAITING_SPARE_PART") return "bg-yellow-500/10 border-yellow-500/40 text-yellow-500";
  return "bg-muted border-border text-muted-foreground";
}
function statusLabel(s: string) { return WO_STATUSES.find((x) => x.value === s)?.label ?? s; }

function SparePartsSection({
  items, onChange, onAdd, onRemove, spareParts,
}: {
  items: SparePartItem[];
  onChange: (idx: number, k: keyof SparePartItem, v: string) => void;
  onAdd: () => void;
  onRemove: (idx: number) => void;
  spareParts: SparePart[];
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <Label className="text-xs text-muted-foreground">Produk / Suku Cadang</Label>
        <Button type="button" variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={onAdd}>
          <Plus className="w-3 h-3" />Tambah Produk
        </Button>
      </div>
      {items.length === 0 && (
        <p className="text-xs text-muted-foreground py-2">Belum ada produk ditambahkan.</p>
      )}
      <div className="space-y-3">
        {items.map((item, idx) => (
          <div key={idx} className="rounded-lg border border-border bg-muted/10 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-muted-foreground">Produk #{idx + 1}</span>
              <Button type="button" variant="ghost" size="sm" className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive" onClick={() => onRemove(idx)}>
                <X className="w-3 h-3" />
              </Button>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Suku Cadang *</Label>
              <Select value={item.sparePartId} onValueChange={(v) => onChange(idx, "sparePartId", v)}>
                <SelectTrigger className="mt-1 bg-input border-border text-xs h-8"><SelectValue placeholder="Pilih produk" /></SelectTrigger>
                <SelectContent>
                  {spareParts.map((sp) => (
                    <SelectItem key={sp.id} value={String(sp.id)}>
                      {sp.partCode} — {sp.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Jumlah</Label>
              <Input type="number" min="1" value={item.quantity} onChange={(e) => onChange(idx, "quantity", e.target.value)} className="mt-1 bg-input border-border h-8 text-xs font-mono" />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Jadwal Perbaikan Berikutnya</Label>
              <div className="grid grid-cols-2 gap-2 mt-1">
                <div className="relative">
                  <Input type="number" min="0" value={item.scheduleIntervalDays} onChange={(e) => onChange(idx, "scheduleIntervalDays", e.target.value)} placeholder="0" className="bg-input border-border h-8 text-xs font-mono pr-10" />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">hari</span>
                </div>
                <div className="relative">
                  <Input type="number" min="0" value={item.scheduleIntervalKm} onChange={(e) => onChange(idx, "scheduleIntervalKm", e.target.value)} placeholder="0" className="bg-input border-border h-8 text-xs font-mono pr-8" />
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">km</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function WOFormFields({
  f, onChange, vehicles, branches, sparePartItems, onSparePartChange, onSparePartAdd, onSparePartRemove, spareParts, lockedBranch,
}: {
  f: WOForm;
  onChange: (k: keyof WOForm, v: string) => void;
  vehicles: Vehicle[];
  branches: Branch[];
  sparePartItems: SparePartItem[];
  onSparePartChange: (idx: number, k: keyof SparePartItem, v: string) => void;
  onSparePartAdd: () => void;
  onSparePartRemove: (idx: number) => void;
  spareParts: SparePart[];
  lockedBranch?: Branch | null;
}) {
  const activeBranchId = lockedBranch ? lockedBranch.id : (f.branchId ? Number(f.branchId) : null);
  const filteredVehicles = activeBranchId ? vehicles.filter((v) => v.branchId === activeBranchId) : vehicles;
  const selectedVehicle = vehicles.find((v) => String(v.id) === f.vehicleId) ?? null;

  return (
    <div className="space-y-4">
      <div>
        <Label className="text-xs text-muted-foreground">Cabang *</Label>
        {lockedBranch ? (
          <p className="mt-1 text-sm text-foreground px-3 py-2 bg-muted/30 rounded-md border border-border">{lockedBranch.name}</p>
        ) : (
          <Select value={f.branchId} onValueChange={(v) => { onChange("branchId", v); onChange("vehicleId", ""); }}>
            <SelectTrigger className="mt-1 bg-input border-border"><SelectValue placeholder="Pilih cabang" /></SelectTrigger>
            <SelectContent>{branches.map((b) => <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>)}</SelectContent>
          </Select>
        )}
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Kendaraan *</Label>
        <Select value={f.vehicleId} onValueChange={(v) => { onChange("vehicleId", v); }} disabled={!f.branchId}>
          <SelectTrigger className="mt-1 bg-input border-border"><SelectValue placeholder={f.branchId ? "Pilih kendaraan" : "Pilih cabang"} /></SelectTrigger>
          <SelectContent>
            {filteredVehicles.map((v) => (
              <SelectItem key={v.id} value={String(v.id)}>{v.plateNumber} — {v.brand} {v.model}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Jenis Pekerjaan *</Label>
          <Select value={f.jobType} onValueChange={(v) => onChange("jobType", v)}>
            <SelectTrigger className="mt-1 bg-input border-border"><SelectValue /></SelectTrigger>
            <SelectContent>{JOB_TYPES.map((j) => <SelectItem key={j.value} value={j.value}>{j.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Prioritas</Label>
          <Select value={f.priority} onValueChange={(v) => onChange("priority", v)}>
            <SelectTrigger className="mt-1 bg-input border-border"><SelectValue /></SelectTrigger>
            <SelectContent>{PRIORITIES.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Keluhan / Deskripsi</Label>
        <Textarea value={f.complaint} onChange={(e) => onChange("complaint", e.target.value)} placeholder="Jelaskan keluhan atau pekerjaan..." className="mt-1 bg-input border-border min-h-[70px]" />
      </div>

      {/* KM: read-only jika ada data lastKm, editable jika belum ada */}
      {selectedVehicle && (
        <div className="space-y-2">
          {selectedVehicle.lastKm > 0 && (
            <div className="rounded-lg border border-border bg-muted/10 px-3 py-2">
              <p className="text-xs text-muted-foreground">
                KM Sebelumnya: <span className="font-mono font-medium text-foreground">{selectedVehicle.lastKm.toLocaleString("id-ID")} km</span>
              </p>
            </div>
          )}
          <div>
            <Label className="text-xs text-muted-foreground">KM Saat Ini</Label>
            <Input
              type="number"
              min={selectedVehicle.lastKm}
              value={f.vehicleKm}
              onChange={(e) => onChange("vehicleKm", e.target.value)}
              placeholder={selectedVehicle.lastKm > 0 ? `Min. ${selectedVehicle.lastKm.toLocaleString("id-ID")}` : "0"}
              className="mt-1 bg-input border-border font-mono"
            />
          </div>
        </div>
      )}

      {/* Spare Parts Section */}
      <SparePartsSection
        items={sparePartItems}
        onChange={onSparePartChange}
        onAdd={onSparePartAdd}
        onRemove={onSparePartRemove}
        spareParts={spareParts}
      />

      {/* Biaya — dihitung otomatis dari spare parts */}
      {sparePartItems.some((i) => i.sparePartId) && (
        <div className="rounded-lg border border-border bg-muted/10 px-3 py-2 flex items-center justify-between">
          <span className="text-xs text-muted-foreground">Biaya</span>
          <span className="font-mono text-sm text-foreground">
            Rp {computeCost(sparePartItems, spareParts).toLocaleString("id-ID")}
          </span>
        </div>
      )}

      <div>
        <Label className="text-xs text-muted-foreground">Status</Label>
        <Select value={f.status} onValueChange={(v) => onChange("status", v)}>
          <SelectTrigger className="mt-1 bg-input border-border"><SelectValue /></SelectTrigger>
          <SelectContent>{WO_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Catatan Hasil</Label>
        <Textarea value={f.resultNotes} onChange={(e) => onChange("resultNotes", e.target.value)} placeholder="Hasil pekerjaan..." className="mt-1 bg-input border-border min-h-[60px]" />
      </div>
    </div>
  );
}

function itemsToPayload(items: SparePartItem[]) {
  return items
    .filter((i) => i.sparePartId)
    .map((i) => ({
      sparePartId: Number(i.sparePartId),
      quantity: Number(i.quantity) || 1,
      scheduleIntervalDays: i.scheduleIntervalDays ? Number(i.scheduleIntervalDays) : null,
      scheduleIntervalKm: i.scheduleIntervalKm ? Number(i.scheduleIntervalKm) : null,
    }));
}

function computeCost(items: SparePartItem[], spareParts: SparePart[]): number {
  return items.reduce((sum, item) => {
    const sp = spareParts.find((s) => String(s.id) === item.sparePartId);
    const qty = Number(item.quantity) || 1;
    return sum + (sp?.price ?? 0) * qty;
  }, 0);
}

function formToPayload(f: WOForm, items: SparePartItem[], spareParts: SparePart[]) {
  return {
    vehicleId: Number(f.vehicleId),
    branchId: Number(f.branchId),
    vehicleKm: Number(f.vehicleKm) || 0,
    jobType: f.jobType,
    complaint: f.complaint.trim() || undefined,
    priority: f.priority,
    estimatedCost: computeCost(items, spareParts),
    status: f.status,
    resultNotes: f.resultNotes.trim() || undefined,
    spareParts: itemsToPayload(items),
  };
}

function woToItems(wo: WorkOrder): SparePartItem[] {
  return wo.spareParts.map((sp) => ({
    sparePartId: String(sp.sparePartId),
    quantity: String(sp.quantity),
    scheduleIntervalDays: sp.scheduleIntervalDays != null ? String(sp.scheduleIntervalDays) : "",
    scheduleIntervalKm: sp.scheduleIntervalKm != null ? String(sp.scheduleIntervalKm) : "",
  }));
}

export default function MaintenancePage() {
  const { user } = useAuth();
  const [data, setData] = useState<WorkOrder[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [spareParts, setSpareParts] = useState<SparePart[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [openCreate, setOpenCreate] = useState(false);
  const [form, setForm] = useState<WOForm>(emptyForm);
  const [formItems, setFormItems] = useState<SparePartItem[]>([]);
  const [creating, setCreating] = useState(false);

  const [editTarget, setEditTarget] = useState<WorkOrder | null>(null);
  const [editForm, setEditForm] = useState<WOForm>(emptyForm);
  const [editItems, setEditItems] = useState<SparePartItem[]>([]);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<WorkOrder | null>(null);
  const [deleting, setDeleting] = useState(false);

  const canManage = ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG", "ADMIN_GUDANG", "TEKNISI"].includes(user?.role ?? "");
  const lockedBranch = (user?.role === "ADMIN_CABANG" || user?.role === "ADMIN_GUDANG") ? (user?.branch ?? null) : null;

  useEffect(() => {
    Promise.all([
      apiFetch<WorkOrder[]>("/work-orders").then(setData),
      apiFetch<Vehicle[]>("/vehicles").then(setVehicles),
      apiFetch<Branch[]>("/branches").then(setBranches),
      apiFetch<SparePart[]>("/spare-parts").then(setSpareParts),
    ]).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (openCreate && lockedBranch) {
      setForm((prev) => ({ ...prev, branchId: String(lockedBranch.id) }));
    }
  }, [openCreate, lockedBranch?.id]);

  const filtered = data.filter((r) =>
    (r.vehicle?.plateNumber ?? "").toLowerCase().includes(search.toLowerCase()) ||
    r.workOrderNo.toLowerCase().includes(search.toLowerCase()) ||
    r.complaint.toLowerCase().includes(search.toLowerCase())
  );

  const handleItemChange = (setter: React.Dispatch<React.SetStateAction<SparePartItem[]>>) =>
    (idx: number, k: keyof SparePartItem, v: string) =>
      setter((p) => p.map((item, i) => i === idx ? { ...item, [k]: v } : item));

  function stockErrorMessage(err: any): string {
    if (err instanceof ApiError && err.message === "INSUFFICIENT_STOCK" && Array.isArray(err.body?.details)) {
      const lines = err.body.details.map(
        (d: { name: string; required: number; available: number }) =>
          `• ${d.name}: dibutuhkan ${d.required}, tersedia ${d.available}`
      );
      return `Stok suku cadang tidak mencukupi:\n${lines.join("\n")}`;
    }
    return err?.message ?? "Gagal menyimpan work order";
  }

  const refreshVehicles = () => apiFetch<Vehicle[]>("/vehicles").then(setVehicles).catch(() => {});

  const handleCreate = async () => {
    setCreating(true);
    try {
      const created = await apiFetch<WorkOrder>("/work-orders", { method: "POST", body: JSON.stringify(formToPayload(form, formItems, spareParts)) });
      setData((p) => [created, ...p]);
      refreshVehicles();
      setOpenCreate(false);
      setForm(emptyForm);
      setFormItems([]);
    } catch (err: any) { alert(stockErrorMessage(err)); }
    finally { setCreating(false); }
  };

  const openEdit = (wo: WorkOrder) => {
    setEditForm({
      vehicleId: String(wo.vehicleId),
      branchId: String(wo.branchId),
      vehicleKm: String(wo.vehicleKm),
      jobType: wo.jobType,
      complaint: wo.complaint,
      priority: wo.priority,
      status: wo.status,
      resultNotes: wo.resultNotes,
    });
    setEditItems(woToItems(wo));
    setEditTarget(wo);
  };

  const handleSaveEdit = async () => {
    if (!editTarget) return;
    setSaving(true);
    try {
      const updated = await apiFetch<WorkOrder>(`/work-orders/${editTarget.id}`, { method: "PUT", body: JSON.stringify(formToPayload(editForm, editItems, spareParts)) });
      setData((p) => p.map((r) => (r.id === updated.id ? updated : r)));
      refreshVehicles();
      setEditTarget(null);
    } catch (err: any) { alert(stockErrorMessage(err)); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/work-orders/${deleteTarget.id}`, { method: "DELETE" });
      setData((p) => p.filter((r) => r.id !== deleteTarget.id));
      refreshVehicles();
      setDeleteTarget(null);
    } catch { alert("Gagal menghapus work order"); }
    finally { setDeleting(false); }
  };

  return (
    <div>
      <PageHeader title="PERAWATAN" description="Catatan work order perbaikan dan penggantian komponen">
        {canManage && (
          <Sheet open={openCreate} onOpenChange={(v) => { setOpenCreate(v); if (!v) { setForm(lockedBranch ? { ...emptyForm, branchId: String(lockedBranch.id) } : emptyForm); setFormItems([]); } }}>
            <SheetTrigger asChild>
              <Button size="sm" className="gap-1.5"><Plus className="w-3.5 h-3.5" />Buat Work Order</Button>
            </SheetTrigger>
            <SheetContent className="bg-card border-border w-[460px] overflow-y-auto">
              <SheetHeader><SheetTitle className="text-foreground font-mono">BUAT WORK ORDER</SheetTitle></SheetHeader>
              <div className="mt-6">
                <WOFormFields
                  f={form} onChange={(k, v) => setForm((p) => ({ ...p, [k]: v }))}
                  vehicles={vehicles} branches={branches}
                  sparePartItems={formItems}
                  onSparePartChange={handleItemChange(setFormItems)}
                  onSparePartAdd={() => setFormItems((p) => [...p, { ...emptyItem }])}
                  onSparePartRemove={(idx) => setFormItems((p) => p.filter((_, i) => i !== idx))}
                  spareParts={spareParts}
                  lockedBranch={lockedBranch}
                />
                <Button className="w-full mt-6" onClick={handleCreate} disabled={creating || !form.vehicleId || !form.branchId}>
                  {creating ? "Menyimpan..." : "Simpan Work Order"}
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        )}
      </PageHeader>

      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Cari work order..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 h-9 bg-input border-border text-sm" />
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat...</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada work order.</p>
      ) : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/20 text-muted-foreground">
                <tr className="h-10">
                  <th className="px-4 text-left font-mono text-xs">NO. WO</th>
                  <th className="px-4 text-left font-mono text-xs">KENDARAAN</th>
                  <th className="px-4 text-left font-mono text-xs">CABANG</th>
                  <th className="px-4 text-left font-mono text-xs">JENIS</th>
                  <th className="px-4 text-left font-mono text-xs">PRODUK</th>
                  <th className="px-4 text-right font-mono text-xs">TOTAL BIAYA</th>
                  <th className="px-4 text-left font-mono text-xs">PRIORITAS</th>
                  <th className="px-4 text-left font-mono text-xs">STATUS</th>
                  {canManage && <th className="px-4 text-left font-mono text-xs">AKSI</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((r) => (
                  <tr key={r.id} className="h-12 hover:bg-muted/20 transition-colors">
                    <td className="px-4 font-mono text-primary text-xs whitespace-nowrap">{r.workOrderNo}</td>
                    <td className="px-4 text-xs whitespace-nowrap">
                      {r.vehicle ? `${r.vehicle.plateNumber} — ${r.vehicle.brand} ${r.vehicle.model}` : "—"}
                    </td>
                    <td className="px-4 text-xs text-muted-foreground whitespace-nowrap">{r.branch?.name ?? "—"}</td>
                    <td className="px-4 text-xs text-muted-foreground whitespace-nowrap">{jobLabel(r.jobType)}</td>
                    <td className="px-4 text-xs text-muted-foreground">
                      {r.spareParts.length > 0 ? `${r.spareParts.length} produk` : "—"}
                    </td>
                    <td className="px-4 text-xs font-mono text-right whitespace-nowrap">
                      {r.estimatedCost > 0
                        ? `Rp ${r.estimatedCost.toLocaleString("id-ID")}`
                        : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="px-4">
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${priorityClass(r.priority)}`}>
                        {r.priority}
                      </span>
                    </td>
                    <td className="px-4">
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${statusClass(r.status)}`}>
                        {statusLabel(r.status)}
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-4">
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground" onClick={() => openEdit(r)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive" onClick={() => setDeleteTarget(r)}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-border">
            <span className="text-xs text-muted-foreground font-mono">{filtered.length} DATA</span>
          </div>
        </motion.div>
      )}

      <Sheet open={!!editTarget} onOpenChange={(v) => { if (!v) setEditTarget(null); }}>
        <SheetContent className="bg-card border-border w-[460px] overflow-y-auto">
          <SheetHeader><SheetTitle className="text-foreground font-mono">EDIT WORK ORDER</SheetTitle></SheetHeader>
          <div className="mt-6">
            <WOFormFields
              f={editForm} onChange={(k, v) => setEditForm((p) => ({ ...p, [k]: v }))}
              vehicles={vehicles} branches={branches}
              sparePartItems={editItems}
              onSparePartChange={handleItemChange(setEditItems)}
              onSparePartAdd={() => setEditItems((p) => [...p, { ...emptyItem }])}
              onSparePartRemove={(idx) => setEditItems((p) => p.filter((_, i) => i !== idx))}
              spareParts={spareParts}
              lockedBranch={lockedBranch}
            />
            <Button className="w-full mt-6" onClick={handleSaveEdit} disabled={saving || !editForm.vehicleId || !editForm.branchId}>
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(null); }}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">Hapus Work Order</AlertDialogTitle>
            <AlertDialogDescription>
              Yakin ingin menghapus work order <strong>{deleteTarget?.workOrderNo}</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={deleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {deleting ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
