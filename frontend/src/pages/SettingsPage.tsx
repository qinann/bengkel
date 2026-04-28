import { PageHeader } from "@/components/PageHeader";
import { apiFetch } from "@/lib/api";
import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";

export default function SettingsPage() {
  const [role, setRole] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ role: string }>("/auth/me")
      .then((me) => {
        if (cancelled) return;
        setRole(me.role);
      })
      .catch(() => {
        if (cancelled) return;
        setRole("");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const rows = useMemo(() => {
    if (role === "FINANCE_ISS") {
      return [
        { key: "approval_invoice", label: "Approval Invoice", value: "ON" },
        { key: "export_format", label: "Format Ekspor", value: "PDF + Excel" },
        { key: "auto_reminder", label: "Pengingat Jatuh Tempo", value: "7 hari" },
      ];
    }
    if (role === "SUPPLIER") {
      return [
        { key: "sla", label: "SLA Pengiriman", value: "2 hari" },
        { key: "notif_po", label: "Notifikasi PO", value: "Email" },
        { key: "price_update", label: "Update Harga", value: "Manual" },
      ];
    }
    return [
      { key: "maintenance_reminder", label: "Pengingat Perawatan", value: "ON" },
      { key: "low_stock_threshold", label: "Ambang Stok Rendah", value: "Sesuai Min. Stock" },
      { key: "audit_log", label: "Audit Log", value: "Tersimpan 90 hari" },
    ];
  }, [role]);

  return (
    <div>
      <PageHeader title="PENGATURAN" description="Konfigurasi sistem" />
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border">
          <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">Konfigurasi (Dummy)</h3>
        </div>
        <div className="divide-y divide-border">
          {rows.map((r) => (
            <div key={r.key} className="p-4 flex items-center justify-between">
              <p className="text-sm text-foreground">{r.label}</p>
              <p className="text-xs font-mono text-muted-foreground">{r.value}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
