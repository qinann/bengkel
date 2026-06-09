import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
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
import { Loader2, Check, X, FileText, ArrowLeft, Pencil, Trash2, Send } from "lucide-react";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/hooks/useAuth";

type PrDetail = {
  id: number;
  prNo: string;
  prDate: string;
  priority: "URGENT" | "HIGH" | "NORMAL" | "LOW";
  status: "DRAFT" | "SUBMITTED" | "CABANG_APPROVED" | "APPROVED" | "REJECTED" | "CONVERTED_TO_PO";
  reason: string | null;
  estimatedCost: number;
  approvalNote: string | null;
  branch: { name: string };
  warehouse: { name: string };
  requester: { fullName: string };
  approver?: { fullName: string };
  items: {
    id: number;
    sparePart: { partCode: string; name: string; sellPrice: number; purchasePrice: number };
    quantity: number;
  }[];
  workOrder?: { workOrderNo: string };
  purchaseOrder?: { id: number; poNo: string };
};

const statusLabel: Record<string, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Diajukan",
  CABANG_APPROVED: "Diteruskan ke Admin CP",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
  CONVERTED_TO_PO: "Sudah jadi PO",
};

const statusVariant: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  SUBMITTED: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  CABANG_APPROVED: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300",
  APPROVED: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  REJECTED: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  CONVERTED_TO_PO: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
};

const priorityLabel: Record<string, string> = {
  URGENT: "Urgent",
  HIGH: "Tinggi",
  NORMAL: "Normal",
  LOW: "Rendah",
};

const priorityVariant: Record<string, string> = {
  URGENT: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  HIGH: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
  NORMAL: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  LOW: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
};

function InfoField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
      <div className="text-sm font-medium text-foreground">{value}</div>
    </div>
  );
}

