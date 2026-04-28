import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { StockBadge } from "@/components/StockBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Plus, Search, Filter } from "lucide-react";
import { SPARE_PART_CATEGORIES } from "@/lib/constants";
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
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [data, setData] = useState<SparePartRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [openCreate, setOpenCreate] = useState(false);
  const [formPartCode, setFormPartCode] = useState("");
  const [formCategory, setFormCategory] = useState("");
  const [formName, setFormName] = useState("");
  const [formBrand, setFormBrand] = useState("");
  const [formCompatibleFor, setFormCompatibleFor] = useState("");
  const [formMinStock, setFormMinStock] = useState(0);
  const [formMaxStock, setFormMaxStock] = useState(0);
  const [formSellPrice, setFormSellPrice] = useState(0);
  const [creating, setCreating] = useState(false);

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (categoryFilter !== "all") params.set("category", categoryFilter);
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  }, [search, categoryFilter]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    apiFetch<SparePartRow[]>(`/spare-parts${query}`)
      .then((rows) => {
        if (cancelled) return;
        setData(rows);
      })
      .catch(() => {
        if (cancelled) return;
        setError("Gagal memuat data suku cadang.");
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query]);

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
          part_code,
          category,
          name,
          brand: formBrand.trim() || undefined,
          compatible_for: formCompatibleFor.trim() || undefined,
          min_stock: Math.max(0, Math.floor(formMinStock || 0)),
          max_stock: Math.max(0, Math.floor(formMaxStock || 0)),
          sell_price: Math.max(0, Math.floor(formSellPrice || 0)),
        }),
      });

      setFormPartCode("");
      setFormCategory("");
      setFormName("");
      setFormBrand("");
      setFormCompatibleFor("");
      setFormMinStock(0);
      setFormMaxStock(0);
      setFormSellPrice(0);
      setOpenCreate(false);

      const rows = await apiFetch<SparePartRow[]>(`/spare-parts${query}`);
      setData(rows);
    } catch {
      setError("Gagal menambahkan suku cadang.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <PageHeader title="SUKU CADANG" description="Kelola inventaris suku cadang di semua cabang">
        <Sheet open={openCreate} onOpenChange={setOpenCreate}>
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
                  <Input
                    placeholder="cth. FO-001"
                    className="mt-1 bg-input border-border"
                    value={formPartCode}
                    onChange={(e) => setFormPartCode(e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Kategori</Label>
                  <Select value={formCategory} onValueChange={setFormCategory}>
                    <SelectTrigger className="mt-1 bg-input border-border">
                      <SelectValue placeholder="Pilih" />
                    </SelectTrigger>
                    <SelectContent>
                      {SPARE_PART_CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Nama Suku Cadang</Label>
                <Input
                  placeholder="Nama lengkap suku cadang"
                  className="mt-1 bg-input border-border"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Merek</Label>
                  <Input
                    placeholder="Merek"
                    className="mt-1 bg-input border-border"
                    value={formBrand}
                    onChange={(e) => setFormBrand(e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Tipe Kendaraan</Label>
                  <Input
                    placeholder="cth. Toyota Avanza"
                    className="mt-1 bg-input border-border"
                    value={formCompatibleFor}
                    onChange={(e) => setFormCompatibleFor(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Stok Min.</Label>
                  <Input
                    type="number"
                    placeholder="5"
                    className="mt-1 bg-input border-border font-mono"
                    value={formMinStock}
                    onChange={(e) => setFormMinStock(Number(e.target.value))}
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Stok Maks.</Label>
                  <Input
                    type="number"
                    placeholder="50"
                    className="mt-1 bg-input border-border font-mono"
                    value={formMaxStock}
                    onChange={(e) => setFormMaxStock(Number(e.target.value))}
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Harga (Rp)</Label>
                  <Input
                    type="number"
                    placeholder="0"
                    className="mt-1 bg-input border-border font-mono"
                    value={formSellPrice}
                    onChange={(e) => setFormSellPrice(Number(e.target.value))}
                  />
                </div>
              </div>
              <Button className="w-full mt-4" onClick={handleCreate} disabled={creating}>
                Simpan Suku Cadang
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </PageHeader>

      {/* Filter */}
      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cari kode atau nama..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 bg-input border-border text-sm"
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[200px] h-9 bg-input border-border text-sm">
            <Filter className="w-3.5 h-3.5 mr-1.5" />
            <SelectValue placeholder="Kategori" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Kategori</SelectItem>
            {SPARE_PART_CATEGORIES.map((cat) => (
              <SelectItem key={cat} value={cat}>{cat}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {error && <p className="text-sm text-destructive mb-4">{error}</p>}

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
                <th className="text-right px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Harga</th>
                <th className="text-center px-4 py-3 text-xs font-mono uppercase tracking-wider text-muted-foreground">Stok</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr className="h-12">
                  <td colSpan={6} className="px-4 py-3 text-sm text-muted-foreground">
                    Memuat...
                  </td>
                </tr>
              ) : (
                data.map((part) => (
                <tr key={part.id} className="h-12 hover:bg-muted/20 transition-colors cursor-pointer">
                  <td className="px-4 font-mono text-primary text-xs">{part.part_code}</td>
                  <td className="px-4 text-foreground">{part.name}</td>
                  <td className="px-4 text-muted-foreground text-xs">{part.category}</td>
                  <td className="px-4 text-muted-foreground text-xs">{part.brand}</td>
                  <td className="px-4 text-right font-mono text-xs text-foreground">Rp {part.price.toLocaleString("id-ID")}</td>
                  <td className="px-4 text-center">
                    <StockBadge quantity={part.stock_quantity} minimum={part.minimum_stock} />
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t border-border">
          <span className="text-xs text-muted-foreground font-mono">{data.length} DATA</span>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" className="h-7 text-xs font-mono text-muted-foreground">PREV</Button>
            <Button variant="ghost" size="sm" className="h-7 text-xs font-mono bg-primary/10 text-primary">1</Button>
            <Button variant="ghost" size="sm" className="h-7 text-xs font-mono text-muted-foreground">NEXT</Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
