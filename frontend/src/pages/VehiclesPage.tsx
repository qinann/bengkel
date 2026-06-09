import { useState, useEffect } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { motion } from "framer-motion";

const VEHICLE_STATUSES = [
  { value: "AKTIF", label: "Aktif" },
  { value: "MAINTENANCE", label: "Maintenance" },
  { value: "NONAKTIF", label: "Nonaktif" },
  { value: "RUSAK", label: "Rusak" },
  { value: "DIJUAL", label: "Dijual" },
];

type Vehicle = {
  id: number;
  plateNumber: string;
  unitNumber: string;
  type: string;
  brand: string;
  model: string;
  year: number | null;
  branchId: number;
  branch: { id: number; name: string } | null;
  lastKm: number;
  nextServiceAt: string | null;
  status: string;
  notes: string;
};

type Branch = { id: number; name: string };
type SubUser = {
  id: number;
  fullName: string;
  role: string;
  branchId: number | null;
  branch: { id: number; name: string } | null;
  warehouseId: number | null;
  warehouse: { id: number; name: string } | null;
};

type VForm = {
  accountUserId: string;
  plateNumber: string;
  unitNumber: string;
  type: string;
  brand: string;
  model: string;
  year: string;
  branchId: string;
  lastKm: string;
  nextServiceAt: string;
  status: string;
  notes: string;
};

const emptyForm: VForm = {
  accountUserId: "",
  plateNumber: "",
  unitNumber: "",
  type: "",
  brand: "",
  model: "",
  year: "",
  branchId: "",
  lastKm: "0",
  nextServiceAt: "",
  status: "AKTIF",
  notes: "",
};

function statusLabel(s: string) { return VEHICLE_STATUSES.find((x) => x.value === s)?.label ?? s; }
function statusClass(s: string) {
  switch (s) {
    case "AKTIF": return "bg-success/10 border-success/40 text-success";
    case "MAINTENANCE": return "bg-yellow-500/10 border-yellow-500/40 text-yellow-500";
    case "RUSAK": return "bg-destructive/10 border-destructive/40 text-destructive";
    default: return "bg-muted border-border text-muted-foreground";
  }
}

function roleLabel(r: string) {
  if (r === "ADMIN_CABANG") return "Admin Cabang";
  if (r === "ADMIN_GUDANG") return "Admin Gudang";
  return r;
}

