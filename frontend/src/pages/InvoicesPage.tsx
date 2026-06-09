import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Eye } from "lucide-react";
import { motion } from "framer-motion";
import { apiFetch } from "@/lib/api";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";

type InvoiceRow = {
  id: number;
  invoiceNo: string;
  invoiceDate: string;
  type: string;
  status: string;
  grandTotal: number;
  po?: { poNo: string; id: number };
  branch?: { name: string };
  supplier?: { supplierName: string };
  customer?: { companyName: string };
};

const statusLabel: Record<string, string> = {
  DRAFT: "Draft",
  ISSUED: "Diterbitkan",
  SUBMITTED: "Diajukan",
  APPROVED: "Disetujui",
  WAITING_PAYMENT: "Menunggu Pembayaran",
  PARTIALLY_PAID: "Dibayar Sebagian",
  PAID: "Lunas",
  OVERDUE: "Jatuh Tempo",
  CANCELLED: "Dibatalkan",
};

const statusVariant: Record<string, string> = {
  DRAFT: "bg-muted text-muted-foreground",
  ISSUED: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  WAITING_PAYMENT: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
  PARTIALLY_PAID: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300",
  PAID: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  OVERDUE: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  CANCELLED: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

const typeLabel: Record<string, string> = {
  SUPPLIER: "Supplier",
  CUSTOMER: "Tagihan Cabang",
  FINANCING: "Financing",
};

const BUYER_ROLES = ["ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG", "ADMIN_GUDANG"];

export default function InvoicesPage() {
  const { user } = useAuth();
  const role = user?.role ?? "";
  const isBuyer = BUYER_ROLES.includes(role);

  const [search, setSearch] = useState("");
  const [data, setData] = useState<InvoiceRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    apiFetch<InvoiceRow[]>("/invoices")
      .then((rows) => { if (!cancelled) setData(rows); })
      .catch(() => { if (!cancelled) setError("Gagal memuat data Invoice."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const filtered = data.filter((inv) =>
    inv.invoiceNo.toLowerCase().includes(search.toLowerCase()) ||
    (inv.po?.poNo ?? "").toLowerCase().includes(search.toLowerCase()) ||
    (inv.supplier?.supplierName ?? "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader title="INVOICE" description={isBuyer ? "Daftar tagihan dari ISS untuk cabang Anda" : "Daftar invoice dari Purchase Order"} />

      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cari nomor invoice atau PO..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nomor Invoice</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>PO Terkait</TableHead>
                {!isBuyer && <TableHead>Tipe</TableHead>}
                <TableHead>Pihak</TableHead>
                <TableHead className="text-right">Grand Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={isBuyer ? 7 : 8} className="text-center py-8 text-muted-foreground">Memuat data...</TableCell></TableRow>
              ) : error ? (
                <TableRow><TableCell colSpan={isBuyer ? 7 : 8} className="text-center py-8 text-destructive">{error}</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={isBuyer ? 7 : 8} className="text-center py-8 text-muted-foreground">Tidak ada invoice ditemukan.</TableCell></TableRow>
              ) : (
                filtered.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-mono font-medium text-xs">{inv.invoiceNo}</TableCell>
                    <TableCell className="text-sm">
                      {new Date(inv.invoiceDate).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {inv.po ? (
                        <Link to={`/admin/purchase-orders/${inv.po.id}`} className="text-primary hover:underline">
                          {inv.po.poNo}
                        </Link>
                      ) : "-"}
                    </TableCell>
                    {!isBuyer && (
                      <TableCell className="text-xs">
                        <Badge variant="outline">{typeLabel[inv.type] ?? inv.type}</Badge>
                      </TableCell>
                    )}
                    <TableCell className="text-sm">
                      {inv.supplier?.supplierName || inv.customer?.companyName || inv.branch?.name || "-"}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      Rp {inv.grandTotal.toLocaleString("id-ID")}
                    </TableCell>
                    <TableCell>
                      <Badge className={`${statusVariant[inv.status] ?? "bg-muted text-muted-foreground"} border-0 text-xs`}>
                        {statusLabel[inv.status] ?? inv.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <Link to={`/admin/invoices/${inv.id}`}>
                          <Eye className="w-4 h-4 mr-1" /> Lihat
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
