import { useEffect, useState, useMemo } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Plus, Eye } from "lucide-react";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";
import { Link } from "react-router-dom";

type PurchaseRequestRow = {
  id: number;
  prNo: string;
  prDate: string;
  priority: "URGENT" | "HIGH" | "NORMAL" | "LOW";
  status: "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED";
  branch: { name: string };
  warehouse: { name: string };
  requester: { fullName: string };
  approver?: { fullName: string };
  items: { sparePart: { name: string; partCode: string }; quantity: number }[];
  estimatedCost: number;
};

const priorityColors: Record<string, string> = {
  URGENT: "text-red-600 bg-red-50",
  HIGH: "text-orange-600 bg-orange-50",
  NORMAL: "text-blue-600 bg-blue-50",
  LOW: "text-gray-600 bg-gray-50",
};

export default function PurchaseRequestsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [data, setData] = useState<PurchaseRequestRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (priorityFilter !== "all") params.set("priority", priorityFilter);
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  }, [search, statusFilter, priorityFilter]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    apiFetch<PurchaseRequestRow[]>(`/purchase-requests${query}`)
      .then((rows) => {
        if (cancelled) return;
        setData(rows);
      })
      .catch(() => {
        if (cancelled) return;
        setError("Gagal memuat data Purchase Request.");
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query]);

  return (
    <div>
      <PageHeader
        title="PURCHASE REQUESTS"
        description="Manajemen permintaan pembelian suku cadang"
      >
        <Button asChild>
          <Link to="/admin/purchase-requests/new">
            <Plus className="w-4 h-4" />
            Buat PR Baru
          </Link>
        </Button>
      </PageHeader>

      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cari nomor PR..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            <SelectItem value="DRAFT">Draft</SelectItem>
            <SelectItem value="SUBMITTED">Submitted</SelectItem>
            <SelectItem value="APPROVED">Approved</SelectItem>
            <SelectItem value="REJECTED">Rejected</SelectItem>
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter Prioritas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Prioritas</SelectItem>
            <SelectItem value="URGENT">Urgent</SelectItem>
            <SelectItem value="HIGH">High</SelectItem>
            <SelectItem value="NORMAL">Normal</SelectItem>
            <SelectItem value="LOW">Low</SelectItem>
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
                <TableHead>Pemohon</TableHead>
                <TableHead>Item</TableHead>
                <TableHead>Estimasi Biaya</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    Memuat data...
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-destructive">
                    {error}
                  </TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    Tidak ada Purchase Request ditemukan.
                  </TableCell>
                </TableRow>
              ) : (
                data.map((pr) => (
                  <TableRow key={pr.id}>
                    <TableCell className="font-mono font-medium">{pr.prNo}</TableCell>
                    <TableCell>{new Date(pr.prDate).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${priorityColors[pr.priority]}`}>
                        {pr.priority}
                      </span>
                    </TableCell>
                    <TableCell>{pr.branch?.name || "-"}</TableCell>
                    <TableCell>{pr.requester?.fullName || "-"}</TableCell>
                    <TableCell>{pr.items.length} item</TableCell>
                    <TableCell>Rp {pr.estimatedCost.toLocaleString("id-ID")}</TableCell>
                    <TableCell>{pr.status}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <Link to={`/admin/purchase-requests/${pr.id}`}>
                          <Eye className="w-4 h-4 mr-2" />
                          Lihat Detail
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </motion.div>
    </div>
  );
}