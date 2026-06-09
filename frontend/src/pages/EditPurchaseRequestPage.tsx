import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, Loader2, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/hooks/useAuth";

type SparePart = {
  id: number;
  part_code: string;
  name: string;
  price: number;
};

type PrItem = {
  sparePartId: number;
  sparePartName: string;
  partCode: string;
  quantity: number;
  unitPrice: number;
};

type PrDetail = {
  id: number;
  prNo: string;
  status: string;
  priority: "URGENT" | "HIGH" | "NORMAL" | "LOW";
  reason: string | null;
  estimatedCost: number;
  branchId: number;
  warehouseId: number;
  branch: { name: string };
  warehouse: { name: string };
  items: {
    id: number;
    quantity: number;
    sparePart: { id: number; partCode: string; name: string; sellPrice: number };
  }[];
};

export default function EditPurchaseRequestPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const isAdminGudang = user?.role === "ADMIN_GUDANG";

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [prNo, setPrNo] = useState("");
  const [branchId, setBranchId] = useState<string>("");
  const [branchName, setBranchName] = useState("");
  const [warehouseId, setWarehouseId] = useState<string>("");
  const [warehouseName, setWarehouseName] = useState("");
  const [reason, setReason] = useState("");
  const [priority, setPriority] = useState<"URGENT" | "HIGH" | "NORMAL" | "LOW">("NORMAL");
  const [estimatedCost, setEstimatedCost] = useState(0);
  const [prItems, setPrItems] = useState<PrItem[]>([]);

  const [availableSpareParts, setAvailableSpareParts] = useState<SparePart[]>([]);
  const [selectedSparePartId, setSelectedSparePartId] = useState<string>("");
  const [itemQuantity, setItemQuantity] = useState<number>(1);
  const [itemPrice, setItemPrice] = useState<number>(0);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      apiFetch<PrDetail>(`/purchase-requests/${id}`),
      apiFetch<SparePart[]>("/spare-parts"),
    ])
      .then(([pr, parts]) => {
        if (pr.status !== "DRAFT") {
          toast({ title: "Tidak bisa diedit", description: "Hanya PR berstatus Draft yang bisa diedit.", variant: "destructive" });
          navigate(`/admin/purchase-requests/${id}`);
          return;
        }
        setPrNo(pr.prNo);
        setBranchId(String(pr.branchId));
        setBranchName(pr.branch.name);
        setWarehouseId(String(pr.warehouseId));
        setWarehouseName(pr.warehouse.name);
        setReason(pr.reason ?? "");
        setPriority(pr.priority);
        setEstimatedCost(pr.estimatedCost);
        setPrItems(
          pr.items.map((item) => ({
            sparePartId: item.sparePart.id,
            sparePartName: item.sparePart.name,
            partCode: item.sparePart.partCode,
            quantity: item.quantity,
            unitPrice: item.sparePart.sellPrice,
          }))
        );
        setAvailableSpareParts(parts);
      })
      .catch(() => setError("Gagal memuat data Purchase Request."))
      .finally(() => setLoading(false));
  }, [id]);

  const selectedSparePart = useMemo(
    () => availableSpareParts.find((sp) => String(sp.id) === selectedSparePartId),
    [selectedSparePartId, availableSpareParts]
  );

  useEffect(() => {
    setItemPrice(selectedSparePart?.price ?? 0);
  }, [selectedSparePart?.id]);

  const calculatedEstimatedCost = useMemo(
    () => prItems.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0),
    [prItems]
  );

  useEffect(() => {
    setEstimatedCost(calculatedEstimatedCost);
  }, [calculatedEstimatedCost]);

  const handleAddItem = () => {
    if (!selectedSparePart || itemQuantity <= 0) {
      toast({ title: "Error", description: "Pilih suku cadang dan kuantitas yang valid.", variant: "destructive" });
      return;
    }
    const existingIndex = prItems.findIndex((item) => item.sparePartId === selectedSparePart.id);
    if (existingIndex > -1) {
      const updated = [...prItems];
      updated[existingIndex] = {
        ...updated[existingIndex],
        quantity: updated[existingIndex].quantity + itemQuantity,
        unitPrice: itemPrice,
      };
      setPrItems(updated);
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

  const handleSubmit = async (status: "DRAFT" | "SUBMITTED") => {
    if (prItems.length === 0) {
      toast({ title: "Error", description: "Minimal harus ada 1 item.", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch(`/purchase-requests/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          reason: reason.trim() || undefined,
          priority,
          estimatedCost,
          status,
          items: prItems.map((item) => ({ sparePartId: item.sparePartId, quantity: item.quantity })),
        }),
      });
      toast({
        title: "Sukses",
        description: status === "SUBMITTED" ? "Purchase Request berhasil diajukan." : "Perubahan berhasil disimpan.",
      });
      navigate(`/admin/purchase-requests/${id}`);
    } catch {
      toast({ title: "Error", description: "Gagal menyimpan perubahan.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-destructive">{error}</p>
        <Button variant="outline" onClick={() => navigate("/admin/purchase-requests")}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Kembali
        </Button>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title={`Edit PR: ${prNo}`} description="Ubah isi Purchase Request sebelum diajukan">
        <Button variant="outline" onClick={() => navigate(`/admin/purchase-requests/${id}`)}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Kembali
        </Button>
      </PageHeader>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        {/* Info (read-only fields) */}
        <div className="rounded-xl border border-border bg-card p-6 space-y-6">
          <h3 className="text-lg font-semibold">Informasi Purchase Request</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Cabang</Label>
              <p className="mt-1 text-sm text-foreground px-3 py-2 bg-muted/30 rounded-md border border-border">
                {branchName}
              </p>
            </div>
            <div>
              <Label>Gudang</Label>
              <p className="mt-1 text-sm text-foreground px-3 py-2 bg-muted/30 rounded-md border border-border">
                {warehouseName}
              </p>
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
              <Label>Estimasi Biaya (Rp)</Label>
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

        {/* Items */}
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
            <div className="text-center py-8 text-muted-foreground">Belum ada item ditambahkan.</div>
          )}
        </div>

        <div className="flex items-center justify-between">
          <Button variant="outline" onClick={() => navigate(`/admin/purchase-requests/${id}`)}>
            Batal
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => handleSubmit("DRAFT")} disabled={submitting || prItems.length === 0}>
              {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Simpan Draft
            </Button>
            <Button onClick={() => handleSubmit("SUBMITTED")} disabled={submitting || prItems.length === 0}>
              {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Ajukan PR
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