function VehicleForm({
  f, onChange, branches, subUsers, isAdminCP, isISS,
}: {
  f: VForm;
  onChange: (k: keyof VForm, v: string) => void;
  branches: Branch[];
  subUsers: SubUser[];
  isAdminCP: boolean;
  isISS: boolean;
}) {
  const selectedUser = subUsers.find((u) => String(u.id) === f.accountUserId) ?? null;

  return (
    <div className="space-y-4">
      {/* Alur ADMIN_CUSTOMER_PUSAT: pilih akun dulu */}
      {isAdminCP && (
        <div>
          <Label className="text-xs text-muted-foreground">Pilih Akun *</Label>
          <Select
            value={f.accountUserId}
            onValueChange={(v) => {
              const u = subUsers.find((x) => String(x.id) === v);
              onChange("accountUserId", v);
              onChange("branchId", u?.branchId ? String(u.branchId) : "");
            }}
          >
            <SelectTrigger className="mt-1 bg-input border-border">
              <SelectValue placeholder="Pilih akun cabang / gudang" />
            </SelectTrigger>
            <SelectContent>
              {subUsers.map((u) => (
                <SelectItem key={u.id} value={String(u.id)}>
                  {u.fullName} — {roleLabel(u.role)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Info cabang (auto-fill dari akun untuk ADMIN_CUSTOMER_PUSAT) */}
      {isAdminCP && selectedUser && (
        <div className="rounded-lg border border-border bg-muted/10 p-3 space-y-1">
          <p className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Cabang:</span>{" "}
            {selectedUser.branch?.name ?? "—"}
          </p>
          {selectedUser.role === "ADMIN_GUDANG" && (
            <p className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">Gudang:</span>{" "}
              {selectedUser.warehouse?.name ?? "—"}
            </p>
          )}
        </div>
      )}

      {/* Alur ISS: pilih cabang langsung */}
      {isISS && (
        <div>
          <Label className="text-xs text-muted-foreground">Cabang *</Label>
          <Select value={f.branchId} onValueChange={(v) => onChange("branchId", v)}>
            <SelectTrigger className="mt-1 bg-input border-border"><SelectValue placeholder="Pilih cabang" /></SelectTrigger>
            <SelectContent>{branches.map((b) => <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Nomor Plat *</Label>
          <Input value={f.plateNumber} onChange={(e) => onChange("plateNumber", e.target.value)} placeholder="cth. B-9928-XF" className="mt-1 bg-input border-border font-mono" />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">No. Unit</Label>
          <Input value={f.unitNumber} onChange={(e) => onChange("unitNumber", e.target.value)} placeholder="opsional" className="mt-1 bg-input border-border" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Merek</Label>
          <Input value={f.brand} onChange={(e) => onChange("brand", e.target.value)} placeholder="cth. Mitsubishi" className="mt-1 bg-input border-border" />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Model</Label>
          <Input value={f.model} onChange={(e) => onChange("model", e.target.value)} placeholder="cth. Colt Diesel" className="mt-1 bg-input border-border" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Tipe</Label>
          <Input value={f.type} onChange={(e) => onChange("type", e.target.value)} placeholder="cth. Truk / Van" className="mt-1 bg-input border-border" />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Tahun</Label>
          <Input type="number" value={f.year} onChange={(e) => onChange("year", e.target.value)} placeholder="2024" className="mt-1 bg-input border-border font-mono" />
        </div>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">KM Terakhir</Label>
        <Input type="number" value={f.lastKm} onChange={(e) => onChange("lastKm", e.target.value)} className="mt-1 bg-input border-border font-mono" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Status</Label>
        <Select value={f.status} onValueChange={(v) => onChange("status", v)}>
          <SelectTrigger className="mt-1 bg-input border-border"><SelectValue /></SelectTrigger>
          <SelectContent>{VEHICLE_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Catatan</Label>
        <Input value={f.notes} onChange={(e) => onChange("notes", e.target.value)} placeholder="opsional" className="mt-1 bg-input border-border" />
      </div>
    </div>
  );
}

function formToPayload(f: VForm) {
  return {
    plateNumber: f.plateNumber.trim(),
    unitNumber: f.unitNumber.trim() || undefined,
    type: f.type.trim() || undefined,
    brand: f.brand.trim() || undefined,
    model: f.model.trim() || undefined,
    year: f.year ? Number(f.year) : null,
    branchId: Number(f.branchId),
    lastKm: Number(f.lastKm) || 0,
    nextServiceAt: f.nextServiceAt ? new Date(f.nextServiceAt).toISOString() : null,
    status: f.status,
    notes: f.notes.trim() || undefined,
  };
}

export default function VehiclesPage() {
  const { user } = useAuth();
  const [data, setData] = useState<Vehicle[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [subUsers, setSubUsers] = useState<SubUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [openCreate, setOpenCreate] = useState(false);
  const [form, setForm] = useState<VForm>(emptyForm);
  const [creating, setCreating] = useState(false);
  const [editTarget, setEditTarget] = useState<Vehicle | null>(null);
  const [editForm, setEditForm] = useState<VForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);
  const [deleting, setDeleting] = useState(false);

  const role = user?.role ?? "";
  const isISS = role === "SUPER_ADMIN_ISS" || role === "ADMIN_OPERASIONAL_ISS";
  const isAdminCP = role === "ADMIN_CUSTOMER_PUSAT";
  const canManage = isISS || isAdminCP || role === "ADMIN_CABANG" || role === "ADMIN_GUDANG";

  useEffect(() => {
    const loads: Promise<void>[] = [
      apiFetch<Vehicle[]>("/vehicles").then(setData),
    ];
    if (isISS) loads.push(apiFetch<Branch[]>("/branches").then(setBranches));
    if (isAdminCP) loads.push(apiFetch<SubUser[]>("/users").then(setSubUsers));
    Promise.all(loads).finally(() => setLoading(false));
  }, [isISS, isAdminCP]);

  // Auto-set branchId for ADMIN_CABANG / ADMIN_GUDANG from their own profile
  useEffect(() => {
    if ((role === "ADMIN_CABANG" || role === "ADMIN_GUDANG") && user?.branch?.id) {
      setForm((p) => ({ ...p, branchId: String(user.branch!.id) }));
    }
  }, [role, user]);

  const filtered = data.filter((v) =>
    v.plateNumber.toLowerCase().includes(search.toLowerCase()) ||
    v.brand.toLowerCase().includes(search.toLowerCase()) ||
    v.model.toLowerCase().includes(search.toLowerCase())
  );

  const createDisabled = creating || !form.plateNumber.trim() || !form.branchId ||
    (isAdminCP && !form.accountUserId);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const created = await apiFetch<Vehicle>("/vehicles", { method: "POST", body: JSON.stringify(formToPayload(form)) });
      setData((p) => [...p, created].sort((a, b) => a.plateNumber.localeCompare(b.plateNumber)));
      setOpenCreate(false);
      setForm((p) => ({ ...emptyForm, branchId: (role === "ADMIN_CABANG" || role === "ADMIN_GUDANG") ? p.branchId : "" }));
    } catch (err: any) {
      alert(err?.message ?? "Gagal menyimpan kendaraan");
    } finally { setCreating(false); }
  };

  const openEdit = (v: Vehicle) => {
    setEditForm({
      accountUserId: "",
      plateNumber: v.plateNumber,
      unitNumber: v.unitNumber,
      type: v.type,
      brand: v.brand,
      model: v.model,
      year: v.year ? String(v.year) : "",
      branchId: String(v.branchId),
      lastKm: String(v.lastKm),
      nextServiceAt: v.nextServiceAt ? v.nextServiceAt.slice(0, 10) : "",
      status: v.status,
      notes: v.notes,
    });
    setEditTarget(v);
  };

  const handleSaveEdit = async () => {
    if (!editTarget) return;
    setSaving(true);
    try {
      const updated = await apiFetch<Vehicle>(`/vehicles/${editTarget.id}`, { method: "PUT", body: JSON.stringify(formToPayload(editForm)) });
      setData((p) => p.map((v) => (v.id === updated.id ? updated : v)));
      setEditTarget(null);
    } catch (err: any) {
      alert(err?.message ?? "Gagal menyimpan perubahan");
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/vehicles/${deleteTarget.id}`, { method: "DELETE" });
      setData((p) => p.filter((v) => v.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err: any) {
      if (err?.status === 409) alert("Kendaraan masih memiliki work order, tidak bisa dihapus.");
      else alert("Gagal menghapus kendaraan");
    } finally { setDeleting(false); }
  };

  return (
    <div>
      <PageHeader title="KENDARAAN" description="Manajemen armada kendaraan dan status operasional">
        {canManage && (
          <Sheet open={openCreate} onOpenChange={(v) => { setOpenCreate(v); if (!v) setForm((p) => ({ ...emptyForm, branchId: (role === "ADMIN_CABANG" || role === "ADMIN_GUDANG") ? p.branchId : "" })); }}>
            <SheetTrigger asChild>
              <Button size="sm" className="gap-1.5"><Plus className="w-3.5 h-3.5" />Tambah Kendaraan</Button>
            </SheetTrigger>
            <SheetContent className="bg-card border-border w-[420px] overflow-y-auto">
              <SheetHeader><SheetTitle className="text-foreground font-mono">TAMBAH KENDARAAN</SheetTitle></SheetHeader>
              <div className="mt-6">
                <VehicleForm f={form} onChange={(k, v) => setForm((p) => ({ ...p, [k]: v }))} branches={branches} subUsers={subUsers} isAdminCP={isAdminCP} isISS={isISS} />
                <Button className="w-full mt-6" onClick={handleCreate} disabled={createDisabled}>
                  {creating ? "Menyimpan..." : "Simpan Kendaraan"}
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        )}
      </PageHeader>

      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Cari kendaraan..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 h-9 bg-input border-border text-sm" />
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat...</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada kendaraan.</p>
      ) : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/20 text-muted-foreground">
                <tr className="h-10">
                  <th className="px-4 text-left font-mono text-xs">NO. PLAT</th>
                  <th className="px-4 text-left font-mono text-xs">TIPE</th>
                  <th className="px-4 text-left font-mono text-xs">MEREK / MODEL</th>
                  <th className="px-4 text-left font-mono text-xs">TAHUN</th>
                  <th className="px-4 text-left font-mono text-xs">CABANG</th>
                  <th className="px-4 text-left font-mono text-xs">KM</th>
                  <th className="px-4 text-left font-mono text-xs">SERVIS BERIKUTNYA</th>
                  <th className="px-4 text-left font-mono text-xs">STATUS</th>
                  {canManage && <th className="px-4 text-left font-mono text-xs">AKSI</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((v) => (
                  <tr key={v.id} className="h-12 hover:bg-muted/20 transition-colors">
                    <td className="px-4 font-mono text-primary text-xs whitespace-nowrap">{v.plateNumber}</td>
                    <td className="px-4 text-xs text-muted-foreground">{v.type || "—"}</td>
                    <td className="px-4 text-foreground whitespace-nowrap">{[v.brand, v.model].filter(Boolean).join(" ") || "—"}</td>
                    <td className="px-4 font-mono text-xs text-muted-foreground">{v.year ?? "—"}</td>
                    <td className="px-4 text-xs text-muted-foreground whitespace-nowrap">{v.branch?.name ?? "—"}</td>
                    <td className="px-4 font-mono text-xs text-muted-foreground">{v.lastKm.toLocaleString("id-ID")} km</td>
                    <td className="px-4 text-xs text-muted-foreground whitespace-nowrap">
                      {v.nextServiceAt ? new Date(v.nextServiceAt).toLocaleDateString("id-ID") : "—"}
                    </td>
                    <td className="px-4">
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${statusClass(v.status)}`}>
                        {statusLabel(v.status)}
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-4">
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground" onClick={() => openEdit(v)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive" onClick={() => setDeleteTarget(v)}>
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

      {/* Edit sheet: tidak pakai account picker, branch sudah ada dari data existing */}
      <Sheet open={!!editTarget} onOpenChange={(v) => { if (!v) setEditTarget(null); }}>
        <SheetContent className="bg-card border-border w-[420px] overflow-y-auto">
          <SheetHeader><SheetTitle className="text-foreground font-mono">EDIT KENDARAAN</SheetTitle></SheetHeader>
          <div className="mt-6">
            <VehicleForm f={editForm} onChange={(k, v) => setEditForm((p) => ({ ...p, [k]: v }))} branches={branches} subUsers={subUsers} isAdminCP={false} isISS={isISS} />
            <Button className="w-full mt-6" onClick={handleSaveEdit} disabled={saving || !editForm.plateNumber.trim()}>
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(null); }}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">Hapus Kendaraan</AlertDialogTitle>
            <AlertDialogDescription>
              Yakin ingin menghapus kendaraan <strong>{deleteTarget?.plateNumber}</strong>? Kendaraan yang memiliki work order tidak bisa dihapus.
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
