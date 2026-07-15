import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/use-toast";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

type WarehouseRow = {
  id: number;
  name: string;
  type: string;
  branch: { id: number; name: string } | null;
  adminNames: string[];
  address: string;
  picName: string;
  picPhone: string;
  status: string;
  stock_items_count: number;
};

type Branch = { id: number; name: string };
type AdminCP = { userId: number; fullName: string; customerId: number; companyName: string };

const WAREHOUSE_TYPES: { value: string; label: string }[] = [
  { value: "ISS_PUSAT", label: "ISS Pusat" },
  { value: "CABANG", label: "Cabang" },
  { value: "CUSTOMER", label: "Customer" },
  { value: "SUPPLIER", label: "Supplier" },
];

const emptyForm = { name: "", type: "CABANG", branchId: "" as string, address: "", picName: "", picPhone: "", status: "ACTIVE", customerId: "" as string };
type FormState = typeof emptyForm;

function WarehouseForm({
  f, onChange, branches, adminCPs, showAdminCP, showType, lockedBranch,
}: {
  f: FormState;
  onChange: (k: keyof FormState, v: string) => void;
  branches: Branch[];
  adminCPs: AdminCP[];
  showAdminCP: boolean;
  showType: boolean;
  lockedBranch?: Branch | null;
}) {
  return (
    <div className="space-y-4">
      {showAdminCP && (
        <div>
          <Label className="text-xs text-muted-foreground">Admin Customer Pusat *</Label>
          <Select value={f.customerId || "none"} onValueChange={(v) => onChange("customerId", v === "none" ? "" : v)}>
            <SelectTrigger className="mt-1 bg-input border-border"><SelectValue placeholder="Pilih Admin Customer Pusat" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">— Pilih —</SelectItem>
              {adminCPs.map((a) => (
                <SelectItem key={a.userId} value={String(a.customerId)}>
                  {a.fullName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div>
        <Label className="text-xs text-muted-foreground">Nama Gudang *</Label>
        <Input placeholder="cth. Gudang Pusat Jakarta" className="mt-1 bg-input border-border" value={f.name} onChange={(e) => onChange("name", e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {showType && (
          <div>
            <Label className="text-xs text-muted-foreground">Tipe</Label>
            <Select value={f.type} onValueChange={(v) => onChange("type", v)}>
              <SelectTrigger className="mt-1 bg-input border-border"><SelectValue /></SelectTrigger>
              <SelectContent>
                {WAREHOUSE_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}
        <div className={!showType ? "col-span-2" : ""}>
          <Label className="text-xs text-muted-foreground">Cabang</Label>
          {lockedBranch ? (
            <p className="mt-1 text-sm text-foreground px-3 py-2 bg-muted/30 rounded-md border border-border">{lockedBranch.name}</p>
          ) : (
            <Select value={f.branchId || "none"} onValueChange={(v) => onChange("branchId", v === "none" ? "" : v)}>
              <SelectTrigger className="mt-1 bg-input border-border"><SelectValue placeholder="Pilih cabang" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">— Tidak ada —</SelectItem>
                {branches.map((b) => <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Alamat</Label>
        <Input placeholder="Jl. ..." className="mt-1 bg-input border-border" value={f.address} onChange={(e) => onChange("address", e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Nama PIC</Label>
          <Input placeholder="Penanggung jawab" className="mt-1 bg-input border-border" value={f.picName} onChange={(e) => onChange("picName", e.target.value)} />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Telepon PIC</Label>
          <Input placeholder="08xx" className="mt-1 bg-input border-border" value={f.picPhone} onChange={(e) => onChange("picPhone", e.target.value)} />
        </div>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Status</Label>
        <Select value={f.status} onValueChange={(v) => onChange("status", v)}>
          <SelectTrigger className="mt-1 bg-input border-border"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ACTIVE">Aktif</SelectItem>
            <SelectItem value="INACTIVE">Tidak Aktif</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

export default function WarehousesPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "SUPER_ADMIN_ISS";
  const isISS = user?.role === "SUPER_ADMIN_ISS" || user?.role === "ADMIN_OPERASIONAL_ISS";
  const isAdminCabang = user?.role === "ADMIN_CABANG";
  const isAdminGudang = user?.role === "ADMIN_GUDANG";
  const canCreate = isSuperAdmin || user?.role === "ADMIN_CUSTOMER_PUSAT" || isAdminCabang;
  const showActions = canCreate || isAdminGudang;

  const [data, setData] = useState<WarehouseRow[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [adminCPs, setAdminCPs] = useState<AdminCP[]>([]);
  const [loading, setLoading] = useState(false);

  const [openCreate, setOpenCreate] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [creating, setCreating] = useState(false);

  const [editTarget, setEditTarget] = useState<WarehouseRow | null>(null);

  const lockedBranch = isAdminCabang
    ? (user?.branch ?? null)
    : isAdminGudang
      ? (editTarget?.branch ?? null)
      : null;
  const [editForm, setEditForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<WarehouseRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      setData(await apiFetch<WarehouseRow[]>("/warehouses"));
    } catch {
      toast({ title: "Error", description: "Gagal memuat data gudang.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    apiFetch<Branch[]>("/branches").then(setBranches).catch(() => {});
    if (isSuperAdmin) {
      apiFetch<AdminCP[]>("/users/customer-admins").then(setAdminCPs).catch(() => {});
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    if (openCreate && lockedBranch) {
      setForm((prev) => ({ ...prev, branchId: String(lockedBranch.id) }));
    }
  }, [openCreate, lockedBranch?.id]);

  const toPayload = (f: typeof emptyForm, includeCustomerId: boolean) => ({
    name: f.name.trim(),
    type: f.type,
    branchId: f.branchId ? Number(f.branchId) : null,
    address: f.address.trim() || undefined,
    picName: f.picName.trim() || undefined,
    picPhone: f.picPhone.trim() || undefined,
    status: f.status,
    ...(includeCustomerId && f.customerId ? { customerId: Number(f.customerId) } : {}),
  });

  const handleCreate = async () => {
    if (!form.name.trim()) return;
    if (isSuperAdmin && !form.customerId) {
      toast({ title: "Wajib diisi", description: "Pilih Admin Customer Pusat terlebih dahulu.", variant: "destructive" });
      return;
    }
    setCreating(true);
    try {
      await apiFetch("/warehouses", { method: "POST", body: JSON.stringify(toPayload(form, true)) });
      setOpenCreate(false);
      setForm(emptyForm);
      await fetchData();
      toast({ title: "Berhasil", description: `Gudang "${form.name}" berhasil ditambahkan.` });
    } catch {
      toast({ title: "Gagal", description: "Gagal menyimpan gudang.", variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (w: WarehouseRow) => {
    setEditTarget(w);
    setEditForm({ name: w.name, type: w.type, branchId: w.branch ? String(w.branch.id) : "", address: w.address, picName: w.picName, picPhone: w.picPhone, status: w.status, customerId: "" });
  };

  const handleSaveEdit = async () => {
    if (!editTarget || !editForm.name.trim()) return;
    setSaving(true);
    try {
      await apiFetch(`/warehouses/${editTarget.id}`, { method: "PUT", body: JSON.stringify(toPayload(editForm, false)) });
      setEditTarget(null);
      await fetchData();
      toast({ title: "Berhasil", description: `Gudang "${editForm.name}" berhasil diperbarui.` });
    } catch {
      toast({ title: "Gagal", description: "Gagal menyimpan perubahan.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/warehouses/${deleteTarget.id}`, { method: "DELETE" });
      const deleted = deleteTarget;
      setDeleteTarget(null);
      await fetchData();
      toast({ title: "Berhasil", description: `Gudang "${deleted.name}" berhasil dihapus.` });
    } catch (e: any) {
      const hasStock = e?.status === 409;
      toast({ title: "Tidak bisa dihapus", description: hasStock ? "Gudang masih memiliki data stok." : "Gagal menghapus gudang.", variant: "destructive" });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const typeLabel = (t: string) => WAREHOUSE_TYPES.find((x) => x.value === t)?.label ?? t;
  const createDisabled = creating || !form.name.trim() || (isSuperAdmin && !form.customerId);

  return (
    <div>
      <PageHeader title="GUDANG" description="Kelola lokasi penyimpanan inventaris">
        {canCreate && (
          <Sheet open={openCreate} onOpenChange={(v) => { setOpenCreate(v); if (!v) setForm(emptyForm); }}>
            <SheetTrigger asChild>
              <Button size="sm" className="gap-1.5"><Plus className="w-3.5 h-3.5" />Tambah Gudang</Button>
            </SheetTrigger>
            <SheetContent className="bg-card border-border w-[420px]">
              <SheetHeader><SheetTitle className="text-foreground font-mono">TAMBAH GUDANG</SheetTitle></SheetHeader>
              <div className="mt-6">
                <WarehouseForm f={form} onChange={(k, v) => setForm((p) => ({ ...p, [k]: v }))} branches={branches} adminCPs={adminCPs} showAdminCP={isSuperAdmin} showType={isISS && !isSuperAdmin} lockedBranch={lockedBranch} />
                <Button className="w-full mt-6" onClick={handleCreate} disabled={createDisabled}>
                  {creating ? "Menyimpan..." : "Simpan Gudang"}
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        )}
      </PageHeader>

      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat...</p>
      ) : data.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada gudang.</p>
      ) : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/20 text-muted-foreground">
                <tr className="h-10">
                  <th className="px-4 text-left font-mono text-xs">GUDANG</th>
                  <th className="px-4 text-left font-mono text-xs">ADMIN CUSTOMER</th>
                  <th className="px-4 text-left font-mono text-xs">TIPE</th>
                  <th className="px-4 text-left font-mono text-xs">CABANG</th>
                  <th className="px-4 text-left font-mono text-xs">PIC</th>
                  <th className="px-4 text-left font-mono text-xs">STOK</th>
                  <th className="px-4 text-left font-mono text-xs">STATUS</th>
                  {showActions && <th className="px-4 text-left font-mono text-xs">AKSI</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.map((w) => (
                  <tr key={w.id} className="h-12 hover:bg-muted/20 transition-colors">
                    <td className="px-4 font-semibold text-foreground whitespace-nowrap">{w.name}</td>
                    <td className="px-4 text-xs text-muted-foreground whitespace-nowrap">
                      {w.adminNames[0] ?? "—"}
                    </td>
                    <td className="px-4">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border bg-primary/10 border-primary/30 text-primary whitespace-nowrap">
                        {typeLabel(w.type)}
                      </span>
                    </td>
                    <td className="px-4 text-xs text-muted-foreground whitespace-nowrap">{w.branch?.name ?? "—"}</td>
                    <td className="px-4 text-xs text-muted-foreground whitespace-nowrap">{w.picName || "—"}</td>
                    <td className="px-4 text-xs text-muted-foreground">{w.stock_items_count} jenis</td>
                    <td className="px-4">
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${w.status === "ACTIVE" ? "bg-success/10 border-success/40 text-success" : "bg-muted border-border text-muted-foreground"}`}>
                        {w.status === "ACTIVE" ? "AKTIF" : "NONAKTIF"}
                      </span>
                    </td>
                    {showActions && (
                      <td className="px-4">
                        <div className="flex gap-1">
                          {(canCreate || (isAdminGudang && w.id === user?.warehouseId)) && (
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground" onClick={() => openEdit(w)}>
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                          )}
                          {canCreate && (
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive" onClick={() => setDeleteTarget(w)}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* Edit Sheet */}
      <Sheet open={!!editTarget} onOpenChange={(v) => { if (!v) setEditTarget(null); }}>
        <SheetContent className="bg-card border-border w-[420px]">
          <SheetHeader><SheetTitle className="text-foreground font-mono">EDIT GUDANG</SheetTitle></SheetHeader>
          <div className="mt-6">
            <WarehouseForm f={editForm} onChange={(k, v) => setEditForm((p) => ({ ...p, [k]: v }))} branches={branches} adminCPs={adminCPs} showAdminCP={false} showType={isISS} lockedBranch={lockedBranch} />
            <Button className="w-full mt-6" onClick={handleSaveEdit} disabled={saving || !editForm.name.trim()}>
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Delete Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(null); }}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">Hapus Gudang?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-semibold text-foreground">"{deleteTarget?.name}"</span> akan dihapus permanen.
              Gudang yang masih memiliki data stok tidak bisa dihapus.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-muted border-border">Batal</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
