import { useState, useEffect, useMemo } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/hooks/useAuth";

type SparePart = {
  id: number;
  part_code: string;
  name: string;
  price: number;
  purchase_price: number;
};

type Branch = {
  id: number;
  name: string;
};

type Warehouse = {
  id: number;
  name: string;
};

type PrItem = {
  sparePartId: number;
  sparePartName: string;
  partCode: string;
  quantity: number;
  unitPrice: number;
};

export default function CreatePurchaseRequestPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const isAdminCabang = user?.role === "ADMIN_CABANG";
  const isAdminGudang = user?.role === "ADMIN_GUDANG";
  const isLockedBranch = isAdminCabang || isAdminGudang;

  const [branchId, setBranchId] = useState<string>("");
  const [warehouseId, setWarehouseId] = useState<string>("");
  const [reason, setReason] = useState("");
  const [priority, setPriority] = useState<"URGENT" | "HIGH" | "NORMAL" | "LOW">("NORMAL");
  const [estimatedCost, setEstimatedCost] = useState<number>(0);

  const [branches, setBranches] = useState<Branch[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [availableSpareParts, setAvailableSpareParts] = useState<SparePart[]>([]);

  const [selectedSparePartId, setSelectedSparePartId] = useState<string>("");
  const [itemQuantity, setItemQuantity] = useState<number>(1);
  const [itemPrice, setItemPrice] = useState<number>(0);
  const [prItems, setPrItems] = useState<PrItem[]>([]);

  const [loadingData, setLoadingData] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchData() {
      try {
        const [branchesRes, sparePartsRes] = await Promise.all([
          apiFetch<Branch[]>("/branches"),
          apiFetch<SparePart[]>("/spare-parts"),
        ]);
        setBranches(branchesRes);
        setAvailableSpareParts(sparePartsRes);
      } catch (err) {
        setError("Gagal memuat data master.");
        console.error(err);
      } finally {
        setLoadingData(false);
      }
    }
    fetchData();
  }, []);

  // Auto-fill branch for ADMIN_CABANG and ADMIN_GUDANG
  useEffect(() => {
    if (isLockedBranch && user?.branch) {
      setBranchId(String(user.branch.id));
    }
  }, [isLockedBranch, user?.branch?.id]);

  useEffect(() => {
    if (branchId) {
      apiFetch<Warehouse[]>(`/warehouses?branchId=${branchId}`)
        .then(setWarehouses)
        .catch(console.error);
    } else {
      setWarehouses([]);
    }
    setWarehouseId(isAdminGudang && user?.warehouseId ? String(user.warehouseId) : "");
  }, [branchId, isAdminGudang, user?.warehouseId]);

  // ADMIN_CABANG: auto-select if only 1 warehouse in their branch
  useEffect(() => {
    if (isAdminCabang && warehouses.length === 1) {
      setWarehouseId(String(warehouses[0].id));
    }
  }, [isAdminCabang, warehouses]);

  const selectedSparePart = useMemo(() => {
    return availableSpareParts.find((sp) => String(sp.id) === selectedSparePartId);
  }, [selectedSparePartId, availableSpareParts]);

  useEffect(() => {
    setItemPrice(selectedSparePart?.price ?? 0);
  }, [selectedSparePart?.id]);

  const handleAddItem = () => {
    if (!selectedSparePart || itemQuantity <= 0) {
      toast({
        title: "Error",
        description: "Pilih suku cadang dan kuantitas yang valid.",
        variant: "destructive",
      });
      return;
    }

    const existingItemIndex = prItems.findIndex((item) => item.sparePartId === selectedSparePart.id);

    if (existingItemIndex > -1) {
      const updatedItems = [...prItems];
      updatedItems[existingItemIndex] = {
        ...updatedItems[existingItemIndex],
        quantity: updatedItems[existingItemIndex].quantity + itemQuantity,
        unitPrice: itemPrice,
      };
      setPrItems(updatedItems);
    } else {
      setPrItems([
        ...prItems,
        {
          sparePartId: selectedSparePart.id,
          sparePartName: selectedSparePart.name,
          partCode: selectedSparePart.part_code,
          quantity: itemQuantity,
          unitPrice: itemPrice,
        },
      ]);
    }

    setSelectedSparePartId("");
    setItemQuantity(1);
    setItemPrice(0);
  };

  const handleRemoveItem = (index: number) => {
    setPrItems(prItems.filter((_, i) => i !== index));
  };

  const calculatedEstimatedCost = useMemo(() => {
    return prItems.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);
  }, [prItems]);

  useEffect(() => {
    setEstimatedCost(calculatedEstimatedCost);
  }, [calculatedEstimatedCost]);

  const handleSubmit = async (status: "DRAFT" | "SUBMITTED") => {
    if (!branchId || !warehouseId) {
      toast({
        title: "Error",
        description: "Cabang dan Gudang harus diisi.",
        variant: "destructive",
      });
      return;
    }

    if (prItems.length === 0) {
      toast({
        title: "Error",
        description: "Minimal harus ada 1 item dalam Purchase Request.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        branchId: Number(branchId),
        warehouseId: Number(warehouseId),
        reason: reason.trim() || undefined,
        priority,
        estimatedCost,
        status,
        items: prItems.map((item) => ({
          sparePartId: item.sparePartId,
          quantity: item.quantity,
        })),
      };

      await apiFetch("/purchase-requests", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (status === "SUBMITTED") {
        toast({ title: "Sukses", description: "Purchase Request berhasil diajukan." });
      } else {
        toast({ title: "Sukses", description: "Purchase Request berhasil disimpan sebagai draft." });
      }

      navigate("/admin/purchase-requests");
    } catch (err) {
      toast({
        title: "Error",
        description: "Gagal menyimpan Purchase Request.",
        variant: "destructive",
      });
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="BUAT PURCHASE REQUEST BARU"
        description="Ajukan permintaan pembelian suku cadang"
      />

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div className="rounded-xl border border-border bg-card p-6 space-y-6">
          <h3 className="text-lg font-semibold">Informasi Purchase Request</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="branchId">Cabang *</Label>
              {isLockedBranch ? (
                <p className="mt-1 text-sm text-foreground px-3 py-2 bg-muted/30 rounded-md border border-border">
                  {user?.branch?.name ?? "—"}
                </p>
              ) : (
                <Select value={branchId} onValueChange={setBranchId}>
                  <SelectTrigger id="branchId">
                    <SelectValue placeholder="Pilih Cabang" />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div>
              <Label htmlFor="warehouseId">Gudang *</Label>
              {isAdminGudang ? (
                <p className="mt-1 text-sm text-foreground px-3 py-2 bg-muted/30 rounded-md border border-border">
                  {user?.warehouse?.name ?? "—"}
                </p>
              ) : (
                <Select value={warehouseId} onValueChange={setWarehouseId} disabled={!branchId}>
                  <SelectTrigger id="warehouseId">
                    <SelectValue placeholder="Pilih Gudang" />
                  </SelectTrigger>
                  <SelectContent>
                    {warehouses.map((w) => (
                      <SelectItem key={w.id} value={String(w.id)}>
                        {w.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div>
              <Label htmlFor="priority">Prioritas</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as typeof priority)}>
                <SelectTrigger id="priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="URGENT">Urgent</SelectItem>
                  <SelectItem value="HIGH">High</SelectItem>
                  <SelectItem value="NORMAL">Normal</SelectItem>
                  <SelectItem value="LOW">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="estimatedCost">Estimasi Biaya (Rp)</Label>
              <p className="mt-1 text-sm text-foreground px-3 py-2 bg-muted/30 rounded-md border border-border font-mono">
                Rp {estimatedCost.toLocaleString("id-ID")}
              </p>
            </div>

          </div>

          <div>
            <Label htmlFor="reason">Alasan / Keterangan</Label>
            <Input
              id="reason"
              placeholder="Jelaskan alasan permintaan pembelian..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 space-y-6">
          <h3 className="text-lg font-semibold">Item Purchase Request</h3>

          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1 w-full">
              <Label htmlFor="sparePartId">Suku Cadang</Label>
              <Select value={selectedSparePartId} onValueChange={setSelectedSparePartId}>
                <SelectTrigger id="sparePartId">
                  <SelectValue placeholder="Pilih Suku Cadang" />
                </SelectTrigger>
                <SelectContent>
                  {availableSpareParts.map((sp) => (
                    <SelectItem key={sp.id} value={String(sp.id)}>
                      {sp.part_code} - {sp.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="w-full md:w-28">
              <Label htmlFor="quantity">Kuantitas</Label>
              <Input
                id="quantity"
                type="number"
                min={1}
                value={itemQuantity}
                onChange={(e) => setItemQuantity(Number(e.target.value))}
              />
            </div>

            <div className="w-full md:w-36">
              <Label>Harga Satuan (Rp)</Label>
              <p className="mt-1 text-sm text-foreground px-3 py-2 bg-muted/30 rounded-md border border-border font-mono">
                {itemPrice.toLocaleString("id-ID")}
              </p>
            </div>

            <Button onClick={handleAddItem} disabled={!selectedSparePartId}>
              <Plus className="w-4 h-4 mr-2" />
              Tambah
            </Button>
          </div>

          {prItems.length > 0 ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode Part</TableHead>
                    <TableHead>Nama Suku Cadang</TableHead>
                    <TableHead className="text-center">Qty</TableHead>
                    <TableHead className="text-right">Harga Satuan (Rp)</TableHead>
                    <TableHead className="text-right">Subtotal (Rp)</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {prItems.map((item, index) => (
                    <TableRow key={item.sparePartId}>
                      <TableCell className="font-mono text-xs">{item.partCode}</TableCell>
                      <TableCell>{item.sparePartName}</TableCell>
                      <TableCell className="text-center">{item.quantity}</TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {item.unitPrice.toLocaleString("id-ID")}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {(item.unitPrice * item.quantity).toLocaleString("id-ID")}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveItem(index)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="flex justify-end border-t border-border pt-3">
                <span className="text-sm text-muted-foreground mr-4">Total Estimasi:</span>
                <span className="font-mono font-semibold text-foreground">
                  Rp {calculatedEstimatedCost.toLocaleString("id-ID")}
                </span>
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              Belum ada item ditambahkan.
            </div>
          )}
        </div>

        <div className="flex items-center justify-between">
          <Button variant="outline" onClick={() => navigate("/admin/purchase-requests")}>
            Batal
          </Button>
          <Button
            onClick={() => handleSubmit("SUBMITTED")}
            disabled={submitting || prItems.length === 0}
          >
            {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Ajukan Purchase Request
          </Button>
        </div>
      </motion.div>
    </div>
  );
}