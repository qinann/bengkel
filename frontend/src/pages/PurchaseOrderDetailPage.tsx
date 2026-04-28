import { useEffect, useState, useMemo } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, FileDown, Edit, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useToast } from "@/components/ui/use-toast";

type PurchaseOrder = {
  id: number;
  poNo: string;
  poDate: string;
  type: "CUSTOMER_PO" | "SUPPLIER_PO";
  customer?: { companyName: string };
  supplier?: { supplierName: string };
  branch?: { name: string };
  pr?: { prNo: string };
  subtotal: number;
  tax: number;
  shippingCost: number;
  grandTotal: number;
  paymentTerms?: string;
  dueDate?: string;
  status: string;
  attachmentUrl?: string;
  notes?: string;
  items: {
    sparePart: { name: string; partCode: string };
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }[];
};

export default function PurchaseOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) {
      setError("ID Purchase Order tidak valid.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");
    apiFetch<PurchaseOrder>(`/purchase-orders/${id}`)
      .then((data) => {
        if (cancelled) return;
        setPurchaseOrder(data);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || "Gagal memuat detail Purchase Order.");
        toast({
          title: "Error",
          description: err.message || "Gagal memuat detail Purchase Order.",
          variant: "destructive",
        });
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, toast]);

  const handleDownloadPdf = () => {
    if (purchaseOrder) {
      window.open(`${import.meta.env.VITE_API_URL ?? "http://localhost:3001"}/purchase-orders/${purchaseOrder.id}/pdf`, "_blank");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader title="DETAIL PURCHASE ORDER" description="Detail pesanan pembelian" />
        <div className="rounded-xl border border-destructive bg-destructive/10 p-6 text-destructive">
          <p>{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate("/admin/purchase-orders")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Kembali ke Daftar PO
          </Button>
        </div>
      </div>
    );
  }

  if (!purchaseOrder) {
    return (
      <div>
        <PageHeader title="DETAIL PURCHASE ORDER" description="Detail pesanan pembelian" />
        <div className="rounded-xl border border-border bg-card p-6 text-muted-foreground">
          <p>Purchase Order tidak ditemukan.</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate("/admin/purchase-orders")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Kembali ke Daftar PO
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={`PO #${purchaseOrder.poNo}`}
        description={`Detail Purchase Order ${purchaseOrder.poNo}`}
      >
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate("/admin/purchase-orders")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Kembali
          </Button>
          <Button variant="outline" onClick={handleDownloadPdf}>
            <FileDown className="w-4 h-4 mr-2" />
            Unduh PDF
          </Button>
          {/* Tombol Edit bisa ditambahkan di sini */}
          {/* <Button asChild>
            <Link to={`/admin/purchase-orders/edit/${purchaseOrder.id}`}>
              <Edit className="w-4 h-4 mr-2" />
              Edit PO
            </Link>
          </Button> */}
        </div>
      </PageHeader>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div>
            <p className="text-sm text-muted-foreground">Nomor PO</p>
            <p className="text-lg font-medium">{purchaseOrder.poNo}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Tanggal PO</p>
            <p className="text-lg font-medium">{new Date(purchaseOrder.poDate).toLocaleDateString()}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Tipe PO</p>
            <p className="text-lg font-medium">{purchaseOrder.type === "CUSTOMER_PO" ? "Customer PO" : "Supplier PO"}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Pihak Terkait</p>
            <p className="text-lg font-medium">
              {purchaseOrder.customer?.companyName || purchaseOrder.supplier?.supplierName || purchaseOrder.branch?.name || "-"}
            </p>
          </div>
          {purchaseOrder.pr && (
            <div>
              <p className="text-sm text-muted-foreground">Nomor PR Terkait</p>
              <p className="text-lg font-medium">{purchaseOrder.pr.prNo}</p>
            </div>
          )}
          <div>
            <p className="text-sm text-muted-foreground">Status</p>
            <p className="text-lg font-medium">{purchaseOrder.status}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Tanggal Jatuh Tempo</p>
            <p className="text-lg font-medium">{purchaseOrder.dueDate ? new Date(purchaseOrder.dueDate).toLocaleDateString() : "-"}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Syarat Pembayaran</p>
            <p className="text-lg font-medium">{purchaseOrder.paymentTerms || "-"}</p>
          </div>
          <div className="md:col-span-2">
            <p className="text-sm text-muted-foreground">Catatan</p>
            <p className="text-lg font-medium">{purchaseOrder.notes || "-"}</p>
          </div>
        </div>

        <h3 className="text-lg font-semibold mb-4">Item PO</h3>
        <div className="rounded-xl border border-border bg-background overflow-hidden mb-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Suku Cadang</TableHead>
                <TableHead>Kode Part</TableHead>
                <TableHead>Kuantitas</TableHead>
                <TableHead>Harga Satuan</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {purchaseOrder.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-4 text-muted-foreground">
                    Tidak ada item dalam Purchase Order ini.
                  </TableCell>
                </TableRow>
              ) : (
                purchaseOrder.items.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell>{item.sparePart.name}</TableCell>
                    <TableCell>{item.sparePart.partCode}</TableCell>
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell>Rp {item.unitPrice.toLocaleString("id-ID")}</TableCell>
                    <TableCell className="text-right">Rp {item.totalPrice.toLocaleString("id-ID")}</TableCell>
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
              <span className="text-sm">Rp {purchaseOrder.subtotal.toLocaleString("id-ID")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium">Pajak:</span>
              <span className="text-sm">Rp {purchaseOrder.tax.toLocaleString("id-ID")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium">Biaya Pengiriman:</span>
              <span className="text-sm">Rp {purchaseOrder.shippingCost.toLocaleString("id-ID")}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-2">
              <span className="text-lg font-bold">Grand Total:</span>
              <span className="text-lg font-bold">Rp {purchaseOrder.grandTotal.toLocaleString("id-ID")}</span>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
