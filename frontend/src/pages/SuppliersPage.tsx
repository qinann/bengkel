import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Search, Plus, Pencil, Trash2, Building2 } from "lucide-react";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

type Supplier = {
  id: number;
  supplierName: string;
  companyName?: string;
  picName?: string;
  email?: string;
  phone?: string;
  address?: string;
  npwp?: string;
  productCategory?: string;
  leadTimeDays?: number;
  paymentTerms?: string;
  notes?: string;
  verification: string;
  _count: { purchaseOrds: number; spareParts: number };
};

const EMPTY_FORM = {
  supplierName: "", companyName: "", picName: "", email: "",
  phone: "", address: "", npwp: "", productCategory: "",
  leadTimeDays: "", paymentTerms: "", notes: "",
};

const verificationVariant: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300",
  VERIFIED: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  REJECTED: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};
const verificationLabel: Record<string, string> = {
  PENDING: "Menunggu", VERIFIED: "Terverifikasi", REJECTED: "Ditolak",
};

const MANAGE_ROLES = ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"];

export default function SuppliersPage() {
  const { user } = useAuth();
  const canManage = MANAGE_ROLES.includes(user?.role ?? "");
  const { toast } = useToast();

  const [data, setData] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<Supplier | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    setLoading(true);
    apiFetch<Supplier[]>("/suppliers-mgmt")
      .then(setData)
      .catch(() => toast({ title: "Error", description: "Gagal memuat data supplier.", variant: "destructive" }))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditTarget(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (s: Supplier) => {
    setEditTarget(s);
    setForm({
      supplierName: s.supplierName,
      companyName: s.companyName ?? "",
      picName: s.picName ?? "",
      email: s.email ?? "",
      phone: s.phone ?? "",
      address: s.address ?? "",
      npwp: s.npwp ?? "",
      productCategory: s.productCategory ?? "",
      leadTimeDays: s.leadTimeDays?.toString() ?? "",
      paymentTerms: s.paymentTerms ?? "",
      notes: s.notes ?? "",
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.supplierName.trim()) {
      toast({ title: "Error", description: "Nama supplier wajib diisi.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, leadTimeDays: form.leadTimeDays ? Number(form.leadTimeDays) : null };
      if (editTarget) {
        await apiFetch(`/suppliers-mgmt/${editTarget.id}`, { method: "PUT", body: JSON.stringify(payload) });
        toast({ title: "Sukses", description: "Data supplier diperbarui." });
      } else {
        await apiFetch("/suppliers-mgmt", { method: "POST", body: JSON.stringify(payload) });
        toast({ title: "Sukses", description: "Supplier berhasil ditambahkan." });
      }
      setShowForm(false);
      load();
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Gagal menyimpan.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/suppliers-mgmt/${deleteTarget.id}`, { method: "DELETE" });
      toast({ title: "Sukses", description: "Supplier dihapus." });
      setDeleteTarget(null);
      load();
    } catch (err: any) {
      const msg = err.message?.includes("SUPPLIER_HAS_PO")
        ? "Supplier tidak bisa dihapus karena masih memiliki Purchase Order."
        : err.message || "Gagal menghapus.";
      toast({ title: "Error", description: msg, variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  const filtered = data.filter((s) =>
    s.supplierName.toLowerCase().includes(search.toLowerCase()) ||
    (s.email ?? "").toLowerCase().includes(search.toLowerCase()) ||
    (s.productCategory ?? "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader title="Supplier" description="Kelola daftar supplier suku cadang" />

      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Cari supplier..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        {canManage && (
          <Button onClick={openCreate} size="sm">
            <Plus className="w-4 h-4 mr-1" /> Tambah Supplier
          </Button>
        )}
      </div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Supplier</TableHead>
                <TableHead>PIC</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Telepon</TableHead>
                <TableHead>Kategori Produk</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-center">PO</TableHead>
                {canManage && <TableHead className="text-right">Aksi</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">Memuat data...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">Tidak ada supplier.</TableCell></TableRow>
              ) : (
                filtered.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <Building2 className="w-3.5 h-3.5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{s.supplierName}</p>
                          {s.companyName && <p className="text-xs text-muted-foreground">{s.companyName}</p>}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{s.picName || "-"}</TableCell>
                    <TableCell className="text-sm">{s.email || "-"}</TableCell>
                    <TableCell className="text-sm">{s.phone || "-"}</TableCell>
                    <TableCell className="text-sm">{s.productCategory || "-"}</TableCell>
                    <TableCell>
                      <Badge className={`${verificationVariant[s.verification] ?? "bg-muted text-muted-foreground"} border-0 text-xs`}>
                        {verificationLabel[s.verification] ?? s.verification}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center text-sm font-mono">{s._count.purchaseOrds}</TableCell>
                    {canManage && (
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(s)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => setDeleteTarget(s)}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </motion.div>

      {/* Form Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editTarget ? "Edit Supplier" : "Tambah Supplier"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2 space-y-1.5">
              <Label>Nama Supplier <span className="text-destructive">*</span></Label>
              <Input value={form.supplierName} onChange={(e) => setForm({ ...form, supplierName: e.target.value })} placeholder="PT Contoh Supplier" />
            </div>
            <div className="space-y-1.5">
              <Label>Nama Perusahaan</Label>
              <Input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="PT Contoh Supplier Indonesia" />
            </div>
            <div className="space-y-1.5">
              <Label>PIC (Person in Charge)</Label>
              <Input value={form.picName} onChange={(e) => setForm({ ...form, picName: e.target.value })} placeholder="Nama kontak" />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="supplier@email.com" />
            </div>
            <div className="space-y-1.5">
              <Label>Telepon</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="08xx-xxxx-xxxx" />
            </div>
            <div className="space-y-1.5">
              <Label>Kategori Produk</Label>
              <Input value={form.productCategory} onChange={(e) => setForm({ ...form, productCategory: e.target.value })} placeholder="Suku cadang, Oli, dll" />
            </div>
            <div className="space-y-1.5">
              <Label>NPWP</Label>
              <Input value={form.npwp} onChange={(e) => setForm({ ...form, npwp: e.target.value })} placeholder="00.000.000.0-000.000" />
            </div>
            <div className="space-y-1.5">
              <Label>Lead Time (hari)</Label>
              <Input type="number" min={0} value={form.leadTimeDays} onChange={(e) => setForm({ ...form, leadTimeDays: e.target.value })} placeholder="7" />
            </div>
            <div className="space-y-1.5">
              <Label>Syarat Pembayaran</Label>
              <Input value={form.paymentTerms} onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })} placeholder="Net 30, COD, dll" />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Alamat</Label>
              <Textarea rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Alamat lengkap supplier" />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Catatan</Label>
              <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Catatan tambahan..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Batal</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Supplier?</AlertDialogTitle>
            <AlertDialogDescription>
              Supplier <strong>{deleteTarget?.supplierName}</strong> akan dihapus permanen. Supplier yang sudah memiliki PO tidak bisa dihapus.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={deleting} className="bg-destructive hover:bg-destructive/90">
              {deleting ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
