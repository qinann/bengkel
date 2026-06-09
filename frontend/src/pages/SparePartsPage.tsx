import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { StockBadge } from "@/components/StockBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { Plus, Search, Filter, Pencil, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";

type SparePartRow = {
  id: number;
  part_code: string;
  name: string;
  category: string;
  brand: string;
  price: number;
  purchase_price: number;
  stock_quantity: number;
  minimum_stock: number;
  maximum_stock: number;
  status: string;
  supplier: { id: number; name: string } | null;
};

export default function SparePartsPage() {
  const { toast } = useToast();

  const [myRole, setMyRole] = useState<string>("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [data, setData] = useState<SparePartRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);

  // Create state
  const [openCreate, setOpenCreate] = useState(false);
  const [formPartCode, setFormPartCode] = useState("");
  const [formCategory, setFormCategory] = useState("");
  const [formName, setFormName] = useState("");
  const [formBrand, setFormBrand] = useState("");
  const [formCompatibleFor, setFormCompatibleFor] = useState("");
  const [formMinStock, setFormMinStock] = useState(0);
  const [formMaxStock, setFormMaxStock] = useState(0);
  const [formSellPrice, setFormSellPrice] = useState(0);
  const [formPurchasePrice, setFormPurchasePrice] = useState(0);
  const [formInitialStock, setFormInitialStock] = useState(0);
  const [creating, setCreating] = useState(false);

  // Edit state
  const [editTarget, setEditTarget] = useState<SparePartRow | null>(null);
  const [editPartCode, setEditPartCode] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editName, setEditName] = useState("");
  const [editBrand, setEditBrand] = useState("");
  const [editMinStock, setEditMinStock] = useState(0);
  const [editMaxStock, setEditMaxStock] = useState(0);
  const [editSellPrice, setEditSellPrice] = useState(0);
  const [editPurchasePrice, setEditPurchasePrice] = useState(0);
  const [editStockQuantity, setEditStockQuantity] = useState(0);
  const [saving, setSaving] = useState(false);

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState<SparePartRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Stock-only edit (untuk role yang hanya edit stok)
  const [myWarehouses, setMyWarehouses] = useState<{ id: number; name: string }[]>([]);
  const [stockTarget, setStockTarget] = useState<SparePartRow | null>(null);
  const [stockWarehouseId, setStockWarehouseId] = useState<string>("");
  const [stockQty, setStockQty] = useState(0);
  const [savingStock, setSavingStock] = useState(false);

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (categoryFilter !== "all") params.set("category", categoryFilter);
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  }, [search, categoryFilter]);

  const isStockOnly = ["ADMIN_CUSTOMER_PUSAT", "ADMIN_GUDANG", "ADMIN_CABANG"].includes(myRole);

  useEffect(() => {
    apiFetch<{ role: string }>("/auth/me").then((me) => {
      setMyRole(me.role);
      // Ambil gudang milik user ini untuk form edit stok
      if (me.role === "ADMIN_CUSTOMER_PUSAT" || me.role === "ADMIN_GUDANG" || me.role === "ADMIN_CABANG") {
        apiFetch<{ id: number; name: string }[]>("/warehouses").then(setMyWarehouses).catch(() => {});
      }
    }).catch(() => {});
    apiFetch<{ id: number; name: string }[]>("/spare-part-categories")
      .then((rows) => setCategories(rows.map((r) => r.name).sort((a, b) => a.localeCompare(b, "id"))))
      .catch(() => {});
  }, []);

  const fetchParts = async () => {
    setLoading(true);
    try {
      const rows = await apiFetch<SparePartRow[]>(`/spare-parts${query}`);
      setData(rows);
    } catch {
      toast({ title: "Error", description: "Gagal memuat data suku cadang.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiFetch<SparePartRow[]>(`/spare-parts${query}`)
      .then((rows) => { if (!cancelled) setData(rows); })
      .catch(() => { if (!cancelled) toast({ title: "Error", description: "Gagal memuat data.", variant: "destructive" }); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [query]);

  const resetCreateForm = () => {
    setFormPartCode(""); setFormCategory(""); setFormName("");
    setFormBrand(""); setFormCompatibleFor("");
    setFormMinStock(0); setFormMaxStock(0); setFormSellPrice(0); setFormPurchasePrice(0); setFormInitialStock(0);
  };

  const handleCreate = async () => {
    const part_code = formPartCode.trim();
    const category = formCategory.trim();
    const name = formName.trim();
    if (!part_code || !category || !name) return;

    setCreating(true);
    try {
      await apiFetch<SparePartRow>("/spare-parts", {
        method: "POST",
        body: JSON.stringify({
          part_code, category, name,
          brand: formBrand.trim() || undefined,
          compatible_for: formCompatibleFor.trim() || undefined,
          min_stock: Math.max(0, Math.floor(formMinStock || 0)),
          max_stock: Math.max(0, Math.floor(formMaxStock || 0)),
          sell_price: Math.max(0, Math.floor(formSellPrice || 0)),
          purchase_price: Math.max(0, Math.floor(formPurchasePrice || 0)),
          initial_stock: Math.max(0, Math.floor(formInitialStock || 0)),
        }),
      });
      resetCreateForm();
      setOpenCreate(false);
      await fetchParts();
      toast({ title: "Berhasil", description: `Suku cadang "${name}" berhasil ditambahkan.` });
    } catch {
      toast({ title: "Gagal", description: "Gagal menambahkan suku cadang.", variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (part: SparePartRow) => {
    setEditTarget(part);
    setEditPartCode(part.part_code);
    setEditCategory(part.category);
    setEditName(part.name);
    setEditBrand(part.brand);
    setEditMinStock(part.minimum_stock);
    setEditMaxStock(part.maximum_stock);
    setEditSellPrice(part.price);
    setEditPurchasePrice(part.purchase_price);
    setEditStockQuantity(part.stock_quantity);
  };

  const handleSaveEdit = async () => {
    if (!editTarget) return;
    const name = editName.trim();
    const part_code = editPartCode.trim();
    const category = editCategory.trim();
    if (!name || !part_code || !category) return;

    setSaving(true);
    try {
      await apiFetch(`/spare-parts/${editTarget.id}`, {
        method: "PUT",
        body: JSON.stringify({
          part_code, name, category,
          brand: editBrand.trim() || undefined,
          min_stock: Math.max(0, Math.floor(editMinStock || 0)),
          max_stock: Math.max(0, Math.floor(editMaxStock || 0)),
          sell_price: Math.max(0, Math.floor(editSellPrice || 0)),
          purchase_price: Math.max(0, Math.floor(editPurchasePrice || 0)),
          stock_quantity: Math.max(0, Math.floor(editStockQuantity || 0)),
        }),
      });
      setEditTarget(null);
      await fetchParts();
      toast({ title: "Berhasil", description: `Suku cadang "${name}" berhasil diperbarui.` });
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
      await apiFetch(`/spare-parts/${deleteTarget.id}`, { method: "DELETE" });
      const deleted = deleteTarget;
      setDeleteTarget(null);
      await fetchParts();
      toast({ title: "Berhasil", description: `Suku cadang "${deleted.name}" berhasil dihapus.` });
    } catch {
      toast({ title: "Gagal", description: "Gagal menghapus suku cadang.", variant: "destructive" });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveStock = async () => {
    if (!stockTarget || !stockWarehouseId) return;
    setSavingStock(true);
    try {
      await apiFetch(`/spare-parts/${stockTarget.id}/stock`, {
        method: "PUT",
        body: JSON.stringify({
          warehouseId: Number(stockWarehouseId),
          quantity: Math.max(0, Math.floor(stockQty || 0)),
        }),
      });
      setStockTarget(null);
      await fetchParts();
      toast({ title: "Berhasil", description: `Stok "${stockTarget.name}" berhasil diperbarui.` });
    } catch {
      toast({ title: "Gagal", description: "Gagal menyimpan stok.", variant: "destructive" });
    } finally {
      setSavingStock(false);
    }
  };

  return (
    <div>
      <PageHeader title="SUKU CADANG" description={isStockOnly ? "Inventaris suku cadang di gudang dan cabang Anda" : "Kelola inventaris suku cadang di semua cabang"}>
        {!isStockOnly && (
        <Sheet open={openCreate} onOpenChange={(v) => { setOpenCreate(v); if (!v) resetCreateForm(); }}>
          <SheetTrigger asChild>
            <Button size="sm" className="gap-1.5">
              <Plus className="w-3.5 h-3.5" />
              Tambah
            </Button>
          </SheetTrigger>
          <SheetContent className="bg-card border-border w-[400px] sm:w-[540px]">
            <SheetHeader>
              <SheetTitle className="text-foreground font-mono">TAMBAH SUKU CADANG</SheetTitle>
            </SheetHeader>
            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Kode Part</Label>
                  <Input placeholder="cth. FO-001" className="mt-1 bg-input border-border"
                    value={formPartCode} onChange={(e) => setFormPartCode(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Kategori</Label>
                  <Select value={formCategory} onValueChange={setFormCategory}>
                    <SelectTrigger className="mt-1 bg-input border-border"><SelectValue placeholder="Pilih" /></SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Nama Suku Cadang</Label>
                <Input placeholder="Nama lengkap suku cadang" className="mt-1 bg-input border-border"
                  value={formName} onChange={(e) => setFormName(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Merek</Label>
                  <Input placeholder="Merek" className="mt-1 bg-input border-border"
                    value={formBrand} onChange={(e) => setFormBrand(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Tipe Kendaraan</Label>
                  <Input placeholder="cth. Toyota Avanza" className="mt-1 bg-input border-border"
                    value={formCompatibleFor} onChange={(e) => setFormCompatibleFor(e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Stok Min.</Label>
                  <Input type="number" placeholder="5" className="mt-1 bg-input border-border font-mono"
                    value={formMinStock} onChange={(e) => setFormMinStock(Number(e.target.value))} />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Stok Maks.</Label>
                  <Input type="number" placeholder="50" className="mt-1 bg-input border-border font-mono"
                    value={formMaxStock} onChange={(e) => setFormMaxStock(Number(e.target.value))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Harga Beli (Rp)</Label>
                  <Input type="number" placeholder="0" className="mt-1 bg-input border-border font-mono"
                    value={formPurchasePrice} onChange={(e) => setFormPurchasePrice(Number(e.target.value))} />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Harga Jual (Rp)</Label>
                  <Input type="number" placeholder="0" className="mt-1 bg-input border-border font-mono"
                    value={formSellPrice} onChange={(e) => setFormSellPrice(Number(e.target.value))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Stok Awal</Label>
                  <Input type="number" placeholder="0" className="mt-1 bg-input border-border font-mono"
                    value={formInitialStock} onChange={(e) => setFormInitialStock(Number(e.target.value))} />
                </div>
              </div>
              <Button className="w-full mt-4" onClick={handleCreate}
                disabled={creating || !formPartCode.trim() || !formCategory || !formName.trim()}>
                {creating ? "Menyimpan..." : "Simpan Suku Cadang"}
              </Button>
            </div>
          </SheetContent>
        </Sheet>
        )}
      </PageHeader>

      {/* Filter */}
      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Cari kode atau nama..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 bg-input border-border text-sm" />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[200px] h-9 bg-input border-border text-sm">
            <Filter className="w-3.5 h-3.5 mr-1.5" />
            <SelectValue placeholder="Kategori" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Kategori</SelectItem>
            {categories.map((cat) => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Tabel */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Kode</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Nama</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Kategori</th>
                <th className="text-left px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Merek</th>
                {!isStockOnly && <th className="text-right px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Harga Beli</th>}
                <th className="text-right px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Harga Jual</th>
                <th className="text-center px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Stok</th>
                <th className="text-right px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr className="h-12">
                  <td colSpan={7} className="px-4 py-3 text-sm text-muted-foreground">Memuat...</td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-sm text-muted-foreground text-center">Tidak ada data.</td>
                </tr>
              ) : (
                data.map((part) => (
                  <tr key={part.id} className="h-12 hover:bg-muted/20 transition-colors">
                    <td className="px-4 font-mono text-primary text-xs">{part.part_code}</td>
                    <td className="px-4 text-foreground">{part.name}</td>
                    <td className="px-4 text-muted-foreground text-xs">{part.category}</td>
                    <td className="px-4 text-muted-foreground text-xs">{part.brand}</td>
                    {!isStockOnly && <td className="px-4 text-right font-mono text-xs text-muted-foreground">Rp {part.purchase_price.toLocaleString("id-ID")}</td>}
                    <td className="px-4 text-right font-mono text-xs text-foreground">Rp {part.price.toLocaleString("id-ID")}</td>
                    <td className="px-4 text-center">
                      <StockBadge quantity={part.stock_quantity} minimum={part.minimum_stock} />
                    </td>
                    <td className="px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {isStockOnly ? (
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                            onClick={() => {
                              setStockTarget(part);
                              setStockQty(part.stock_quantity);
                              setStockWarehouseId(myWarehouses.length === 1 ? String(myWarehouses[0].id) : "");
                            }}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                        ) : (
                          <>
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                              onClick={() => openEdit(part)}>
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                              onClick={() => setDeleteTarget(part)}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-border">
          <span className="text-xs text-muted-foreground font-mono">{data.length} DATA</span>
        </div>
      </motion.div>

      {/* Edit Sheet */}
      <Sheet open={!!editTarget} onOpenChange={(v) => { if (!v) setEditTarget(null); }}>
        <SheetContent className="bg-card border-border w-[400px] sm:w-[540px]">
          <SheetHeader>
            <SheetTitle className="text-foreground font-mono">EDIT SUKU CADANG</SheetTitle>
          </SheetHeader>
          <div className="mt-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground">Kode Part</Label>
                <Input placeholder="cth. FO-001" className="mt-1 bg-input border-border"
                  value={editPartCode} onChange={(e) => setEditPartCode(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Kategori</Label>
                <Select value={editCategory} onValueChange={setEditCategory}>
                  <SelectTrigger className="mt-1 bg-input border-border"><SelectValue placeholder="Pilih" /></SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Nama Suku Cadang</Label>
              <Input placeholder="Nama lengkap suku cadang" className="mt-1 bg-input border-border"
                value={editName} onChange={(e) => setEditName(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Merek</Label>
              <Input placeholder="Merek" className="mt-1 bg-input border-border"
                value={editBrand} onChange={(e) => setEditBrand(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground">Stok Min.</Label>
                <Input type="number" className="mt-1 bg-input border-border font-mono"
                  value={editMinStock} onChange={(e) => setEditMinStock(Number(e.target.value))} />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Stok Maks.</Label>
                <Input type="number" className="mt-1 bg-input border-border font-mono"
                  value={editMaxStock} onChange={(e) => setEditMaxStock(Number(e.target.value))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground">Harga Beli (Rp)</Label>
                <Input type="number" className="mt-1 bg-input border-border font-mono"
                  value={editPurchasePrice} onChange={(e) => setEditPurchasePrice(Number(e.target.value))} />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Harga Jual (Rp)</Label>
                <Input type="number" className="mt-1 bg-input border-border font-mono"
                  value={editSellPrice} onChange={(e) => setEditSellPrice(Number(e.target.value))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground">Jumlah Stok</Label>
                <Input type="number" className="mt-1 bg-input border-border font-mono"
                  value={editStockQuantity} onChange={(e) => setEditStockQuantity(Number(e.target.value))} />
              </div>
            </div>
            <Button className="w-full mt-4" onClick={handleSaveEdit}
              disabled={saving || !editPartCode.trim() || !editCategory || !editName.trim()}>
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Stock-only Edit Sheet */}
      <Sheet open={!!stockTarget} onOpenChange={(v) => { if (!v) setStockTarget(null); }}>
        <SheetContent className="bg-card border-border w-[360px]">
          <SheetHeader>
            <SheetTitle className="text-foreground font-mono">EDIT STOK</SheetTitle>
            {stockTarget && <p className="text-xs text-muted-foreground">{stockTarget.part_code} — {stockTarget.name}</p>}
          </SheetHeader>
          <div className="mt-6 space-y-4">
            {myWarehouses.length === 0 ? (
              <p className="text-sm text-muted-foreground">Tidak ada gudang yang terhubung ke akun Anda.</p>
            ) : (
              <>
                {myWarehouses.length > 1 && (
                  <div>
                    <Label className="text-xs text-muted-foreground">Gudang</Label>
                    <Select value={stockWarehouseId} onValueChange={(v) => { setStockWarehouseId(v); setStockQty(0); }}>
                      <SelectTrigger className="mt-1 bg-input border-border"><SelectValue placeholder="Pilih gudang" /></SelectTrigger>
                      <SelectContent>
                        {myWarehouses.map((w) => <SelectItem key={w.id} value={String(w.id)}>{w.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {myWarehouses.length === 1 && (
                  <p className="text-xs text-muted-foreground">Gudang: <span className="text-foreground font-medium">{myWarehouses[0].name}</span></p>
                )}
                <div>
                  <Label className="text-xs text-muted-foreground">Jumlah Stok</Label>
                  <Input type="number" className="mt-1 bg-input border-border font-mono text-lg"
                    value={stockQty} onChange={(e) => setStockQty(Number(e.target.value))} min={0} />
                </div>
                <Button className="w-full" onClick={handleSaveStock}
                  disabled={savingStock || !stockWarehouseId}>
                  {savingStock ? "Menyimpan..." : "Simpan Stok"}
                </Button>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Delete Confirm Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(null); }}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">Hapus Suku Cadang?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-semibold text-foreground">"{deleteTarget?.name}"</span> akan dihapus permanen beserta data stoknya.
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
