import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/use-toast";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";

type Category = {
  id: number;
  name: string;
  spare_parts_count: number;
};

export default function SparePartCategoriesPage() {
  const { toast } = useToast();

  const [data, setData] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);

  // Create state
  const [openCreate, setOpenCreate] = useState(false);
  const [formName, setFormName] = useState("");
  const [creating, setCreating] = useState(false);

  // Edit state
  const [editTarget, setEditTarget] = useState<Category | null>(null);
  const [editName, setEditName] = useState("");
  const [saving, setSaving] = useState(false);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const rows = await apiFetch<Category[]>("/spare-part-categories");
      setData(rows);
    } catch {
      toast({ title: "Error", description: "Gagal memuat data kategori.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreate = async () => {
    const name = formName.trim();
    if (!name) return;
    setCreating(true);
    try {
      await apiFetch("/spare-part-categories", { method: "POST", body: JSON.stringify({ name }) });
      setFormName("");
      setOpenCreate(false);
      await fetchData();
      toast({ title: "Berhasil", description: `Kategori "${name}" berhasil ditambahkan.` });
    } catch (e: any) {
      const isDuplicate = e?.message === "DUPLICATE_NAME" || e?.status === 409;
      toast({
        title: "Gagal",
        description: isDuplicate ? `Kategori "${name}" sudah ada.` : "Gagal menyimpan kategori.",
        variant: "destructive",
      });
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (cat: Category) => {
    setEditTarget(cat);
    setEditName(cat.name);
  };

  const handleSaveEdit = async () => {
    if (!editTarget) return;
    const name = editName.trim();
    if (!name) return;
    setSaving(true);
    try {
      await apiFetch(`/spare-part-categories/${editTarget.id}`, { method: "PUT", body: JSON.stringify({ name }) });
      setEditTarget(null);
      await fetchData();
      toast({ title: "Berhasil", description: `Kategori berhasil diubah menjadi "${name}".` });
    } catch (e: any) {
      const isDuplicate = e?.message === "DUPLICATE_NAME" || e?.status === 409;
      toast({
        title: "Gagal",
        description: isDuplicate ? `Kategori "${name}" sudah ada.` : "Gagal menyimpan perubahan.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/spare-part-categories/${deleteTarget.id}`, { method: "DELETE" });
      const deleted = deleteTarget;
      setDeleteTarget(null);
      await fetchData();
      toast({ title: "Berhasil", description: `Kategori "${deleted.name}" berhasil dihapus.` });
    } catch (e: any) {
      const hasItems = e?.message === "CATEGORY_HAS_SPARE_PARTS" || e?.status === 409;
      toast({
        title: "Tidak bisa dihapus",
        description: hasItems
          ? `Kategori "${deleteTarget.name}" masih dipakai oleh suku cadang.`
          : "Gagal menghapus kategori.",
        variant: "destructive",
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader title="KATEGORI SUKU CADANG" description="Kelola daftar kategori untuk suku cadang">
        <Sheet open={openCreate} onOpenChange={(v) => { setOpenCreate(v); if (!v) setFormName(""); }}>
          <SheetTrigger asChild>
            <Button size="sm" className="gap-1.5">
              <Plus className="w-3.5 h-3.5" />
              Tambah Kategori
            </Button>
          </SheetTrigger>
          <SheetContent className="bg-card border-border w-[380px]">
            <SheetHeader>
              <SheetTitle className="text-foreground font-mono">TAMBAH KATEGORI</SheetTitle>
            </SheetHeader>
            <div className="mt-6 space-y-4">
              <div>
                <Label className="text-xs text-muted-foreground">Nama Kategori</Label>
                <Input
                  placeholder="cth. Filter Oli"
                  className="mt-1 bg-input border-border"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                  autoFocus
                />
              </div>
              <Button className="w-full" onClick={handleCreate} disabled={creating || !formName.trim()}>
                {creating ? "Menyimpan..." : "Simpan Kategori"}
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </PageHeader>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground w-12">#</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Nama Kategori</th>
                <th className="text-center px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Jumlah Suku Cadang</th>
                <th className="text-right px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-sm text-muted-foreground">Memuat...</td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-sm text-muted-foreground text-center">Belum ada kategori.</td>
                </tr>
              ) : (
                data.map((cat, i) => (
                  <tr key={cat.id} className="h-12 hover:bg-muted/20 transition-colors">
                    <td className="px-4 text-muted-foreground text-xs font-mono">{i + 1}</td>
                    <td className="px-4 text-foreground font-medium">{cat.name}</td>
                    <td className="px-4 text-center">
                      <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-mono bg-primary/10 text-primary">
                        {cat.spare_parts_count}
                      </span>
                    </td>
                    <td className="px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                          onClick={() => openEdit(cat)}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteTarget(cat)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-border">
          <span className="text-xs text-muted-foreground font-mono">{data.length} KATEGORI</span>
        </div>
      </motion.div>

      {/* Edit Sheet */}
      <Sheet open={!!editTarget} onOpenChange={(v) => { if (!v) setEditTarget(null); }}>
        <SheetContent className="bg-card border-border w-[380px]">
          <SheetHeader>
            <SheetTitle className="text-foreground font-mono">EDIT KATEGORI</SheetTitle>
          </SheetHeader>
          <div className="mt-6 space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">Nama Kategori</Label>
              <Input
                placeholder="Nama kategori"
                className="mt-1 bg-input border-border"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSaveEdit()}
                autoFocus
              />
            </div>
            <Button className="w-full" onClick={handleSaveEdit} disabled={saving || !editName.trim()}>
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Delete Confirm Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(null); }}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">Hapus Kategori?</AlertDialogTitle>
            <AlertDialogDescription>
              Kategori <span className="font-semibold text-foreground">"{deleteTarget?.name}"</span> akan dihapus permanen.
              Kategori yang masih memiliki suku cadang tidak bisa dihapus.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-muted border-border">Batal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
