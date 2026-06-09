import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/use-toast";
import { Plus, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";

type UserRow = {
  id: number;
  username: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  roleId: number;
  branchId: number | null;
  branch: { id: number; name: string } | null;
  warehouseId: number | null;
  warehouse: { id: number; name: string } | null;
  customerId: number | null;
  customer: { id: number; name: string } | null;
  status: "ACTIVE" | "INACTIVE" | "PENDING" | "SUSPENDED";
  lastLoginAt: string | null;
  createdAt: string;
};

type RoleOption = { id: number; name: string; description: string };
type Branch = { id: number; name: string };
type WarehouseOption = { id: number; name: string; branchId: number | null };
type Me = { role: string; branch: { id: number; name: string } | null };

type CreateForm = { username: string; fullName: string; email: string; phone: string; password: string; roleId: string; branchId: string; warehouseId: string; status: string };
type EditForm = { fullName: string; email: string; phone: string; password: string; roleId: string; branchId: string; warehouseId: string; status: string };

const emptyCreate: CreateForm = { username: "", fullName: "", email: "", phone: "", password: "", roleId: "", branchId: "", warehouseId: "", status: "ACTIVE" };
const emptyEdit: EditForm = { fullName: "", email: "", phone: "", password: "", roleId: "", branchId: "", warehouseId: "", status: "ACTIVE" };

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Tidak Aktif" },
  { value: "PENDING", label: "Pending" },
  { value: "SUSPENDED", label: "Suspended" },
];

const roleLabels: Record<string, string> = {
  SUPER_ADMIN_ISS: "Super Admin",
  ADMIN_OPERASIONAL_ISS: "Admin Operasional",
  FINANCE_ISS: "Finance",
  MANAGEMENT_ISS: "Management",
  ADMIN_CUSTOMER_PUSAT: "Admin Customer Pusat",
  ADMIN_CABANG: "Admin Cabang",
  ADMIN_GUDANG: "Admin Gudang",
  TEKNISI: "Teknisi",
  SUPPLIER: "Supplier",
  BANK: "Bank",
  AUDITOR_VIEWER: "Auditor",
};

function PasswordInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        type={show ? "text" : "password"}
        className="bg-input border-border pr-9"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <button type="button" onClick={() => setShow((s) => !s)}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

