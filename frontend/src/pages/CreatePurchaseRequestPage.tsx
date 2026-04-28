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

type SparePart = {
  id: number;
  part_code: string;
  name: string;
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

type WorkOrder = {
  id: number;
  woNumber: string;
};

type PrItem = {
  sparePartId: number;
  sparePartName: string;
  partCode: string;
  quantity: number;
};

export default function CreatePurchaseRequestPage() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [branchId, setBranchId] = useState<string>("");
  const [warehouseId, setWarehouseId] = useState<string>("");
  const [vehicleId, setVehicleId] = useState<string>("");
  const [workOrderId, setWorkOrderId] = useState<string>("");
  const [reason, setReason] = useState("");
  const [priority, setPriority] = useState<"URGENT" | "HIGH" | "NORMAL" | "LOW">("NORMAL");
  const [estimatedCost, setEstimatedCost] = useState<number>(0);

  const [branches, setBranches] = useState<Branch[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [availableSpareParts, setAvailableSpareParts] = useState<SparePart[]>([]);

  const [selectedSparePartId, setSelectedSparePartId] = useState<string>("");
  const [itemQuantity, setItemQuantity] = useState<number>(1);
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

  useEffect(() => {
    if (branchId) {
      apiFetch<Warehouse[]>(`/warehouses?branchId=${branchId}`)
        .then(setWarehouses)
        .catch(console.error);
      apiFetch<WorkOrder[]>(`/work-orders?branchId=${branchId}`)
        .then(setWorkOrders)
        .catch(console.error);
    } else {
      setWarehouses([]);
      setWorkOrders([]);
    }
    setWarehouseId("");
    setWorkOrderId("");
  }, [branchId]);

  const selectedSparePart = useMemo(() => {
    return availableSpareParts.find((sp) => String(sp.id) === selectedSparePartId);
  }, [selectedSparePartId, availableSpareParts]);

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
        },
      ]);
    }

    setSelectedSparePartId("");
    setItemQuantity(1);
  };

  const handleRemoveItem = (index: number) => {
    setPrItems(prItems.filter((_, i) => i !== index));
  };

  const calculatedEstimatedCost = useMemo(() => {
    return prItems.reduce((acc, item) => {
      const sparePart = availableSpareParts.find((sp) => sp.id === item.sparePartId);
      return acc + (sparePart?.purchase_price || 0) * item.quantity;
    }, 0);
  }, [prItems, availableSpareParts]);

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
        vehicleId: vehicleId ? Number(vehicleId) : undefined,
        workOrderId: workOrderId ? Number(workOrderId) : undefined,
        reason: reason.trim() || undefined,
        priority,
        estimatedCost,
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
        toast({ title: "Sukses", description: "Purchase Request berhasil disubmit." });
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
            </div>

            <div>
              <Label htmlFor="warehouseId">Gudang *</Label>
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
              <Input
                id="estimatedCost"
                type="number"
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(Number(e.target.value))}
              />
            </div>

            <div>
              <Label htmlFor="workOrderId">Work Order (Opsional)</Label>
              <Select value={workOrderId} onValueChange={setWorkOrderId} disabled={!branchId}>
                <SelectTrigger id="workOrderId">
                  <SelectValue placeholder="Pilih Work Order" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Tidak Ada</SelectItem>
                  {workOrders.map((wo) => (
                    <SelectItem key={wo.id} value={String(wo.id)}>
                      {wo.woNumber}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="vehicleId">Kendaraan (Opsional)</Label>
              <Input
                id="vehicleId"
                placeholder="Masukkan ID kendaraan jika ada"
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
              />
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

            <div className="w-full md:w-32">
              <Label htmlFor="quantity">Kuantitas</Label>
              <Input
                id="quantity"
                type="number"
                min={1}
                value={itemQuantity}
                onChange={(e) => setItemQuantity(Number(e.target.value))}
              />
            </div>

            <Button onClick={handleAddItem} disabled={!selectedSparePartId}>
              <Plus className="w-4 h-4 mr-2" />
              Tambah
            </Button>
          </div>

          {prItems.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kode Part</TableHead>
                  <TableHead>Nama Suku Cadang</TableHead>
                  <TableHead>Kuantitas</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {prItems.map((item, index) => (
                  <TableRow key={item.sparePartId}>
                    <TableCell className="font-mono">{item.partCode}</TableCell>
                    <TableCell>{item.sparePartName}</TableCell>
                    <TableCell>{item.quantity}</TableCell>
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
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => handleSubmit("DRAFT")}
              disabled={submitting}
            >
              {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Simpan Draft
            </Button>
            <Button
              onClick={() => handleSubmit("SUBMITTED")}
              disabled={submitting || prItems.length === 0}
            >
              {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Submit PR
            </Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}