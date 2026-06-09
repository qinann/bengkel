import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, FileDown, ArrowLeft, Send, CheckCircle2, Truck, CreditCard, PackageCheck, PackageOpen, ImageIcon, Upload } from "lucide-react";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";
import { useParams, useNavigate } from "react-router-dom";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/hooks/useAuth";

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
  notes?: string;
  items: {
    sparePart: { name: string; partCode: string; sellPrice: number };
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }[];
  invoices?: { attachmentUrl?: string; notes?: string; status: string }[];
};

const statusLabel: Record<string, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Menunggu Admin",
  SENT_TO_SUPPLIER: "Dikirim ke Supplier",
  CONFIRMED: "Dikonfirmasi Supplier",
  PAID: "Sudah Dibayar",
  CANCELLED: "Dibatalkan",
  APPROVED: "Disetujui",
  PARTIALLY_DELIVERED: "Sebagian Terkirim",
  DELIVERED: "Barang Dikirim",
  RECEIVED: "Barang Diterima",
  INVOICED: "Invoice Tagihan Dikirim",
};

const statusVariant: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  SUBMITTED: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  SENT_TO_SUPPLIER: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
  CONFIRMED: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300",
  PAID: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  DELIVERED: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  RECEIVED: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  INVOICED: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  CANCELLED: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

const STEPS = [
  { key: "DRAFT", label: "PO Dibuat", icon: PackageCheck },
  { key: "SUBMITTED", label: "Dikirim ke Super Admin", icon: Send },
  { key: "SENT_TO_SUPPLIER", label: "Dikirim ke Supplier", icon: Truck },
  { key: "CONFIRMED", label: "Dikonfirmasi Supplier", icon: CheckCircle2 },
  { key: "PAID", label: "Sudah Dibayar", icon: CreditCard },
  { key: "DELIVERED", label: "Barang Dikirim", icon: PackageOpen },
  { key: "RECEIVED", label: "Barang Diterima", icon: PackageCheck },
  { key: "INVOICED", label: "Invoice Dikirim", icon: FileDown },
];

const stepOrder = ["DRAFT", "SUBMITTED", "SENT_TO_SUPPLIER", "CONFIRMED", "PAID", "DELIVERED", "RECEIVED", "INVOICED"];