function LocationFields({ f, setF, branches, warehouses, roleName, lockedBranch }: {
  f: { branchId: string; warehouseId: string };
  setF: (patch: Partial<{ branchId: string; warehouseId: string }>) => void;
  branches: Branch[];
  warehouses: WarehouseOption[];
  roleName: string;
  lockedBranch?: Branch | null;
}) {
  const isCabang = roleName === "ADMIN_CABANG";
  const isGudang = roleName === "ADMIN_GUDANG";
  if (!isCabang && !isGudang) return null;

  const filteredWarehouses = f.branchId
    ? warehouses.filter((w) => w.branchId === Number(f.branchId))
    : warehouses;

  return (
    <>
      <div>
        <Label className="text-xs text-muted-foreground">Cabang *</Label>
        {lockedBranch ? (
          <div className="mt-1 px-3 py-2 rounded-md border border-border bg-muted/30 text-sm text-foreground">
            {lockedBranch.name}
          </div>
        ) : (
          <Select
            value={f.branchId || "none"}
            onValueChange={(v) => setF({ branchId: v === "none" ? "" : v, warehouseId: "" })}
          >
            <SelectTrigger className="mt-1 bg-input border-border"><SelectValue placeholder="Pilih cabang" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">— Pilih cabang —</SelectItem>
              {branches.map((b) => <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>)}
            </SelectContent>
          </Select>
        )}
      </div>
      {isGudang && (
        <div>
          <Label className="text-xs text-muted-foreground">Gudang *</Label>
          <Select
            value={f.warehouseId || "none"}
            onValueChange={(v) => setF({ warehouseId: v === "none" ? "" : v })}
            disabled={!f.branchId}
          >
            <SelectTrigger className="mt-1 bg-input border-border"><SelectValue placeholder={f.branchId ? "Pilih gudang" : "Pilih cabang"} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">— Pilih gudang —</SelectItem>
              {filteredWarehouses.map((w) => <SelectItem key={w.id} value={String(w.id)}>{w.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      )}
    </>
  );
}

function CreateUserForm({ f, setF, roles, branches, warehouses, lockedBranch }: { f: CreateForm; setF: React.Dispatch<React.SetStateAction<CreateForm>>; roles: RoleOption[]; branches: Branch[]; warehouses: WarehouseOption[]; lockedBranch?: Branch | null }) {
  const selectedRoleName = roles.find((r) => String(r.id) === f.roleId)?.name ?? "";
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Username *</Label>
          <Input placeholder="username" className="mt-1 bg-input border-border"
            value={f.username} onChange={(e) => setF((p) => ({ ...p, username: e.target.value }))} />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Nama Lengkap *</Label>
          <Input placeholder="Nama lengkap" className="mt-1 bg-input border-border"
            value={f.fullName} onChange={(e) => setF((p) => ({ ...p, fullName: e.target.value }))} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Email</Label>
          <Input placeholder="email@..." className="mt-1 bg-input border-border"
            value={f.email} onChange={(e) => setF((p) => ({ ...p, email: e.target.value }))} />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Telepon</Label>
          <Input placeholder="08xx" className="mt-1 bg-input border-border"
            value={f.phone} onChange={(e) => setF((p) => ({ ...p, phone: e.target.value }))} />
        </div>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Password *</Label>
        <div className="mt-1">
          <PasswordInput value={f.password} onChange={(v) => setF((p) => ({ ...p, password: v }))} placeholder="Min. 6 karakter" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Role *</Label>
          <Select value={f.roleId} onValueChange={(v) => setF((p) => ({ ...p, roleId: v, branchId: "", warehouseId: "" }))}>
            <SelectTrigger className="mt-1 bg-input border-border"><SelectValue placeholder="Pilih role" /></SelectTrigger>
            <SelectContent>
              {roles.map((r) => <SelectItem key={r.id} value={String(r.id)}>{roleLabels[r.name] ?? r.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Status</Label>
          <Select value={f.status} onValueChange={(v) => setF((p) => ({ ...p, status: v }))}>
            <SelectTrigger className="mt-1 bg-input border-border"><SelectValue /></SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <LocationFields
        f={f}
        setF={(patch) => setF((p) => ({ ...p, ...patch }))}
        branches={branches}
        warehouses={warehouses}
        roleName={selectedRoleName}
        lockedBranch={lockedBranch}
      />
    </div>
  );
}

function EditUserForm({ f, setF, roles, branches, warehouses, lockedBranch }: { f: EditForm; setF: React.Dispatch<React.SetStateAction<EditForm>>; roles: RoleOption[]; branches: Branch[]; warehouses: WarehouseOption[]; lockedBranch?: Branch | null }) {
  const selectedRoleName = roles.find((r) => String(r.id) === f.roleId)?.name ?? "";
  return (
    <div className="space-y-4">
      <div>
        <Label className="text-xs text-muted-foreground">Nama Lengkap *</Label>
        <Input placeholder="Nama lengkap" className="mt-1 bg-input border-border"
          value={f.fullName} onChange={(e) => setF((p) => ({ ...p, fullName: e.target.value }))} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Email</Label>
          <Input placeholder="email@..." className="mt-1 bg-input border-border"
            value={f.email} onChange={(e) => setF((p) => ({ ...p, email: e.target.value }))} />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Telepon</Label>
          <Input placeholder="08xx" className="mt-1 bg-input border-border"
            value={f.phone} onChange={(e) => setF((p) => ({ ...p, phone: e.target.value }))} />
        </div>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Password Baru</Label>
        <div className="mt-1">
          <PasswordInput value={f.password} onChange={(v) => setF((p) => ({ ...p, password: v }))} placeholder="Kosongkan jika tidak diubah" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Role *</Label>
          <Select value={f.roleId} onValueChange={(v) => setF((p) => ({ ...p, roleId: v, branchId: "", warehouseId: "" }))}>
            <SelectTrigger className="mt-1 bg-input border-border"><SelectValue placeholder="Pilih role" /></SelectTrigger>
            <SelectContent>
              {roles.map((r) => <SelectItem key={r.id} value={String(r.id)}>{roleLabels[r.name] ?? r.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Status</Label>
          <Select value={f.status} onValueChange={(v) => setF((p) => ({ ...p, status: v }))}>
            <SelectTrigger className="mt-1 bg-input border-border"><SelectValue /></SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <LocationFields
        f={f}
        setF={(patch) => setF((p) => ({ ...p, ...patch }))}
        branches={branches}
        warehouses={warehouses}
        roleName={selectedRoleName}
        lockedBranch={lockedBranch}
      />
    </div>
  );
}

const statusBadge = (s: string) => {
  const map: Record<string, string> = {
    ACTIVE: "bg-success/10 border-success/40 text-success",
    INACTIVE: "bg-muted border-border text-muted-foreground",
    PENDING: "bg-warning/10 border-warning/40 text-warning",
    SUSPENDED: "bg-destructive/10 border-destructive/40 text-destructive",
  };
  const labelMap: Record<string, string> = { ACTIVE: "AKTIF", INACTIVE: "NONAKTIF", PENDING: "PENDING", SUSPENDED: "SUSPENDED" };
  return <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${map[s] ?? "bg-muted border-border text-muted-foreground"}`}>{labelMap[s] ?? s}</span>;
};

export default function UsersPage() {
  const { toast } = useToast();
  const [data, setData] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [warehouses, setWarehouses] = useState<WarehouseOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [me, setMe] = useState<Me>({ role: "", branch: null });

  const [openCreate, setOpenCreate] = useState(false);
  const [createForm, setCreateForm] = useState<CreateForm>(emptyCreate);
  const [creating, setCreating] = useState(false);

  const [editTarget, setEditTarget] = useState<UserRow | null>(null);
  const [editForm, setEditForm] = useState<EditForm>(emptyEdit);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<UserRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isSuperAdmin = me.role === "SUPER_ADMIN_ISS";
  const isAdminCP = me.role === "ADMIN_CUSTOMER_PUSAT";
  const isAdminCabang = me.role === "ADMIN_CABANG";
  const canManageUsers = isSuperAdmin || isAdminCP || isAdminCabang;
  const lockedBranch = isAdminCabang ? me.branch : null;

  const fetchData = async () => {
    setLoading(true);
    try {
      setData(await apiFetch<UserRow[]>("/users"));
    } catch {
      toast({ title: "Error", description: "Gagal memuat data pengguna.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    apiFetch<Me>("/auth/me").then((m) => {
      setMe(m);
      // Jika ADMIN_CABANG, pre-fill branchId di form create
      if (m.role === "ADMIN_CABANG" && m.branch) {
        setCreateForm((p) => ({ ...p, branchId: String(m.branch!.id) }));
      }
    }).catch(() => {});
    fetchData();
    apiFetch<RoleOption[]>("/users/roles").then(setRoles).catch(() => {});
    apiFetch<Branch[]>("/branches").then(setBranches).catch(() => {});
    apiFetch<{ id: number; name: string; branch: { id: number } | null }[]>("/warehouses")
      .then((ws) => setWarehouses(ws.map((w) => ({ id: w.id, name: w.name, branchId: w.branch?.id ?? null }))))
      .catch(() => {});
  }, []);

  const handleCreate = async () => {
    if (!createForm.username.trim() || !createForm.fullName.trim() || !createForm.password || !createForm.roleId) return;
    setCreating(true);
    try {
      await apiFetch("/users", {
        method: "POST",
        body: JSON.stringify({
          username: createForm.username.trim(),
          fullName: createForm.fullName.trim(),
          email: createForm.email.trim() || undefined,
          phone: createForm.phone.trim() || undefined,
          password: createForm.password,
          roleId: Number(createForm.roleId),
          branchId: createForm.branchId ? Number(createForm.branchId) : null,
          warehouseId: createForm.warehouseId ? Number(createForm.warehouseId) : null,
          status: createForm.status,
        }),
      });
      setOpenCreate(false);
      setCreateForm(emptyCreate);
      await fetchData();
      toast({ title: "Berhasil", description: `Pengguna "${createForm.fullName}" berhasil ditambahkan.` });
    } catch (e: any) {
      const msg = e?.message === "USERNAME_TAKEN" ? "Username sudah digunakan."
        : e?.message === "ADMIN_CUSTOMER_PUSAT_EXISTS" ? "Customer ini sudah memiliki Admin Customer Pusat."
        : "Gagal menyimpan pengguna.";
      toast({ title: "Gagal", description: msg, variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (u: UserRow) => {
    setEditTarget(u);
    setEditForm({
      fullName: u.fullName,
      email: u.email,
      phone: u.phone,
      password: "",
      roleId: String(u.roleId),
      branchId: u.branchId ? String(u.branchId) : "",
      warehouseId: u.warehouseId ? String(u.warehouseId) : "",
      status: u.status,
    });
  };

  const handleSaveEdit = async () => {
    if (!editTarget || !editForm.fullName.trim() || !editForm.roleId) return;
    setSaving(true);
    try {
      await apiFetch(`/users/${editTarget.id}`, {
        method: "PUT",
        body: JSON.stringify({
          fullName: editForm.fullName.trim(),
          email: editForm.email.trim() || undefined,
          phone: editForm.phone.trim() || undefined,
          password: editForm.password || undefined,
          roleId: Number(editForm.roleId),
          branchId: editForm.branchId ? Number(editForm.branchId) : null,
          warehouseId: editForm.warehouseId ? Number(editForm.warehouseId) : null,
          status: editForm.status,
        }),
      });
      setEditTarget(null);
      await fetchData();
      toast({ title: "Berhasil", description: `Pengguna "${editForm.fullName}" berhasil diperbarui.` });
    } catch (e: any) {
      const msg = e?.message === "ADMIN_CUSTOMER_PUSAT_EXISTS" ? "Customer ini sudah memiliki Admin Customer Pusat."
        : "Gagal menyimpan perubahan.";
      toast({ title: "Gagal", description: msg, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/users/${deleteTarget.id}`, { method: "DELETE" });
      const deleted = deleteTarget;
      setDeleteTarget(null);
      await fetchData();
      toast({ title: "Berhasil", description: `Pengguna "${deleted.fullName}" berhasil dihapus.` });
    } catch (e: any) {
      toast({
        title: "Tidak bisa dihapus",
        description: e?.message === "CANNOT_DELETE_SELF" ? "Tidak bisa menghapus akun sendiri." : "Gagal menghapus pengguna.",
        variant: "destructive",
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const canCreate = canManageUsers && createForm.username.trim().length >= 3 && createForm.fullName.trim().length > 0 && createForm.password.length >= 6 && !!createForm.roleId;

  return (
    <div>
      <PageHeader title="PENGGUNA" description="Manajemen pengguna dan penetapan peran">
        {canManageUsers && (
          <Sheet open={openCreate} onOpenChange={(v) => { setOpenCreate(v); if (!v) setCreateForm({ ...emptyCreate, branchId: lockedBranch ? String(lockedBranch.id) : "" }); }}>
            <SheetTrigger asChild>
              <Button size="sm" className="gap-1.5"><Plus className="w-3.5 h-3.5" />Tambah Pengguna</Button>
            </SheetTrigger>
            <SheetContent className="bg-card border-border w-[440px]">
              <SheetHeader><SheetTitle className="text-foreground font-mono">TAMBAH PENGGUNA</SheetTitle></SheetHeader>
              <div className="mt-6">
                <CreateUserForm f={createForm} setF={setCreateForm} roles={roles} branches={branches} warehouses={warehouses} lockedBranch={lockedBranch} />
                <Button className="w-full mt-6" onClick={handleCreate} disabled={creating || !canCreate}>
                  {creating ? "Menyimpan..." : "Simpan Pengguna"}
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        )}
      </PageHeader>

      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat...</p>
      ) : (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/20 text-muted-foreground">
                <tr className="h-10">
                  <th className="px-4 text-left font-mono text-xs">NAMA</th>
                  <th className="px-4 text-left font-mono text-xs">USERNAME</th>
                  <th className="px-4 text-left font-mono text-xs">EMAIL</th>
                  <th className="px-4 text-left font-mono text-xs">ROLE</th>
                  <th className="px-4 text-left font-mono text-xs">CABANG</th>
                  <th className="px-4 text-left font-mono text-xs">STATUS</th>
                  {canManageUsers && <th className="px-4 text-left font-mono text-xs">AKSI</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.map((u) => (
                  <tr key={u.id} className="h-12 hover:bg-muted/20 transition-colors">
                    <td className="px-4 text-foreground font-medium">{u.fullName}</td>
                    <td className="px-4 font-mono text-xs text-muted-foreground">{u.username}</td>
                    <td className="px-4 font-mono text-xs text-muted-foreground">{u.email || "—"}</td>
                    <td className="px-4">
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border bg-primary/10 border-primary/30 text-primary whitespace-nowrap">
                        {roleLabels[u.role] ?? u.role}
                      </span>
                    </td>
                    <td className="px-4 text-xs text-muted-foreground">{u.branch?.name ?? "—"}</td>
                    <td className="px-4">{statusBadge(u.status)}</td>
                    {canManageUsers && (
                      <td className="px-4">
                        <div className="flex gap-1">
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground" onClick={() => openEdit(u)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive" onClick={() => setDeleteTarget(u)}>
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
        <SheetContent className="bg-card border-border w-[440px]">
          <SheetHeader>
            <SheetTitle className="text-foreground font-mono">EDIT PENGGUNA</SheetTitle>
            {editTarget && <p className="text-xs text-muted-foreground font-mono">@{editTarget.username}</p>}
          </SheetHeader>
          <div className="mt-6">
            <EditUserForm f={editForm} setF={setEditForm} roles={roles} branches={branches} warehouses={warehouses} lockedBranch={lockedBranch} />
            <Button className="w-full mt-6" onClick={handleSaveEdit} disabled={saving || !editForm.fullName.trim() || !editForm.roleId}>
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Delete Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(null); }}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">Hapus Pengguna?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-semibold text-foreground">"{deleteTarget?.fullName}"</span> akan dihapus permanen dan tidak bisa masuk lagi.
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
