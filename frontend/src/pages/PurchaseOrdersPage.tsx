import { useEffect, useState, useMemo } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Plus, FileDown } from "lucide-react";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";
import { Link } from "react-router-dom";

type PurchaseOrderRow = {
  id: number;
  poNo: string;
  poDate: string;
  type: "CUSTOMER_PO" | "SUPPLIER_PO";
  customer?: { companyName: string };
  supplier?: { supplierName: string };
  branch?: { name: string };
  grandTotal: number;
  status: string;
  items: {
    sparePart: { name: string; partCode: string };
    quantity: number;
    unitPrice: number;
  }[];
};

export default function PurchaseOrdersPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [data, setData] = useState<PurchaseOrderRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (typeFilter !== "all") params.set("type", typeFilter);
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  }, [search, statusFilter, typeFilter]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    apiFetch<PurchaseOrderRow[]>(`/purchase-orders${query}`)
      .then((rows) => {
        if (cancelled) return;
        setData(rows);
      })
      .catch(() => {
        if (cancelled) return;
        setError("Gagal memuat data Purchase Order.");
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query]);

  const handleDownloadPdf = (poId: number, poNo: string) => {
    window.open(`${import.meta.env.VITE_API_URL ?? "http://localhost:3001"}/purchase-orders/${poId}/pdf`, "_blank");
  };

  return (
    <div>
      <PageHeader
        title="PURCHASE ORDERS"
        description="Manajemen pesanan pembelian suku cadang dan layanan"
      >
        <Button asChild>
          <Link to="/admin/purchase-orders/new">
            <Plus className="w-4 h-4" />
            Buat PO Baru
          </Link>
        </Button>
      </PageHeader>

      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cari nomor PO, supplier, atau customer..."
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
            <SelectItem value="COMPLETED">Completed</SelectItem>
            <SelectItem value="CANCELLED">Cancelled</SelectItem>
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter Tipe" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Tipe</SelectItem>
            <SelectItem value="CUSTOMER_PO">Customer PO</SelectItem>
            <SelectItem value="SUPPLIER_PO">Supplier PO</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nomor PO</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Tipe</TableHead>
                <TableHead>Pihak Terkait</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    Memuat data...
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-destructive">
                    {error}
                  </TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    Tidak ada Purchase Order ditemukan.
                  </TableCell>
                </TableRow>
              ) : (
                data.map((po) => (
                  <TableRow key={po.id}>
                    <TableCell className="font-mono font-medium">{po.poNo}</TableCell>
                    <TableCell>{new Date(po.poDate).toLocaleDateString()}</TableCell>
                    <TableCell>{po.type === "CUSTOMER_PO" ? "Customer" : "Supplier"}</TableCell>
                    <TableCell>
                      {po.customer?.companyName || po.supplier?.supplierName || po.branch?.name || "-"}
                    </TableCell>
                    <TableCell>Rp {po.grandTotal.toLocaleString("id-ID")}</TableCell>
                    <TableCell>{po.status}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <Link to={`/admin/purchase-orders/${po.id}`}>Lihat Detail</Link>
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDownloadPdf(po.id, po.poNo)}>
                        <FileDown className="w-4 h-4 mr-2" />
                        PDF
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
