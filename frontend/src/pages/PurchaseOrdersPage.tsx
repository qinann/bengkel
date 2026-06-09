import { useEffect, useState, useMemo } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Plus } from "lucide-react";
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
            <SelectItem value="SUBMITTED">Menunggu Admin</SelectItem>
            <SelectItem value="SENT_TO_SUPPLIER">Dikirim ke Supplier</SelectItem>
            <SelectItem value="CONFIRMED">Dikonfirmasi Supplier</SelectItem>
            <SelectItem value="PAID">Sudah Dibayar</SelectItem>
            <SelectItem value="CANCELLED">Dibatalkan</SelectItem>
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
                    <TableCell>
                      <Badge className={`border-0 text-xs ${
                        po.status === "DRAFT" ? "bg-muted text-muted-foreground" :
                        po.status === "SUBMITTED" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" :
                        po.status === "SENT_TO_SUPPLIER" ? "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300" :
                        po.status === "CONFIRMED" ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300" :
                        po.status === "PAID" ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" :
                        po.status === "CANCELLED" ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300" :
                        "bg-muted text-muted-foreground"
                      }`}>
                        {{
                          DRAFT: "Draft",
                          SUBMITTED: "Menunggu Admin",
                          SENT_TO_SUPPLIER: "Dikirim ke Supplier",
                          CONFIRMED: "Dikonfirmasi Supplier",
                          PAID: "Sudah Dibayar",
                          CANCELLED: "Dibatalkan",
                        }[po.status] ?? po.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <Link to={`/admin/purchase-orders/${po.id}`}>Lihat Detail</Link>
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