export default function PurchaseRequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const [pr, setPr] = useState<PrDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const role = user?.role ?? "";
  const isSuperAdmin = ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"].includes(role);

  // ADMIN_CABANG bisa meneruskan PR ke Admin CP (PR harus SUBMITTED)
  const canForwardToCp =
    pr?.status === "SUBMITTED" &&
    ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG"].includes(role);

  // ADMIN_CUSTOMER_PUSAT (atau super admin) bisa approve/reject setelah CABANG_APPROVED
  const canApprove =
    ["SUBMITTED", "CABANG_APPROVED"].includes(pr?.status ?? "") &&
    ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CUSTOMER_PUSAT", "MANAGEMENT_ISS"].includes(role);

  const canEdit = pr?.status === "DRAFT";
  const canDelete = isSuperAdmin || pr?.status === "DRAFT";
  const canCreatePo = pr?.status === "APPROVED" && !pr?.purchaseOrder;

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError("");
    apiFetch<PrDetail>(`/purchase-requests/${id}`)
      .then(setPr)
      .catch(() => setError("Gagal memuat detail Purchase Request."))
      .finally(() => setLoading(false));
  }, [id]);

  const handleForwardToCp = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await apiFetch<PrDetail>(`/purchase-requests/${id}/forward-to-cp`, {
        method: "POST",
        body: JSON.stringify({ note: note.trim() || undefined }),
      });
      setPr(updated);
      setNote("");
      toast({ title: "Sukses", description: "PR berhasil diteruskan ke Admin Customer Pusat." });
    } catch {
      toast({ title: "Error", description: "Gagal meneruskan PR.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await apiFetch<PrDetail>(`/purchase-requests/${id}/approve`, {
        method: "POST",
        body: JSON.stringify({ status: "APPROVED", approvalNote: note.trim() || undefined }),
      });
      setPr(updated);
      setNote("");
      toast({ title: "Sukses", description: "Purchase Request berhasil disetujui." });
    } catch {
      toast({ title: "Error", description: "Gagal menyetujui Purchase Request.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const updated = await apiFetch<PrDetail>(`/purchase-requests/${id}/approve`, {
        method: "POST",
        body: JSON.stringify({ status: "REJECTED", approvalNote: note.trim() || undefined }),
      });
      setPr(updated);
      setNote("");
      toast({ title: "Sukses", description: "Purchase Request ditolak." });
    } catch {
      toast({ title: "Error", description: "Gagal menolak Purchase Request.", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      await apiFetch(`/purchase-requests/${id}`, { method: "DELETE" });
      toast({ title: "Sukses", description: "Purchase Request berhasil dihapus." });
      navigate("/admin/purchase-requests");
    } catch {
      toast({ title: "Error", description: "Gagal menghapus Purchase Request.", variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  const handleCreatePO = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const po = await apiFetch<{ id: number; poNo: string }>(`/purchase-requests/${id}/create-po`, {
        method: "POST",
      });
      toast({ title: "Sukses", description: `PO ${po.poNo} berhasil dibuat.` });
      navigate("/admin/purchase-requests");
    } catch {
      toast({ title: "Error", description: "Gagal membuat PO dari PR ini.", variant: "destructive" });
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

  if (error || !pr) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-destructive">{error || "Purchase Request tidak ditemukan."}</p>
        <Button variant="outline" onClick={() => navigate("/admin/purchase-requests")}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Kembali
        </Button>
      </div>
    );
  }

  const totalHarga = pr.items.reduce((sum, item) => sum + item.sparePart.sellPrice * item.quantity, 0);

  return (
    <div>
      <PageHeader title={`PR: ${pr.prNo}`} description={`Purchase Request dari ${pr.requester.fullName}`}>
        <div className="flex items-center gap-2">
          {canEdit && (
            <Button variant="outline" onClick={() => navigate(`/admin/purchase-requests/${id}/edit`)}>
              <Pencil className="w-4 h-4 mr-2" />
              Edit
            </Button>
          )}
          {canDelete && (
            <Button
              variant="outline"
              className="text-destructive border-destructive/40 hover:bg-destructive/10"
              onClick={() => setShowDeleteDialog(true)}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Hapus
            </Button>
          )}
          <Button variant="outline" onClick={() => navigate("/admin/purchase-requests")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Kembali
          </Button>
        </div>
      </PageHeader>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        {/* Info utama */}
        <div className="rounded-xl border border-border bg-card p-6 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <InfoField
              label="Status"
              value={
                <Badge className={`${statusVariant[pr.status]} border-0 font-medium`}>
                  {statusLabel[pr.status]}
                </Badge>
              }
            />
            <InfoField
              label="Prioritas"
              value={
                <Badge className={`${priorityVariant[pr.priority]} border-0 font-medium`}>
                  {priorityLabel[pr.priority]}
                </Badge>
              }
            />
            <InfoField
              label="Tanggal PR"
              value={new Date(pr.prDate).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            />
            <InfoField label="Cabang" value={pr.branch?.name || "-"} />
            <InfoField label="Gudang" value={pr.warehouse?.name || "-"} />
            <InfoField
              label="Estimasi Biaya"
              value={<span className="font-mono">Rp {pr.estimatedCost.toLocaleString("id-ID")}</span>}
            />
          </div>

          <div className="border-t border-border pt-4 grid grid-cols-2 sm:grid-cols-3 gap-4">
            <InfoField label="Pemohon" value={pr.requester?.fullName || "-"} />
            {pr.approver && <InfoField label="Diproses oleh" value={pr.approver.fullName} />}
            {pr.workOrder && <InfoField label="Work Order" value={pr.workOrder.workOrderNo} />}
            {pr.purchaseOrder && <InfoField label="Purchase Order" value={pr.purchaseOrder.poNo} />}
          </div>

          {pr.reason && (
            <div className="border-t border-border pt-4">
              <InfoField label="Alasan / Keterangan" value={pr.reason} />
            </div>
          )}

          {pr.approvalNote && (
            <div className="border-t border-border pt-4">
              <InfoField label="Catatan" value={pr.approvalNote} />
            </div>
          )}
        </div>

        {/* Tabel item */}
        <div className="rounded-xl border border-border bg-card p-6 space-y-4">
          <h3 className="text-base font-semibold">Item Purchase Request</h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-32">Kode Part</TableHead>
                <TableHead>Nama Suku Cadang</TableHead>
                <TableHead className="text-center w-20">Qty</TableHead>
                <TableHead className="text-right w-36">Harga Satuan (Rp)</TableHead>
                <TableHead className="text-right w-36">Total Harga (Rp)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pr.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    Tidak ada item dalam PR ini.
                  </TableCell>
                </TableRow>
              ) : (
                pr.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-mono text-xs">{item.sparePart?.partCode || "-"}</TableCell>
                    <TableCell>{item.sparePart?.name || "-"}</TableCell>
                    <TableCell className="text-center">{item.quantity}</TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {item.sparePart.sellPrice.toLocaleString("id-ID")}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {(item.sparePart.sellPrice * item.quantity).toLocaleString("id-ID")}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          {pr.items.length > 0 && (
            <div className="flex justify-end border-t border-border pt-3 gap-4">
              <span className="text-sm text-muted-foreground">Total Harga:</span>
              <span className="font-mono font-semibold text-foreground">
                Rp {totalHarga.toLocaleString("id-ID")}
              </span>
            </div>
          )}
        </div>

        {/* ADMIN_CABANG: Teruskan ke Admin Customer Pusat */}
        {canForwardToCp && (
          <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/5 p-6 space-y-4">
            <h3 className="text-base font-semibold text-yellow-700 dark:text-yellow-400">
              Teruskan ke Admin Customer Pusat
            </h3>
            <p className="text-sm text-muted-foreground">
              Setelah diteruskan, PR ini akan menunggu persetujuan dari Admin Customer Pusat.
            </p>
            <Textarea
              placeholder="Catatan untuk Admin Customer Pusat (opsional)..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
            />
            <div className="flex gap-2">
              <Button
                onClick={handleForwardToCp}
                disabled={submitting}
                className="bg-yellow-600 hover:bg-yellow-700 text-white"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Send className="w-4 h-4 mr-2" />
                )}
                Teruskan ke Admin Customer Pusat
              </Button>
              <Button variant="destructive" onClick={handleReject} disabled={submitting}>
                {submitting ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <X className="w-4 h-4 mr-2" />
                )}
                Tolak
              </Button>
            </div>
          </div>
        )}

        {/* ADMIN_CUSTOMER_PUSAT: Approve / Reject */}
        {canApprove && (
          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <h3 className="text-base font-semibold">
              {pr.status === "CABANG_APPROVED"
                ? "Persetujuan Admin Customer Pusat"
                : "Persetujuan"}
            </h3>
            {pr.status === "CABANG_APPROVED" && (
              <p className="text-sm text-muted-foreground">
                PR ini telah diteruskan oleh Admin Cabang dan menunggu persetujuan Anda.
              </p>
            )}
            <Textarea
              placeholder="Catatan persetujuan (opsional)..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
            />
            <div className="flex gap-2">
              <Button onClick={handleApprove} disabled={submitting}>
                {submitting ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Check className="w-4 h-4 mr-2" />
                )}
                Setujui
              </Button>
              <Button variant="destructive" onClick={handleReject} disabled={submitting}>
                {submitting ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <X className="w-4 h-4 mr-2" />
                )}
                Tolak
              </Button>
            </div>
          </div>
        )}

        {/* Create PO */}
        {canCreatePo && (
          <div className="rounded-xl border border-green-500/30 bg-green-500/5 p-6 space-y-3">
            <h3 className="text-base font-semibold text-green-700 dark:text-green-400">
              PR Disetujui — Siap Dibuat PO
            </h3>
            <p className="text-sm text-muted-foreground">
              Purchase Request ini sudah disetujui. Klik tombol di bawah untuk membuat Purchase Order.
            </p>
            <Button onClick={handleCreatePO} disabled={submitting}>
              {submitting ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <FileText className="w-4 h-4 mr-2" />
              )}
              Buat Purchase Order
            </Button>
          </div>
        )}

        {/* View existing PO */}
        {pr.purchaseOrder && (
          <div className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-6 space-y-3">
            <h3 className="text-base font-semibold text-purple-700 dark:text-purple-400">
              Purchase Order Sudah Dibuat
            </h3>
            <p className="text-sm text-muted-foreground">
              PR ini sudah dikonversi menjadi Purchase Order <span className="font-mono font-medium">{pr.purchaseOrder.poNo}</span>.
            </p>
            <Button variant="outline" onClick={() => navigate(`/admin/purchase-orders/${pr.purchaseOrder!.id}`)}>
              <FileText className="w-4 h-4 mr-2" />
              Lihat Purchase Order
            </Button>
          </div>
        )}
      </motion.div>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Purchase Request?</AlertDialogTitle>
            <AlertDialogDescription>
              PR <span className="font-mono font-medium">{pr.prNo}</span> akan dihapus permanen dan tidak bisa dikembalikan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? "Menghapus..." : "Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
