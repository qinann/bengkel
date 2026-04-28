import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, Check, X, FileText, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/hooks/useAuth";

type PrDetail = {
  id: number;
  prNo: string;
  prDate: string;
  priority: "URGENT" | "HIGH" | "NORMAL" | "LOW";
  status: "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED";
  reason: string | null;
  estimatedCost: number;
  approvalNote: string | null;
  branch: { id: number; name: string };
  warehouse: { id: number; name: string };
  requester: { id: number; fullName: string };
  approver?: { fullName: string };
  items: {
    id: number;
    sparePart: { id: number; partCode: string; name: string };
    quantity: number;
  }[];
  workOrder?: { id: number; woNumber: string };
  createdAt: string;
  updatedAt: string;
};

const statusColors: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-700",
  SUBMITTED: "bg-blue-100 text-blue-700",
  APPROVED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
};

const priorityColors: Record<string, string> = {
  URGENT: "bg-red-100 text-red-700",
  HIGH: "bg-orange-100 text-orange-700",
  NORMAL: "bg-blue-100 text-blue-700",
  LOW: "bg-gray-100 text-gray-700",
};

export default function PurchaseRequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const [pr, setPr] = useState<PrDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [approvalNote, setApprovalNote] = useState("");
  const [submittingApproval, setSubmittingApproval] = useState(false);
  const [submittingCreatePo, setSubmittingCreatePo] = useState(false);

  const canApprove = pr?.status === "SUBMITTED" && [
    "SUPER_ADMIN_ISS",
    "ADMIN_OPERASIONAL_ISS",
    "ADMIN_CABANG",
    "MANAGEMENT_ISS",
  ].includes(user?.role || "");

  const canCreatePo = pr?.status === "APPROVED";

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError("");
    apiFetch<PrDetail>(`/purchase-requests/${id}`)
      .then(setPr)
      .catch(() => setError("Gagal memuat detail Purchase Request."))
      .finally(() => setLoading(false));
  }, [id]);

  const handleApprove = async () => {
    if (!id) return;
    setSubmittingApproval(true);
    try {
      const updated = await apiFetch<PrDetail>(`/purchase-requests/${id}/approve`, {
        method: "POST",
        body: JSON.stringify({ status: "APPROVED", approvalNote: approvalNote.trim() || undefined }),
      });
      setPr(updated);
      setApprovalNote("");
      toast({ title: "Sukses", description: "Purchase Request berhasil di-approve." });
    } catch {
      toast({ title: "Error", description: "Gagal meng-approve Purchase Request.", variant: "destructive" });
    } finally {
      setSubmittingApproval(false);
    }
  };

  const handleReject = async () => {
    if (!id) return;
    setSubmittingApproval(true);
    try {
      const updated = await apiFetch<PrDetail>(`/purchase-requests/${id}/approve`, {
        method: "POST",
        body: JSON.stringify({ status: "REJECTED", approvalNote: approvalNote.trim() || undefined }),
      });
      setPr(updated);
      setApprovalNote("");
      toast({ title: "Sukses", description: "Purchase Request berhasil di-reject." });
    } catch {
      toast({ title: "Error", description: "Gagal mereject Purchase Request.", variant: "destructive" });
    } finally {
      setSubmittingApproval(false);
    }
  };

  const handleCreatePO = async () => {
    if (!id) return;
    setSubmittingCreatePo(true);
    try {
      const po = await apiFetch<{ id: number; poNumber: string }>(`/purchase-requests/${id}/create-po`, {
        method: "POST",
      });
      toast({ title: "Sukses", description: `PO ${po.poNumber} berhasil dibuat.` });
      navigate(`/admin/purchase-orders/${po.id}`);
    } catch {
      toast({ title: "Error", description: "Gagal membuat PO dari PR.", variant: "destructive" });
    } finally {
      setSubmittingCreatePo(false);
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
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </Button>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={`PR: ${pr.prNo}`}
        description={`Purchase Request dari ${pr.requester.fullName}`}
      >
        <Button variant="outline" onClick={() => navigate("/admin/purchase-requests")}>
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </Button>
      </PageHeader>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div className="rounded-xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div>
              <p className="text-sm text-muted-foreground">Status</p>
              <Badge className={statusColors[pr.status]}>{pr.status}</Badge>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Prioritas</p>
              <Badge className={priorityColors[pr.priority]}>{pr.priority}</Badge>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Tanggal PR</p>
              <p className="font-medium">{new Date(pr.prDate).toLocaleDateString("id-ID")}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Cabang</p>
              <p className="font-medium">{pr.branch?.name || "-"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Gudang</p>
              <p className="font-medium">{pr.warehouse?.name || "-"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Estimasi Biaya</p>
              <p className="font-medium">Rp {pr.estimatedCost.toLocaleString("id-ID")}</p>
            </div>
          </div>

          {pr.reason && (
            <div>
              <p className="text-sm text-muted-foreground">Alasan / Keterangan</p>
              <p className="font-medium">{pr.reason}</p>
            </div>
          )}

          <div className="flex gap-4 flex-wrap">
            <div>
              <p className="text-sm text-muted-foreground">Pemohon</p>
              <p className="font-medium">{pr.requester?.fullName || "-"}</p>
            </div>
            {pr.approver && (
              <div>
                <p className="text-sm text-muted-foreground">Approver</p>
                <p className="font-medium">{pr.approver.fullName}</p>
              </div>
            )}
            {pr.approvalNote && (
              <div>
                <p className="text-sm text-muted-foreground">Catatan Approval</p>
                <p className="font-medium">{pr.approvalNote}</p>
              </div>
            )}
            {pr.workOrder && (
              <div>
                <p className="text-sm text-muted-foreground">Work Order</p>
                <p className="font-medium">{pr.workOrder.woNumber}</p>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 space-y-4">
          <h3 className="text-lg font-semibold">Item Purchase Request</h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kode Part</TableHead>
                <TableHead>Nama Suku Cadang</TableHead>
                <TableHead>Kuantitas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pr.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-8 text-muted-foreground">
                    Tidak ada item dalam PR ini.
                  </TableCell>
                </TableRow>
              ) : (
                pr.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-mono">{item.sparePart?.partCode || "-"}</TableCell>
                    <TableCell>{item.sparePart?.name || "-"}</TableCell>
                    <TableCell>{item.quantity}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {canApprove && (
          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <h3 className="text-lg font-semibold">Approval Workflow</h3>
            <div>
              <Textarea
                placeholder="Catatan approval (opsional)..."
                value={approvalNote}
                onChange={(e) => setApprovalNote(e.target.value)}
                rows={3}
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={handleApprove} disabled={submittingApproval}>
                {submittingApproval ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
                Approve
              </Button>
              <Button variant="destructive" onClick={handleReject} disabled={submittingApproval}>
                {submittingApproval ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <X className="w-4 h-4 mr-2" />}
                Reject
              </Button>
            </div>
          </div>
        )}

        {canCreatePo && (
          <div className="rounded-xl border border-green-200 bg-green-50 p-6 space-y-4">
            <h3 className="text-lg font-semibold text-green-800">Purchase Request Disetujui</h3>
            <p className="text-green-700">Purchase Request ini sudah disetujui dan siap untuk dibuatkan Purchase Order.</p>
            <Button onClick={handleCreatePO} disabled={submittingCreatePo}>
              {submittingCreatePo ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileText className="w-4 h-4 mr-2" />}
              Buat PO dari PR Ini
            </Button>
          </div>
        )}
      </motion.div>
    </div>
  );
}