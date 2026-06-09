import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, ArrowLeft, CreditCard, CheckCircle2, Upload, ImageIcon, Clock, Send } from "lucide-react";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/hooks/useAuth";

type InvoiceDetail = {
  id: number;
  invoiceNo: string;
  invoiceDate: string;
  type: string;
  status: string;
  subtotal: number;
  grandTotal: number;
  dueDate?: string;
  notes?: string;
  attachmentUrl?: string;
  po?: { poNo: string; id: number };
  branch?: { name: string };
  supplier?: { supplierName: string };
  customer?: { companyName: string };
  items: {
    id: number;
    description: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    sparePart?: { name: string; partCode: string };
  }[];
};

const statusLabel: Record<string, string> = {
  DRAFT: "Draft",
  ISSUED: "Diterbitkan — Menunggu Pembayaran",
  WAITING_PAYMENT: "Bukti Bayar Dikirim — Menunggu Konfirmasi",
  PARTIALLY_PAID: "Dibayar Sebagian",
  PAID: "Lunas",
  OVERDUE: "Jatuh Tempo",
  CANCELLED: "Dibatalkan",
};

const statusVariant: Record<string, string> = {
  ISSUED: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  WAITING_PAYMENT: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
  PAID: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  OVERDUE: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

const BUYER_ROLES = ["ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG", "ADMIN_GUDANG"];

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const role = user?.role ?? "";

  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Finance pay dialog state
  const [paying, setPaying] = useState(false);
  const [showPayDialog, setShowPayDialog] = useState(false);
  const [payNotes, setPayNotes] = useState("");
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [proofBase64, setProofBase64] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Buyer submit-proof dialog state
  const [submittingProof, setSubmittingProof] = useState(false);
  const [showProofDialog, setShowProofDialog] = useState(false);
  const [proofNotes, setProofNotes] = useState("");
  const [proofImgPreview, setProofImgPreview] = useState<string | null>(null);
  const [proofImgBase64, setProofImgBase64] = useState<string | null>(null);
  const proofFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!id) { setError("ID tidak valid."); setLoading(false); return; }
    let cancelled = false;
    apiFetch<InvoiceDetail>(`/invoices/${id}`)
      .then((data) => { if (!cancelled) setInvoice(data); })
      .catch((err) => { if (!cancelled) setError(err.message || "Gagal memuat invoice."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id]);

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

  const handleProofFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setProofImgBase64(result);
      setProofImgPreview(result);
    };
    reader.readAsDataURL(file);
  };

  const handlePay = async () => {
    if (!invoice) return;
    setPaying(true);
    try {
      const updated = await apiFetch<InvoiceDetail>(`/invoices/${invoice.id}/pay`, {
        method: "POST",
        body: JSON.stringify({ notes: payNotes, proofBase64 }),
      });
      setInvoice(updated);
      setShowPayDialog(false);
      setPayNotes("");
      setProofBase64(null);
      setProofPreview(null);
      toast({ title: "Sukses", description: `Invoice ${invoice.invoiceNo} sudah ditandai lunas.` });
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Gagal memproses pembayaran.", variant: "destructive" });
    } finally {
      setPaying(false);
    }
  };

  const handleConfirmCustomerPay = async () => {
    if (!invoice) return;
    setPaying(true);
    try {
      const updated = await apiFetch<InvoiceDetail>(`/invoices/${invoice.id}/pay`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      setInvoice(updated);
      toast({ title: "Sukses", description: `Invoice ${invoice.invoiceNo} sudah dikonfirmasi lunas.` });
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Gagal mengkonfirmasi pembayaran.", variant: "destructive" });
    } finally {
      setPaying(false);
    }
  };

  const handleSubmitProof = async () => {
    if (!invoice || !proofImgBase64) return;
    setSubmittingProof(true);
    try {
      const updated = await apiFetch<InvoiceDetail>(`/invoices/${invoice.id}/submit-proof`, {
        method: "POST",
        body: JSON.stringify({ notes: proofNotes, proofBase64: proofImgBase64 }),
      });
      setInvoice(updated);
      setShowProofDialog(false);
      setProofNotes("");
      setProofImgBase64(null);
      setProofImgPreview(null);
      toast({ title: "Sukses", description: "Bukti bayar berhasil dikirim ke Finance." });
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Gagal mengirim bukti bayar.", variant: "destructive" });
    } finally {
      setSubmittingProof(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  );

  if (error || !invoice) return (
    <div>
      <PageHeader title="DETAIL INVOICE" description="Detail invoice pembelian" />
      <div className="rounded-xl border border-destructive bg-destructive/10 p-6 text-destructive">
        <p>{error || "Invoice tidak ditemukan."}</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/admin/invoices")}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Kembali
        </Button>
      </div>
    </div>
  );

  const isBuyer = BUYER_ROLES.includes(role);
  const isFinance = ["FINANCE_ISS", "SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"].includes(role);
  const isCustomerInvoice = invoice.type === "CUSTOMER";

  // Finance: confirm payment (hide for CUSTOMER/WAITING_PAYMENT — handled by separate proof section)
  const canPay = isFinance && !["PAID", "CANCELLED"].includes(invoice.status) &&
    !(isCustomerInvoice && invoice.status === "WAITING_PAYMENT");

  // Buyer: submit proof for CUSTOMER invoice not yet paid
  const canSubmitProof = isBuyer && isCustomerInvoice && !["PAID", "CANCELLED"].includes(invoice.status);
  const buyerAlreadySubmitted = canSubmitProof && invoice.status === "WAITING_PAYMENT";

  // Finance: view proof submitted by buyer and confirm
  const financeCanConfirmCustomer = isFinance && isCustomerInvoice && invoice.status === "WAITING_PAYMENT";

  return (
    <div className="space-y-4">
      <PageHeader title={`Invoice #${invoice.invoiceNo}`} description="Detail invoice dari Purchase Order">
        <Button variant="outline" onClick={() => navigate("/admin/invoices")}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Kembali
        </Button>
      </PageHeader>

      {/* Info Invoice */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-start justify-between mb-4">
          <h3 className="text-base font-semibold">Informasi Invoice</h3>
          <Badge className={`${statusVariant[invoice.status] ?? "bg-muted text-muted-foreground"} border-0`}>
            {statusLabel[invoice.status] ?? invoice.status}
          </Badge>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div><p className="text-xs text-muted-foreground">Nomor Invoice</p><p className="font-mono font-medium">{invoice.invoiceNo}</p></div>
          <div>
            <p className="text-xs text-muted-foreground">Tanggal Invoice</p>
            <p className="font-medium">{new Date(invoice.invoiceDate).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
          </div>
          {!isBuyer && (
            <div>
              <p className="text-xs text-muted-foreground">Tipe</p>
              <p className="font-medium">{{ SUPPLIER: "Supplier", CUSTOMER: "Tagihan Cabang", FINANCING: "Financing" }[invoice.type] ?? invoice.type}</p>
            </div>
          )}
          {invoice.po && (
            <div>
              <p className="text-xs text-muted-foreground">Purchase Order</p>
              <Link to={`/admin/purchase-orders/${invoice.po.id}`} className="font-mono font-medium text-primary hover:underline">
                {invoice.po.poNo}
              </Link>
            </div>
          )}
          <div>
            <p className="text-xs text-muted-foreground">Pihak Terkait</p>
            <p className="font-medium">{invoice.supplier?.supplierName || invoice.customer?.companyName || invoice.branch?.name || "-"}</p>
          </div>
          {invoice.dueDate && (
            <div>
              <p className="text-xs text-muted-foreground">Jatuh Tempo</p>
              <p className="font-medium">{new Date(invoice.dueDate).toLocaleDateString("id-ID")}</p>
            </div>
          )}
          {invoice.notes && (
            <div className="col-span-2 sm:col-span-3">
              <p className="text-xs text-muted-foreground">Catatan</p>
              <p className="font-medium">{invoice.notes}</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* Item Invoice */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="rounded-xl border border-border bg-card p-6">
        <h3 className="text-base font-semibold mb-4">Item Invoice</h3>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Deskripsi</TableHead>
              <TableHead>Kode Part</TableHead>
              <TableHead className="text-center">Qty</TableHead>
              <TableHead className="text-right">Harga Satuan</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoice.items.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Tidak ada item.</TableCell></TableRow>
            ) : (
              invoice.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.description}</TableCell>
                  <TableCell className="font-mono text-xs">{item.sparePart?.partCode || "-"}</TableCell>
                  <TableCell className="text-center">{item.quantity}</TableCell>
                  <TableCell className="text-right font-mono text-xs">Rp {item.unitPrice.toLocaleString("id-ID")}</TableCell>
                  <TableCell className="text-right font-mono text-xs">Rp {item.totalPrice.toLocaleString("id-ID")}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <div className="mt-4 flex justify-end">
          <div className="w-full sm:w-64 space-y-1.5 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="font-mono">Rp {invoice.subtotal.toLocaleString("id-ID")}</span></div>
            <div className="flex justify-between border-t border-border pt-2">
              <span className="font-bold">Grand Total</span>
              <span className="font-bold font-mono">Rp {invoice.grandTotal.toLocaleString("id-ID")}</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Buyer: Kirim Bukti Bayar */}
      {canSubmitProof && !buyerAlreadySubmitted && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-6 space-y-3">
          <h3 className="text-base font-semibold text-blue-700 dark:text-blue-400">Tagihan dari ISS</h3>
          <p className="text-sm text-muted-foreground">
            Silakan lakukan transfer sesuai tagihan, kemudian upload bukti transfer untuk dikonfirmasi Finance ISS.
          </p>
          <div className="bg-card rounded-lg border border-border p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Total yang harus dibayar</p>
              <p className="text-2xl font-bold font-mono">Rp {invoice.grandTotal.toLocaleString("id-ID")}</p>
            </div>
          </div>
          <Button onClick={() => setShowProofDialog(true)} className="bg-blue-600 hover:bg-blue-700 text-white">
            <Send className="w-4 h-4 mr-2" />
            Kirim Bukti Bayar
          </Button>
        </motion.div>
      )}

      {/* Buyer: Already submitted, waiting */}
      {buyerAlreadySubmitted && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-6 space-y-3">
          <div className="flex items-center gap-3">
            <Clock className="w-6 h-6 text-orange-500" />
            <div>
              <h3 className="font-semibold text-orange-700 dark:text-orange-400">Bukti Bayar Sudah Dikirim</h3>
              <p className="text-sm text-muted-foreground">Menunggu konfirmasi pembayaran dari Finance ISS.</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Finance: Lihat bukti bayar dari buyer dan konfirmasi */}
      {financeCanConfirmCustomer && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-6 space-y-4">
          <h3 className="text-base font-semibold text-orange-700 dark:text-orange-400">Bukti Bayar dari Cabang</h3>
          <p className="text-sm text-muted-foreground">Cabang sudah mengirimkan bukti transfer. Verifikasi dan konfirmasi pembayaran.</p>
          {invoice.attachmentUrl ? (
            <div>
              <p className="text-xs text-muted-foreground mb-2">Bukti Transfer yang Dikirim</p>
              <img src={invoice.attachmentUrl} alt="Bukti bayar" className="max-w-sm rounded-lg border border-border" />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground italic">Tidak ada gambar bukti yang dilampirkan.</p>
          )}
          {invoice.notes && (
            <div>
              <p className="text-xs text-muted-foreground">Catatan dari Cabang</p>
              <p className="text-sm">{invoice.notes}</p>
            </div>
          )}
          <div className="bg-card rounded-lg border border-border p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Total Tagihan</p>
              <p className="text-2xl font-bold font-mono">Rp {invoice.grandTotal.toLocaleString("id-ID")}</p>
            </div>
          </div>
          <Button onClick={handleConfirmCustomerPay} disabled={paying} className="bg-green-600 hover:bg-green-700 text-white">
            {paying ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
            Konfirmasi Pembayaran Lunas
          </Button>
        </motion.div>
      )}

      {/* Finance: Aksi bayar (untuk SUPPLIER invoice atau CUSTOMER di ISSUED) */}
      {canPay && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="rounded-xl border border-green-500/30 bg-green-500/5 p-6 space-y-3">
          <h3 className="text-base font-semibold text-green-700 dark:text-green-400">Proses Pembayaran</h3>
          <p className="text-sm text-muted-foreground">
            {isCustomerInvoice
              ? "Tandai invoice tagihan ini sebagai lunas setelah pembayaran dari cabang diterima."
              : "Invoice ini sudah diterbitkan oleh supplier. Setelah transfer selesai dilakukan, tandai invoice sebagai lunas."}
          </p>
          <div className="bg-card rounded-lg border border-border p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Total yang harus dibayar</p>
              <p className="text-2xl font-bold font-mono">Rp {invoice.grandTotal.toLocaleString("id-ID")}</p>
            </div>
          </div>
          <Button onClick={() => setShowPayDialog(true)} className="bg-green-600 hover:bg-green-700 text-white">
            <CreditCard className="w-4 h-4 mr-2" />
            Tandai Sudah Dibayar / Transfer
          </Button>
        </motion.div>
      )}

      {/* PAID section */}
      {invoice.status === "PAID" && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="rounded-xl border border-green-500/30 bg-green-500/5 p-6 space-y-3">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-green-600" />
            <div>
              <h3 className="font-semibold text-green-700 dark:text-green-400">Invoice Lunas</h3>
              <p className="text-sm text-muted-foreground">Pembayaran sudah dikonfirmasi untuk invoice ini.</p>
            </div>
          </div>
          {!isBuyer && invoice.attachmentUrl && (
            <div>
              <p className="text-xs text-muted-foreground mb-2">Bukti Pembayaran</p>
              <img src={invoice.attachmentUrl} alt="Bukti bayar" className="max-w-sm rounded-lg border border-border" />
            </div>
          )}
          {invoice.notes && (
            <div>
              <p className="text-xs text-muted-foreground">Catatan Pembayaran</p>
              <p className="text-sm">{invoice.notes}</p>
            </div>
          )}
        </motion.div>
      )}

      {/* Dialog: Finance konfirmasi lunas */}
      <Dialog open={showPayDialog} onOpenChange={(open) => { if (!open && !paying) { setShowPayDialog(false); setProofPreview(null); setProofBase64(null); setPayNotes(""); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Konfirmasi Pembayaran</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <p className="text-sm font-medium mb-2">Bukti Transfer <span className="text-muted-foreground">(opsional)</span></p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={handleFileChange}
              />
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
              <span className="font-bold font-mono">Rp {invoice.grandTotal.toLocaleString("id-ID")}</span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPayDialog(false)} disabled={paying}>Batal</Button>
            <Button onClick={handlePay} disabled={paying} className="bg-green-600 hover:bg-green-700 text-white">
              {paying ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
              Konfirmasi Lunas
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: Buyer kirim bukti bayar */}
      <Dialog open={showProofDialog} onOpenChange={(open) => { if (!open && !submittingProof) { setShowProofDialog(false); setProofImgPreview(null); setProofImgBase64(null); setProofNotes(""); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Kirim Bukti Bayar</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <p className="text-sm font-medium mb-2">Bukti Transfer <span className="text-destructive">*</span></p>
              <input
                ref={proofFileInputRef}
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={handleProofFileChange}
              />
              <div
                onClick={() => proofFileInputRef.current?.click()}
                className="border-2 border-dashed border-border rounded-lg p-4 cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors text-center"
              >
                {proofImgPreview ? (
                  <img src={proofImgPreview} alt="Preview" className="max-h-48 mx-auto rounded-lg object-contain" />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <ImageIcon className="w-10 h-10" />
                    <p className="text-sm">Klik untuk upload foto/screenshot bukti transfer</p>
                    <p className="text-xs">JPG, PNG, PDF</p>
                  </div>
                )}
              </div>
              {proofImgPreview && (
                <Button variant="ghost" size="sm" className="mt-2 text-xs" onClick={() => { setProofImgPreview(null); setProofImgBase64(null); if (proofFileInputRef.current) proofFileInputRef.current.value = ""; }}>
                  Hapus gambar
                </Button>
              )}
            </div>
            <div>
              <p className="text-sm font-medium mb-2">Catatan <span className="text-muted-foreground">(opsional)</span></p>
              <Textarea
                placeholder="Contoh: Sudah transfer via BCA tgl 14 Mei 2026..."
                value={proofNotes}
                onChange={(e) => setProofNotes(e.target.value)}
                rows={3}
              />
            </div>
            <div className="rounded-lg bg-muted/50 p-3 flex justify-between text-sm">
              <span className="text-muted-foreground">Total Tagihan</span>
              <span className="font-bold font-mono">Rp {invoice.grandTotal.toLocaleString("id-ID")}</span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowProofDialog(false)} disabled={submittingProof}>Batal</Button>
            <Button onClick={handleSubmitProof} disabled={submittingProof || !proofImgBase64} className="bg-blue-600 hover:bg-blue-700 text-white">
              {submittingProof ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
              Kirim Bukti Bayar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
