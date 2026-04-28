import { PageHeader } from "@/components/PageHeader";
import { motion } from "framer-motion";

export default function UsersPage() {
  const users = [
    { id: "u1", fullName: "Super Admin", email: "admin@gmail.com", role: "SUPER_ADMIN_ISS", status: "ACTIVE" },
    { id: "u2", fullName: "Admin Operasional", email: "operasional@gmail.com", role: "ADMIN_OPERASIONAL_ISS", status: "ACTIVE" },
    { id: "u3", fullName: "Finance", email: "finance@gmail.com", role: "FINANCE_ISS", status: "ACTIVE" },
    { id: "u4", fullName: "Management", email: "management@gmail.com", role: "MANAGEMENT_ISS", status: "ACTIVE" },
    { id: "u5", fullName: "Admin Customer Pusat", email: "customer@gmail.com", role: "ADMIN_CUSTOMER_PUSAT", status: "ACTIVE" },
    { id: "u6", fullName: "Admin Cabang", email: "cabang@gmail.com", role: "ADMIN_CABANG", status: "ACTIVE" },
    { id: "u7", fullName: "Teknisi", email: "teknisi@gmail.com", role: "TEKNISI", status: "ACTIVE" },
    { id: "u8", fullName: "Supplier", email: "supplier@gmail.com", role: "SUPPLIER", status: "ACTIVE" },
    { id: "u9", fullName: "Bank", email: "bank@gmail.com", role: "BANK", status: "ACTIVE" },
    { id: "u10", fullName: "Auditor", email: "auditor@gmail.com", role: "AUDITOR_VIEWER", status: "ACTIVE" },
  ];

  return (
    <div>
      <PageHeader title="PENGGUNA" description="Manajemen pengguna dan penetapan peran" />
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/20 text-muted-foreground">
              <tr className="h-10">
                <th className="px-4 text-left font-mono text-xs">NAMA</th>
                <th className="px-4 text-left font-mono text-xs">EMAIL</th>
                <th className="px-4 text-left font-mono text-xs">ROLE</th>
                <th className="px-4 text-left font-mono text-xs">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => (
                <tr key={u.id} className="h-12 hover:bg-muted/20 transition-colors">
                  <td className="px-4 text-foreground">{u.fullName}</td>
                  <td className="px-4 font-mono text-xs text-muted-foreground">{u.email}</td>
                  <td className="px-4 font-mono text-xs text-foreground">{u.role}</td>
                  <td className="px-4 font-mono text-xs text-muted-foreground">{u.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}
