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
  sell_price: number;
  purchase_price: number;
};

type Customer = {
  id: number;
  companyName: string;
};

type Supplier = {
  id: number;
  supplierName: string;
};

type Branch = {
  id: number;
  name: string;
};

type ApprovedPr = {
  id: number;
  prNo: string;
  branchId: number;
  items: {
    sparePartId: number;
    sparePart: { name: string; partCode: string; purchasePrice: number };
    quantity: number;
  }[];
};

type PoItem = {
  sparePartId: number;
  sparePartName: string;
  partCode: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
};

export default function CreatePurchaseOrderPage() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [poType, setPoType] = useState<"CUSTOMER_PO" | "SUPPLIER_PO">("SUPPLIER_PO");
  const [customerId, setCustomerId] = useState<string>("");
  const [supplierId, setSupplierId] = useState<string>("");
  const [branchId, setBranchId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [dueDate, setDueDate] = useState("");

  const [availableSpareParts, setAvailableSpareParts] = useState<SparePart[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [approvedPrs, setApprovedPrs] = useState<ApprovedPr[]>([]);
  const [selectedPrId, setSelectedPrId] = useState<string>("");

  const [selectedSparePartId, setSelectedSparePartId] = useState<string>("");
  const [itemQuantity, setItemQuantity] = useState<number>(1);
  const [itemUnitPrice, setItemUnitPrice] = useState<number>(0);
  const [poItems, setPoItems] = useState<PoItem[]>([]);

  const [loadingData, setLoadingData] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchData() {
      try {
        const [sparePartsRes, customersRes, suppliersRes, branchesRes, prsRes] = await Promise.all([
          apiFetch<SparePart[]>("/spare-parts"),
          apiFetch<Customer[]>("/customers"),
          apiFetch<Supplier[]>("/suppliers"),
          apiFetch<Branch[]>("/branches"),
          apiFetch<ApprovedPr[]>("/purchase-requests?status=APPROVED"),
        ]);
        setAvailableSpareParts(sparePartsRes);
        setCustomers(customersRes);
        setSuppliers(suppliersRes);
        setBranches(branchesRes);
        setApprovedPrs(prsRes);
      } catch (err) {
        setError("Gagal memuat data master.");
        console.error(err);
      } finally {
        setLoadingData(false);
      }
    }
    fetchData();
  }, []);

  const selectedSparePart = useMemo(() => {
    return availableSpareParts.find((sp) => String(sp.id) === selectedSparePartId);
  }, [selectedSparePartId, availableSpareParts]);

  useEffect(() => {
    if (selectedSparePart) {
      setItemUnitPrice(poType === "SUPPLIER_PO" ? selectedSparePart.purchase_price : selectedSparePart.sell_price);
    }
  }, [selectedSparePart, poType]);

  const handleAddItem = () => {
    if (!selectedSparePart || itemQuantity <= 0 || itemUnitPrice < 0) {
      toast({
        title: "Error",
        description: "Pilih suku cadang, kuantitas, dan harga yang valid.",
        variant: "destructive",
      });
      return;
    }

    const existingItemIndex = poItems.findIndex((item) => item.sparePartId === selectedSparePart.id);

    if (existingItemIndex > -1) {
      const updatedItems = [...poItems];
      updatedItems[existingItemIndex] = {
        ...updatedItems[existingItemIndex],
        quantity: updatedItems[existingItemIndex].quantity + itemQuantity,
        unitPrice: itemUnitPrice,
        totalPrice: (updatedItems[existingItemIndex].quantity + itemQuantity) * itemUnitPrice,
      };
      setPoItems(updatedItems);
    } else {
      setPoItems([
        ...poItems,
        {
          sparePartId: selectedSparePart.id,
          sparePartName: selectedSparePart.name,
          partCode: selectedSparePart.part_code,
          quantity: itemQuantity,
          unitPrice: itemUnitPrice,
          totalPrice: itemQuantity * itemUnitPrice,
        },
      ]);
    }

    setSelectedSparePartId("");
    setItemQuantity(1);
    setItemUnitPrice(0);
  };

  const handleRemoveItem = (index: number) => {
    setPoItems(poItems.filter((_, i) => i !== index));
  };

  useEffect(() => {
    if (selectedPrId && selectedPrId !== "none") {
      const pr = approvedPrs.find((p) => String(p.id) === selectedPrId);
      if (pr) {
        setBranchId(String(pr.branchId));
        const newItems: PoItem[] = pr.items.map((item) => ({
          sparePartId: item.sparePartId,
          sparePartName: item.sparePart.name,
          partCode: item.sparePart.partCode,
          quantity: item.quantity,
          unitPrice: item.sparePart.purchasePrice || 0,
          totalPrice: item.quantity * (item.sparePart.purchasePrice || 0),
        }));
        setPoItems(newItems);
        setPoType("SUPPLIER_PO");
      }
    }
  }, [selectedPrId, approvedPrs]);

  const subtotal = useMemo(() => poItems.reduce((acc, item) => acc + item.totalPrice, 0), [poItems]);
  const tax = Math.floor(subtotal * 0.1); // Asumsi pajak 10%
  const shippingCost = 0; // Asumsi biaya pengiriman 0
  const grandTotal = subtotal + tax + shippingCost;

  const handleSubmit = async () => {
    if (poItems.length === 0) {
      toast({
        title: "Error",
        description: "PO harus memiliki setidaknya satu item.",
        variant: "destructive",
      });
      return;
    }

    const payload = {
      type: poType,
      customerId: poType === "CUSTOMER_PO" ? Number(customerId) : undefined,
      supplierId: poType === "SUPPLIER_PO" ? Number(supplierId) : undefined,
      branchId: (branchId && branchId !== "none") ? Number(branchId) : undefined,
      notes: notes.trim() || undefined,
      dueDate: dueDate || undefined,
      items: poItems.map((item) => ({
        sparePartId: item.sparePartId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
      prId: (selectedPrId && selectedPrId !== "none") ? Number(selectedPrId) : undefined,
    };

    setSubmitting(true);
    try {
      await apiFetch("/purchase-orders", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      toast({
        title: "Sukses",
        description: "Purchase Order berhasil dibuat.",
      });
      navigate("/admin/purchase-orders");
    } catch (err: any) {
      setError(err.message || "Gagal membuat Purchase Order.");
      toast({
        title: "Error",
        description: err.message || "Gagal membuat Purchase Order.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingData) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="BUAT PURCHASE ORDER BARU" description="Formulir untuk membuat pesanan pembelian baru" />

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl border border-border bg-card p-6"
      >
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-semibold">Informasi Purchase Order</h3>
          <div className="w-64 text-right">
            <Label htmlFor="prId" className="mb-1 block">
              Load dari Purchase Request (Approved)
            </Label>
            <Select value={selectedPrId} onValueChange={setSelectedPrId}>
              <SelectTrigger id="prId">
                <SelectValue placeholder="Pilih PR" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Tidak Ada</SelectItem>
                {approvedPrs.map((pr) => (
                  <SelectItem key={pr.id} value={String(pr.id)}>
                    {pr.prNo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div>
            <Label htmlFor="poType">Tipe PO</Label>
            <Select value={poType} onValueChange={(value: "CUSTOMER_PO" | "SUPPLIER_PO") => setPoType(value)}>
              <SelectTrigger id="poType">
                <SelectValue placeholder="Pilih Tipe PO" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SUPPLIER_PO">Supplier PO (ISS ke Supplier)</SelectItem>
                <SelectItem value="CUSTOMER_PO">Customer PO (Customer ke ISS)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {poType === "CUSTOMER_PO" && (
            <div>
              <Label htmlFor="customerId">Customer</Label>
              <Select value={customerId} onValueChange={setCustomerId}>
                <SelectTrigger id="customerId">
                  <SelectValue placeholder="Pilih Customer" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.companyName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {poType === "SUPPLIER_PO" && (
            <div>
              <Label htmlFor="supplierId">Supplier</Label>
              <Select value={supplierId} onValueChange={setSupplierId}>
                <SelectTrigger id="supplierId">
                  <SelectValue placeholder="Pilih Supplier" />
                </SelectTrigger>
                <SelectContent>
                  {suppliers.map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.supplierName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div>
            <Label htmlFor="branchId">Cabang (Opsional)</Label>
            <Select value={branchId} onValueChange={setBranchId}>
              <SelectTrigger id="branchId">
                <SelectValue placeholder="Pilih Cabang" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Tidak Ada</SelectItem>
                {branches.map((b) => (
                  <SelectItem key={b.id} value={String(b.id)}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="dueDate">Tanggal Jatuh Tempo (Opsional)</Label>
            <Input
              id="dueDate"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="mt-1"
            />
          </div>

          <div className="md:col-span-2">
            <Label htmlFor="notes">Catatan (Opsional)</Label>
            <Input
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Tambahkan catatan untuk PO ini"
              className="mt-1"
            />
          </div>
        </div>

        <h3 className="text-lg font-semibold mb-4">Item PO</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="md:col-span-2">
            <Label htmlFor="sparePart">Suku Cadang</Label>
            <Select value={selectedSparePartId} onValueChange={setSelectedSparePartId}>
              <SelectTrigger id="sparePart">
                <SelectValue placeholder="Pilih Suku Cadang" />
              </SelectTrigger>
              <SelectContent>
                {availableSpareParts.map((sp) => (
                  <SelectItem key={sp.id} value={String(sp.id)}>
                    {sp.name} ({sp.part_code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="quantity">Kuantitas</Label>
            <Input
              id="quantity"
              type="number"
              value={itemQuantity}
              onChange={(e) => setItemQuantity(Number(e.target.value))}
              min={1}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="unitPrice">Harga Satuan</Label>
            <Input
              id="unitPrice"
              type="number"
              value={itemUnitPrice}
              onChange={(e) => setItemUnitPrice(Number(e.target.value))}
              min={0}
              className="mt-1"
            />
          </div>
          <div className="md:col-span-4 flex justify-end">
            <Button onClick={handleAddItem} disabled={!selectedSparePartId || itemQuantity <= 0 || itemUnitPrice < 0}>
              <Plus className="w-4 h-4 mr-2" />
              Tambah Item
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-background overflow-hidden mb-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Suku Cadang</TableHead>
                <TableHead>Kode Part</TableHead>
                <TableHead>Kuantitas</TableHead>
                <TableHead>Harga Satuan</TableHead>
                <TableHead>Total</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {poItems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-4 text-muted-foreground">
                    Belum ada item ditambahkan.
                  </TableCell>
                </TableRow>
              ) : (
                poItems.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell>{item.sparePartName}</TableCell>
                    <TableCell>{item.partCode}</TableCell>
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell>Rp {item.unitPrice.toLocaleString("id-ID")}</TableCell>
                    <TableCell>Rp {item.totalPrice.toLocaleString("id-ID")}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => handleRemoveItem(index)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex justify-end mb-6">
          <div className="w-full md:w-1/2 space-y-2">
            <div className="flex justify-between">
              <span className="text-sm font-medium">Subtotal:</span>
              <span className="text-sm">Rp {subtotal.toLocaleString("id-ID")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium">Pajak (10%):</span>
              <span className="text-sm">Rp {tax.toLocaleString("id-ID")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium">Biaya Pengiriman:</span>
              <span className="text-sm">Rp {shippingCost.toLocaleString("id-ID")}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-2">
              <span className="text-lg font-bold">Grand Total:</span>
              <span className="text-lg font-bold">Rp {grandTotal.toLocaleString("id-ID")}</span>
            </div>
          </div>
        </div>

        {error && <p className="text-destructive text-sm mb-4">{error}</p>}

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => navigate("/admin/purchase-orders")}>
            Batal
          </Button>
          <Button onClick={handleSubmit} disabled={submitting || poItems.length === 0}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Buat PO
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