export default function PurchaseOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const role = user?.role ?? "";

  const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [createdInvoiceId, setCreatedInvoiceId] = useState<number | null>(null);
  const [showPayDialog, setShowPayDialog] = useState(false);
  const [payNotes, setPayNotes] = useState("");
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [proofBase64, setProofBase64] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!id) { setError("ID tidak valid."); setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    apiFetch<PurchaseOrder>(`/purchase-orders/${id}`)
      .then((data) => { if (!cancelled) setPurchaseOrder(data); })
      .catch((err) => { if (!cancelled) { setError(err.message || "Gagal memuat PO."); toast({ title: "Error", description: err.message, variant: "destructive" }); } })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, toast]);

  const handleCreateCustomerInvoice = async () => {
    if (!purchaseOrder) return;
    setSubmitting(true);
    try {
      const result = await apiFetch<{ id: number }>(`/purchase-orders/${purchaseOrder.id}/create-customer-invoice`, { method: "POST" });
      setCreatedInvoiceId(result.id);
      setPurchaseOrder((prev) => prev ? { ...prev, status: "INVOICED" } : prev);
      toast({ title: "Sukses", description: "Invoice tagihan berhasil dibuat dan dikirim ke cabang." });
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Gagal membuat invoice tagihan.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setProofBase64(result);
      setProofPreview(result);
    };
    reader.readAsDataURL(file);
  };

  const handlePay = async () => {
    if (!purchaseOrder) return;
    if (!proofBase64) {
      toast({ title: "Error", description: "Bukti transfer wajib dilampirkan.", variant: "destructive" });
      return;
    }
    setPaying(true);
    try {
      await apiFetch(`/purchase-orders/${purchaseOrder.id}/pay`, {
        method: "POST",
        body: JSON.stringify({ notes: payNotes, proofBase64 }),
      });
      setPurchaseOrder((prev) => prev ? { ...prev, status: "PAID" } : prev);
      setShowPayDialog(false);
      setPayNotes("");
      setProofBase64(null);
      setProofPreview(null);
      toast({ title: "Sukses", description: `PO ${purchaseOrder.poNo} ditandai sudah dibayar.` });
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Gagal memproses pembayaran.", variant: "destructive" });
    } finally {
      setPaying(false);
    }
  };

  const doAction = async (endpoint: string, nextStatus: string, successMsg: string) => {
    if (!purchaseOrder) return;
    setSubmitting(true);
    try {
      await apiFetch(`/purchase-orders/${purchaseOrder.id}/${endpoint}`, { method: "POST" });
      toast({ title: "Sukses", description: successMsg });
      setPurchaseOrder((prev) => prev ? { ...prev, status: nextStatus } : prev);
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Gagal melakukan aksi.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!purchaseOrder) return;
    try {
      const token = localStorage.getItem("adonai_token") ?? "";
      const res = await fetch(`${import.meta.env.VITE_API_URL ?? "http://localhost:3001"}/purchase-orders/${purchaseOrder.id}/pdf`, {
        headers: { authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Gagal mengunduh PDF");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank");
    } catch {
      toast({ title: "Error", description: "Gagal mengunduh PDF.", variant: "destructive" });
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );

  if (error || !purchaseOrder) return (
    <div>
      <PageHeader title="DETAIL PURCHASE ORDER" description="Detail pesanan pembelian" />
      <div className="rounded-xl border border-destructive bg-destructive/10 p-6 text-destructive">
        <p>{error || "Purchase Order tidak ditemukan."}</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/admin/purchase-orders")}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Kembali ke Daftar PO
        </Button>
      </div>
    </div>
  );

  const currentStepIdx = stepOrder.indexOf(purchaseOrder.status);

  const canSubmit = purchaseOrder.status === "DRAFT" && ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CUSTOMER_PUSAT"].includes(role);
  const canSendToSupplier = purchaseOrder.status === "SUBMITTED" && ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"].includes(role);
  const canConfirm = purchaseOrder.status === "SENT_TO_SUPPLIER" && role === "SUPPLIER";
  const canPay = purchaseOrder.status === "CONFIRMED" && ["FINANCE_ISS", "SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG", "ADMIN_GUDANG"].includes(role);
  const canShip = purchaseOrder.status === "PAID" && ["SUPPLIER", "SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"].includes(role);
  const canReceive = purchaseOrder.status === "DELIVERED" && ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG"].includes(role);
  const canCreateCustomerInvoice = purchaseOrder.status === "RECEIVED" && ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "FINANCE_ISS"].includes(role);

  const useSellPrice = ["ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG", "ADMIN_GUDANG"].includes(role);
  const displayItems = purchaseOrder.items.map((item) => ({
    ...item,
    displayUnitPrice: useSellPrice ? item.sparePart.sellPrice : item.unitPrice,
    displayTotal: useSellPrice ? item.quantity * item.sparePart.sellPrice : item.totalPrice,
  }));
  const displaySubtotal = useSellPrice ? displayItems.reduce((s, i) => s + i.displayTotal, 0) : purchaseOrder.subtotal;
  const displayTax = Math.floor(displaySubtotal * 0.11);
  const displayGrandTotal = displaySubtotal + displayTax + purchaseOrder.shippingCost;

  // Kalkulasi harga jual selalu (untuk invoice tagihan ke CP/Cabang)
  const sellSubtotal = purchaseOrder.items.reduce((s, i) => s + i.quantity * i.sparePart.sellPrice, 0);
  const sellTax = Math.floor(sellSubtotal * 0.11);
  const sellGrandTotal = sellSubtotal + sellTax + purchaseOrder.shippingCost;

  return (
    <div className="space-y-4">
      <PageHeader title={`PO #${purchaseOrder.poNo}`} description={`Detail Purchase Order ${purchaseOrder.poNo}`}>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => navigate("/admin/purchase-orders")}>
            <ArrowLeft className="w-4 h-4 mr-2" /> Kembali
          </Button>
          <Button variant="outline" onClick={handleDownloadPdf}>
            <FileDown className="w-4 h-4 mr-2" /> Unduh PDF
          </Button>
        </div>
      </PageHeader>

      {/* Status Tracking */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card p-6">
        <h3 className="text-sm font-semibold text-muted-foreground mb-4">TRACKING STATUS</h3>
        <div className="flex items-center gap-0 overflow-x-auto pb-2">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            const done = idx < currentStepIdx;
            const active = idx === currentStepIdx;
            const pending = idx > currentStepIdx;
            return (
              <div key={step.key} className="flex items-center flex-shrink-0">
                <div className="flex flex-col items-center gap-1">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-colors ${
                    done ? "bg-green-500 border-green-500 text-white" :
                    active ? "bg-primary border-primary text-primary-foreground" :
                    "bg-muted border-muted-foreground/30 text-muted-foreground"
                  }`}>
                    {done ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                  </div>
                  <span className={`text-xs text-center max-w-[80px] leading-tight ${
                    active ? "font-semibold text-primary" : pending ? "text-muted-foreground" : "text-green-600 dark:text-green-400"
                  }`}>{step.label}</span>
                </div>
                {idx < STEPS.length - 1 && (
                  <div className={`h-0.5 w-12 mx-1 flex-shrink-0 ${idx < currentStepIdx ? "bg-green-500" : "bg-muted-foreground/20"}`} />
                )}
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Info PO */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-start justify-between mb-4">
          <h3 className="text-base font-semibold">Informasi Purchase Order</h3>
          <Badge className={`${statusVariant[purchaseOrder.status] ?? "bg-muted text-muted-foreground"} border-0`}>
            {statusLabel[purchaseOrder.status] ?? purchaseOrder.status}
          </Badge>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div><p className="text-xs text-muted-foreground">Nomor PO</p><p className="font-mono font-medium">{purchaseOrder.poNo}</p></div>
          <div><p className="text-xs text-muted-foreground">Tanggal PO</p><p className="font-medium">{new Date(purchaseOrder.poDate).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p></div>
          <div><p className="text-xs text-muted-foreground">Tipe PO</p><p className="font-medium">{purchaseOrder.type === "CUSTOMER_PO" ? "Customer PO" : "Supplier PO"}</p></div>
          <div><p className="text-xs text-muted-foreground">Pihak Terkait</p><p className="font-medium">{purchaseOrder.customer?.companyName || purchaseOrder.supplier?.supplierName || purchaseOrder.branch?.name || "-"}</p></div>
          {purchaseOrder.pr && <div><p className="text-xs text-muted-foreground">Nomor PR Terkait</p><p className="font-mono font-medium">{purchaseOrder.pr.prNo}</p></div>}
          <div><p className="text-xs text-muted-foreground">Tanggal Jatuh Tempo</p><p className="font-medium">{purchaseOrder.dueDate ? new Date(purchaseOrder.dueDate).toLocaleDateString("id-ID") : "-"}</p></div>
          <div><p className="text-xs text-muted-foreground">Syarat Pembayaran</p><p className="font-medium">{purchaseOrder.paymentTerms || "-"}</p></div>
          {purchaseOrder.notes && <div className="col-span-2 sm:col-span-3"><p className="text-xs text-muted-foreground">Catatan</p><p className="font-medium">{purchaseOrder.notes}</p></div>}
        </div>
      </motion.div>

      {/* Item PO */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="rounded-xl border border-border bg-card p-6">
        <h3 className="text-base font-semibold mb-4">Item PO</h3>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Suku Cadang</TableHead>
              <TableHead>Kode Part</TableHead>
              <TableHead className="text-center">Kuantitas</TableHead>
              <TableHead className="text-right">Harga Satuan</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayItems.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Tidak ada item.</TableCell></TableRow>
            ) : (
              displayItems.map((item, idx) => (
                <TableRow key={idx}>
                  <TableCell>{item.sparePart.name}</TableCell>
                  <TableCell className="font-mono text-xs">{item.sparePart.partCode}</TableCell>
                  <TableCell className="text-center">{item.quantity}</TableCell>
                  <TableCell className="text-right font-mono text-xs">Rp {item.displayUnitPrice.toLocaleString("id-ID")}</TableCell>
                  <TableCell className="text-right font-mono text-xs">Rp {item.displayTotal.toLocaleString("id-ID")}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <div className="mt-4 flex justify-end">
          <div className="w-full sm:w-72 space-y-1.5 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="font-mono">Rp {displaySubtotal.toLocaleString("id-ID")}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Pajak (11%)</span><span className="font-mono">Rp {displayTax.toLocaleString("id-ID")}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Biaya Pengiriman</span><span className="font-mono">Rp {purchaseOrder.shippingCost.toLocaleString("id-ID")}</span></div>
            <div className="flex justify-between border-t border-border pt-2">
              <span className="font-bold">Grand Total</span>
              <span className="font-bold font-mono">Rp {displayGrandTotal.toLocaleString("id-ID")}</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Aksi Workflow */}
      {canSubmit && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-6 space-y-3">
          <h3 className="text-base font-semibold text-blue-700 dark:text-blue-400">Kirim ke Super Admin</h3>
          <p className="text-sm text-muted-foreground">PO ini masih berstatus Draft. Kirim ke Super Admin untuk diproses lebih lanjut.</p>
          <Button onClick={() => doAction("submit", "SUBMITTED", `PO ${purchaseOrder.poNo} berhasil dikirim ke Super Admin.`)} disabled={submitting}>
            {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
            Kirim Purchase Order
          </Button>
        </motion.div>
      )}

      {canSendToSupplier && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-6 space-y-3">
          <h3 className="text-base font-semibold text-orange-700 dark:text-orange-400">Kirim ke Supplier</h3>
          <p className="text-sm text-muted-foreground">PO sudah diterima. Setujui dan kirim ke Supplier untuk konfirmasi.</p>
          <Button onClick={() => doAction("send-to-supplier", "SENT_TO_SUPPLIER", `PO ${purchaseOrder.poNo} berhasil dikirim ke Supplier.`)} disabled={submitting}>
            {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Truck className="w-4 h-4 mr-2" />}
            Kirim ke Supplier
          </Button>
        </motion.div>
      )}

      {canConfirm && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="rounded-xl border border-yellow-500/30 bg-yellow-500/5 p-6 space-y-3">
          <h3 className="text-base font-semibold text-yellow-700 dark:text-yellow-400">Konfirmasi Purchase Order</h3>
          <p className="text-sm text-muted-foreground">Konfirmasi PO ini dan kirim invoice ke Super Admin dan Finance untuk proses pembayaran.</p>
          <Button onClick={() => doAction("confirm", "CONFIRMED", `PO ${purchaseOrder.poNo} berhasil dikonfirmasi. Invoice akan dikirim ke Finance.`)} disabled={submitting}>
            {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
            Konfirmasi PO &amp; Kirim Invoice
          </Button>
        </motion.div>
      )}

      {canPay && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="rounded-xl border border-green-500/30 bg-green-500/5 p-6 space-y-3">
          <h3 className="text-base font-semibold text-green-700 dark:text-green-400">Tandai Pembayaran</h3>
          <p className="text-sm text-muted-foreground">Invoice dari supplier sudah diterima. Lampirkan bukti transfer dan konfirmasi pembayaran.</p>
          <div className="bg-card rounded-lg border border-border p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Total yang harus dibayar</p>
              <p className="text-2xl font-bold font-mono">Rp {displayGrandTotal.toLocaleString("id-ID")}</p>
            </div>
          </div>
          <Button onClick={() => setShowPayDialog(true)} className="bg-green-600 hover:bg-green-700 text-white">
            <CreditCard className="w-4 h-4 mr-2" />
            Tandai Sudah Transfer
          </Button>
        </motion.div>
      )}

      {["PAID", "DELIVERED", "RECEIVED"].includes(purchaseOrder.status) && purchaseOrder.invoices?.[0]?.attachmentUrl && !["ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG", "ADMIN_GUDANG"].includes(role) && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="rounded-xl border border-green-500/30 bg-green-500/5 p-6 space-y-3">
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
            <h3 className="font-semibold text-green-700 dark:text-green-400">Bukti Pembayaran</h3>
          </div>
          <img src={purchaseOrder.invoices[0].attachmentUrl} alt="Bukti bayar" className="max-w-sm rounded-lg border border-border" />
          {purchaseOrder.invoices[0].notes && (
            <div>
              <p className="text-xs text-muted-foreground">Catatan</p>
              <p className="text-sm">{purchaseOrder.invoices[0].notes}</p>
            </div>
          )}
        </motion.div>
      )}

      {canShip && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-6 space-y-3">
          <h3 className="text-base font-semibold text-blue-700 dark:text-blue-400">Kirim Barang</h3>
          <p className="text-sm text-muted-foreground">Pembayaran sudah diterima. Klik tombol di bawah setelah barang dikirimkan ke cabang.</p>
          <Button onClick={() => doAction("ship", "DELIVERED", `Barang untuk PO ${purchaseOrder.poNo} berhasil ditandai sudah dikirim.`)} disabled={submitting}
            className="bg-blue-600 hover:bg-blue-700 text-white">
            {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <PackageOpen className="w-4 h-4 mr-2" />}
            Tandai Barang Sudah Dikirim
          </Button>
        </motion.div>
      )}

      {canReceive && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-6 space-y-3">
          <h3 className="text-base font-semibold text-purple-700 dark:text-purple-400">Konfirmasi Barang Diterima</h3>
          <p className="text-sm text-muted-foreground">Supplier sudah mengirimkan barang. Klik tombol di bawah setelah barang diterima di cabang.</p>
          <Button onClick={() => doAction("receive", "RECEIVED", `Barang untuk PO ${purchaseOrder.poNo} berhasil dikonfirmasi diterima.`)} disabled={submitting}
            className="bg-purple-600 hover:bg-purple-700 text-white">
            {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <PackageCheck className="w-4 h-4 mr-2" />}
            Konfirmasi Barang Diterima
          </Button>
        </motion.div>
      )}

      {purchaseOrder.status === "RECEIVED" && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="rounded-xl border border-green-500/30 bg-green-500/5 p-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-green-600" />
            <div>
              <h3 className="font-semibold text-green-700 dark:text-green-400">Purchase Order Selesai</h3>
              <p className="text-sm text-muted-foreground">Barang sudah diterima di cabang. PO ini telah selesai diproses.</p>
            </div>
          </div>
        </motion.div>
      )}

      {canCreateCustomerInvoice && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-6 space-y-3">
          <h3 className="text-base font-semibold text-purple-700 dark:text-purple-400">Kirim Invoice Tagihan</h3>
          <p className="text-sm text-muted-foreground">
            Barang sudah diterima oleh cabang. Buat dan kirim invoice tagihan ke cabang menggunakan <strong>harga jual</strong>.
          </p>
          <div className="bg-card rounded-lg border border-border p-4">
            <p className="text-xs text-muted-foreground">Total tagihan (harga jual + PPN 11%)</p>
            <p className="text-2xl font-bold font-mono">Rp {sellGrandTotal.toLocaleString("id-ID")}</p>
          </div>
          <Button onClick={handleCreateCustomerInvoice} disabled={submitting} className="bg-purple-600 hover:bg-purple-700 text-white">
            {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileDown className="w-4 h-4 mr-2" />}
            Buat &amp; Kirim Invoice Tagihan
          </Button>
        </motion.div>
      )}

      {purchaseOrder.status === "INVOICED" && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-purple-600" />
            <div>
              <h3 className="font-semibold text-purple-700 dark:text-purple-400">Invoice Tagihan Sudah Dikirim</h3>
              <p className="text-sm text-muted-foreground">Invoice tagihan sudah dikirim ke cabang untuk pembayaran.</p>
            </div>
          </div>
          {createdInvoiceId && (
            <Button variant="outline" className="mt-3" asChild>
              <a href={`/admin/invoices/${createdInvoiceId}`}>Lihat Invoice Tagihan</a>
            </Button>
          )}
        </motion.div>
      )}

      {/* Dialog Upload Bukti Transfer */}
      <Dialog open={showPayDialog} onOpenChange={(open) => { if (!open && !paying) { setShowPayDialog(false); setProofPreview(null); setProofBase64(null); setPayNotes(""); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Upload Bukti Transfer</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <p className="text-sm font-medium mb-2">Bukti Transfer {role === "FINANCE_ISS" ? <span className="text-destructive">*</span> : <span className="text-muted-foreground">(opsional)</span>}</p>
              <input ref={fileInputRef} type="file" accept="image/*,.pdf" className="hidden" onChange={handleFileChange} />
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-border rounded-lg p-4 cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors text-center"
              >
                {proofPreview ? (
                  <img src={proofPreview} alt="Preview" className="max-h-48 mx-auto rounded-lg object-contain" />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <ImageIcon className="w-10 h-10" />
                    <p className="text-sm">Klik untuk upload foto/screenshot bukti transfer</p>
                    <p className="text-xs">JPG, PNG, PDF</p>
                  </div>
                )}
              </div>
              {proofPreview && (
                <Button variant="ghost" size="sm" className="mt-2 text-xs" onClick={() => { setProofPreview(null); setProofBase64(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}>
                  Hapus gambar
                </Button>
              )}
            </div>
            <div>
              <p className="text-sm font-medium mb-2">Catatan <span className="text-muted-foreground">(opsional)</span></p>
              <Textarea
                placeholder="Contoh: Transfer via BCA ke rek 1234567890 an. PT Supplier..."
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                rows={3}
              />
            </div>
            <div className="rounded-lg bg-muted/50 p-3 flex justify-between text-sm">
              <span className="text-muted-foreground">Total Pembayaran</span>
              <span className="font-bold font-mono">Rp {displayGrandTotal.toLocaleString("id-ID")}</span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPayDialog(false)} disabled={paying}>Batal</Button>
            <Button onClick={handlePay} disabled={paying || (role === "FINANCE_ISS" && !proofBase64)} className="bg-green-600 hover:bg-green-700 text-white">
              {paying ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
              Konfirmasi Pembayaran
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
