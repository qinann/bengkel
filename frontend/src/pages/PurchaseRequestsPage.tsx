import { useEffect, useState, useMemo } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
import { Search, Plus, Eye, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/components/ui/use-toast";

type PurchaseRequestRow = {
  id: number;
  prNo: string;
  prDate: string;
  priority: "URGENT" | "HIGH" | "NORMAL" | "LOW";
  status: "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED";
  branch: { name: string };
  warehouse: { name: string };
  requester: { fullName: string };
  items: { sparePart: { name: string; partCode: string }; quantity: number }[];
  estimatedCost: number;
};

const statusLabel: Record<string, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Diajukan",
  CABANG_APPROVED: "Menunggu CP",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
  CONVERTED_TO_PO: "Sudah PO",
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
  URGENT: "bg-red-100 text-red-700",
  HIGH: "bg-orange-100 text-orange-700",
  NORMAL: "bg-blue-100 text-blue-700",
  LOW: "bg-gray-100 text-gray-600",
};

export default function PurchaseRequestsPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const isSuperAdmin = ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"].includes(user?.role ?? "");
  const canDeleteRow = (pr: PurchaseRequestRow) =>
    isSuperAdmin || pr.status === "DRAFT";

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [data, setData] = useState<PurchaseRequestRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<PurchaseRequestRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (priorityFilter !== "all") params.set("priority", priorityFilter);
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  }, [search, statusFilter, priorityFilter]);

  const fetchData = () => {
    setLoading(true);
    setError("");
    apiFetch<PurchaseRequestRow[]>(`/purchase-requests${query}`)
      .then(setData)
      .catch(() => setError("Gagal memuat data Purchase Request."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    apiFetch<PurchaseRequestRow[]>(`/purchase-requests${query}`)
      .then((rows) => { if (!cancelled) setData(rows); })
      .catch(() => { if (!cancelled) setError("Gagal memuat data Purchase Request."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [query]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/purchase-requests/${deleteTarget.id}`, { method: "DELETE" });
      toast({ title: "Sukses", description: `PR ${deleteTarget.prNo} berhasil dihapus.` });
      setDeleteTarget(null);
      fetchData();
    } catch {
      toast({ title: "Error", description: "Gagal menghapus Purchase Request.", variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader title="PURCHASE REQUESTS" description="Manajemen permintaan pembelian suku cadang">
        <Button asChild>
          <Link to="/admin/purchase-requests/new">
            <Plus className="w-4 h-4 mr-2" />
            Buat PR Baru
          </Link>
        </Button>
      </PageHeader>

      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cari nomor PR..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Filter Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            <SelectItem value="DRAFT">Draft</SelectItem>
            <SelectItem value="SUBMITTED">Diajukan</SelectItem>
            <SelectItem value="CABANG_APPROVED">Menunggu CP</SelectItem>
            <SelectItem value="APPROVED">Disetujui</SelectItem>
            <SelectItem value="REJECTED">Ditolak</SelectItem>
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Filter Prioritas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Prioritas</SelectItem>
            <SelectItem value="URGENT">Urgent</SelectItem>
            <SelectItem value="HIGH">Tinggi</SelectItem>
            <SelectItem value="NORMAL">Normal</SelectItem>
            <SelectItem value="LOW">Rendah</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl border border-border bg-card overflow-hidden"
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nomor PR</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Prioritas</TableHead>
                <TableHead>Cabang</TableHead>
                <TableHead>Gudang</TableHead>
                <TableHead>Pemohon</TableHead>
                <TableHead className="text-center">Item</TableHead>
                <TableHead className="text-right">Estimasi Biaya</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">Memuat data...</TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-8 text-destructive">{error}</TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">Tidak ada Purchase Request ditemukan.</TableCell>
                </TableRow>
              ) : (
                data.map((pr) => (
                  <TableRow key={pr.id}>
                    <TableCell className="font-mono font-medium text-xs">{pr.prNo}</TableCell>
                    <TableCell className="text-sm">
                      {new Date(pr.prDate).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                    </TableCell>
                    <TableCell>
                      <Badge className={`${priorityVariant[pr.priority]} border-0 text-xs`}>
                        {priorityLabel[pr.priority]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{pr.branch?.name || "-"}</TableCell>
                    <TableCell className="text-sm">{pr.warehouse?.name || "-"}</TableCell>
                    <TableCell className="text-sm">{pr.requester?.fullName || "-"}</TableCell>
                    <TableCell className="text-center text-sm">{pr.items.length}</TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      Rp {pr.estimatedCost.toLocaleString("id-ID")}
                    </TableCell>
                    <TableCell>
                      <Badge className={`${statusVariant[pr.status]} border-0 text-xs`}>
                        {statusLabel[pr.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" asChild>
                          <Link to={`/admin/purchase-requests/${pr.id}`}>
                            <Eye className="w-4 h-4" />
                          </Link>
                        </Button>
                        {pr.status === "DRAFT" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/admin/purchase-requests/${pr.id}/edit`)}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </motion.div>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Purchase Request?</AlertDialogTitle>
            <AlertDialogDescription>
              PR <span className="font-mono font-medium">{deleteTarget?.prNo}</span> akan dihapus permanen dan tidak bisa dikembalikan.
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
