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

type Branch = {
  id: number;
  name: string;
  city: string;
  province: string;
  address: string;
  picName: string;
  picPhone: string;
  picEmail: string;
  status: string;
  adminNames: string[];
  stock_items_count: number;
  warehouse_count: number;
  vehicle_count: number;
  user_count: number;
};

type AdminCP = { userId: number; fullName: string; customerId: number; companyName: string };

type FormState = { name: string; city: string; province: string; address: string; picName: string; picPhone: string; picEmail: string; status: string; customerId: string };
const emptyForm: FormState = { name: "", city: "", province: "", address: "", picName: "", picPhone: "", picEmail: "", status: "Active", customerId: "" };

function BranchForm({
  f, setF, adminCPs, showAdminCP,
}: { f: FormState; setF: React.Dispatch<React.SetStateAction<FormState>>; adminCPs: AdminCP[]; showAdminCP: boolean }) {
  return (
    <div className="space-y-4">
      {showAdminCP && (
        <div>
          <Label className="text-xs text-muted-foreground">Admin Customer Pusat *</Label>
          <Select value={f.customerId || "none"} onValueChange={(v) => setF((p) => ({ ...p, customerId: v === "none" ? "" : v }))}>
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
        <Label className="text-xs text-muted-foreground">Nama Cabang *</Label>
        <Input placeholder="cth. Cabang Surabaya" className="mt-1 bg-input border-border"
          value={f.name} onChange={(e) => setF((p) => ({ ...p, name: e.target.value }))} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Kota</Label>
          <Input placeholder="Jakarta" className="mt-1 bg-input border-border"
            value={f.city} onChange={(e) => setF((p) => ({ ...p, city: e.target.value }))} />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Provinsi</Label>
          <Input placeholder="DKI Jakarta" className="mt-1 bg-input border-border"
            value={f.province} onChange={(e) => setF((p) => ({ ...p, province: e.target.value }))} />
        </div>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Alamat</Label>
        <Input placeholder="Jl. ..." className="mt-1 bg-input border-border"
          value={f.address} onChange={(e) => setF((p) => ({ ...p, address: e.target.value }))} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Nama PIC</Label>
          <Input placeholder="Nama penanggung jawab" className="mt-1 bg-input border-border"
            value={f.picName} onChange={(e) => setF((p) => ({ ...p, picName: e.target.value }))} />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Telepon PIC</Label>
          <Input placeholder="08xx" className="mt-1 bg-input border-border"
            value={f.picPhone} onChange={(e) => setF((p) => ({ ...p, picPhone: e.target.value }))} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Email PIC</Label>
          <Input placeholder="email@..." className="mt-1 bg-input border-border"
            value={f.picEmail} onChange={(e) => setF((p) => ({ ...p, picEmail: e.target.value }))} />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Status</Label>
          <Select value={f.status} onValueChange={(v) => setF((p) => ({ ...p, status: v }))}>
            <SelectTrigger className="mt-1 bg-input border-border"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Active">Aktif</SelectItem>
              <SelectItem value="Inactive">Tidak Aktif</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}

export default function BranchesPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "SUPER_ADMIN_ISS";
  const canManage = user?.role === "SUPER_ADMIN_ISS" || user?.role === "ADMIN_CUSTOMER_PUSAT";

  const [data, setData] = useState<Branch[]>([]);
  const [adminCPs, setAdminCPs] = useState<AdminCP[]>([]);
  const [loading, setLoading] = useState(false);

  const [openCreate, setOpenCreate] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [creating, setCreating] = useState(false);

  const [editTarget, setEditTarget] = useState<Branch | null>(null);
  const [editForm, setEditForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Branch | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      setData(await apiFetch<Branch[]>("/branches"));
    } catch {
      toast({ title: "Error", description: "Gagal memuat data cabang.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    if (isSuperAdmin) {
      apiFetch<AdminCP[]>("/users/customer-admins").then(setAdminCPs).catch(() => {});
    }
  }, [isSuperAdmin]);

  const toPayload = (f: FormState, includeCustomerId: boolean) => ({
    name: f.name.trim(),
    city: f.city.trim() || undefined,
    province: f.province.trim() || undefined,
    address: f.address.trim() || undefined,
    picName: f.picName.trim() || undefined,
    picPhone: f.picPhone.trim() || undefined,
    picEmail: f.picEmail.trim() || undefined,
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
      await apiFetch("/branches", { method: "POST", body: JSON.stringify(toPayload(form, true)) });
      setOpenCreate(false);
      setForm(emptyForm);
      await fetchData();
      toast({ title: "Berhasil", description: `Cabang "${form.name}" berhasil ditambahkan.` });
    } catch {
      toast({ title: "Gagal", description: "Gagal menyimpan cabang.", variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (b: Branch) => {
    setEditTarget(b);
    setEditForm({ name: b.name, city: b.city, province: b.province, address: b.address, picName: b.picName, picPhone: b.picPhone, picEmail: b.picEmail, status: b.status, customerId: "" });
  };

  const handleSaveEdit = async () => {
    if (!editTarget || !editForm.name.trim()) return;
    setSaving(true);
    try {
      await apiFetch(`/branches/${editTarget.id}`, { method: "PUT", body: JSON.stringify(toPayload(editForm, false)) });
      setEditTarget(null);
      await fetchData();
      toast({ title: "Berhasil", description: `Cabang "${editForm.name}" berhasil diperbarui.` });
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
      await apiFetch(`/branches/${deleteTarget.id}`, { method: "DELETE" });
      const deleted = deleteTarget;
      setDeleteTarget(null);
      await fetchData();
      toast({ title: "Berhasil", description: `Cabang "${deleted.name}" berhasil dihapus.` });
    } catch (e: any) {
      toast({ title: "Tidak bisa dihapus", description: e?.status === 409 ? "Cabang masih memiliki gudang, kendaraan, atau pengguna." : "Gagal menghapus cabang.", variant: "destructive" });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const createDisabled = creating || !form.name.trim() || (isSuperAdmin && !form.customerId);

  return (
    <div>
      <PageHeader title="CABANG" description="Kelola cabang operasi armada dan lokasi">
        {canManage && (
          <Sheet open={openCreate} onOpenChange={(v) => { setOpenCreate(v); if (!v) setForm(emptyForm); }}>
            <SheetTrigger asChild>
              <Button size="sm" className="gap-1.5"><Plus className="w-3.5 h-3.5" />Tambah Cabang</Button>
            </SheetTrigger>
            <SheetContent className="bg-card border-border w-[420px]">
              <SheetHeader><SheetTitle className="text-foreground font-mono">TAMBAH CABANG</SheetTitle></SheetHeader>
              <div className="mt-6">
                <BranchForm f={form} setF={setForm} adminCPs={adminCPs} showAdminCP={isSuperAdmin} />
                <Button className="w-full mt-6" onClick={handleCreate} disabled={createDisabled}>
                  {creating ? "Menyimpan..." : "Simpan Cabang"}
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        )}
      </PageHeader>

      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat...</p>
      ) : data.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada cabang.</p>
      ) : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/20 text-muted-foreground">
                <tr className="h-10">
                  <th className="px-4 text-left font-mono text-xs">CABANG</th>
                  <th className="px-4 text-left font-mono text-xs">ADMIN CUSTOMER</th>
                  <th className="px-4 text-left font-mono text-xs">LOKASI</th>
                  <th className="px-4 text-left font-mono text-xs">PIC</th>
                  <th className="px-4 text-left font-mono text-xs">GUDANG</th>
                  <th className="px-4 text-left font-mono text-xs">STOK</th>
                  <th className="px-4 text-left font-mono text-xs">KENDARAAN</th>
                  <th className="px-4 text-left font-mono text-xs">PENGGUNA</th>
                  <th className="px-4 text-left font-mono text-xs">STATUS</th>
                  {canManage && <th className="px-4 text-left font-mono text-xs">AKSI</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.map((b) => (
                  <tr key={b.id} className="h-12 hover:bg-muted/20 transition-colors">
                    <td className="px-4 font-semibold text-foreground whitespace-nowrap">{b.name}</td>
                    <td className="px-4 text-xs text-muted-foreground whitespace-nowrap">
                      {b.adminNames[0] ?? "—"}
                    </td>
                    <td className="px-4 text-xs text-muted-foreground whitespace-nowrap">
                      {[b.city, b.province].filter(Boolean).join(", ") || "—"}
                    </td>
                    <td className="px-4 text-xs text-muted-foreground whitespace-nowrap">{b.picName || "—"}</td>
                    <td className="px-4 text-xs text-muted-foreground">{b.warehouse_count}</td>
                    <td className="px-4 text-xs text-muted-foreground">{b.stock_items_count} jenis</td>
                    <td className="px-4 text-xs text-muted-foreground">{b.vehicle_count}</td>
                    <td className="px-4 text-xs text-muted-foreground">{b.user_count}</td>
                    <td className="px-4">
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${b.status === "Active" ? "bg-success/10 border-success/40 text-success" : "bg-muted border-border text-muted-foreground"}`}>
                        {b.status === "Active" ? "AKTIF" : "NONAKTIF"}
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-4">
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground" onClick={() => openEdit(b)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive" onClick={() => setDeleteTarget(b)}>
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
        </motion.div>
      )}

      {/* Edit Sheet */}
      <Sheet open={!!editTarget} onOpenChange={(v) => { if (!v) setEditTarget(null); }}>
        <SheetContent className="bg-card border-border w-[420px]">
          <SheetHeader><SheetTitle className="text-foreground font-mono">EDIT CABANG</SheetTitle></SheetHeader>
          <div className="mt-6">
            <BranchForm f={editForm} setF={setEditForm} adminCPs={adminCPs} showAdminCP={false} />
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
            <AlertDialogTitle className="text-foreground">Hapus Cabang?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-semibold text-foreground">"{deleteTarget?.name}"</span> akan dihapus permanen.
              Cabang yang masih memiliki gudang, kendaraan, atau pengguna tidak bisa dihapus.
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
