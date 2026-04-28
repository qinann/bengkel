import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const statusStyles: Record<string, string> = {
  aktif: "bg-success/10 border-success/50 text-success",
  tersedia: "bg-success/10 border-success/50 text-success",
  selesai: "bg-success/10 border-success/50 text-success",
  maintenance: "bg-warning/10 border-warning/50 text-warning",
  dalam_proses: "bg-primary/10 border-primary/50 text-primary",
  menunggu: "bg-warning/10 border-warning/50 text-warning",
  stok_rendah: "bg-warning/10 border-warning/50 text-warning",
  terjadwal: "bg-primary/10 border-primary/50 text-primary",
  nonaktif: "bg-muted border-border text-muted-foreground",
  habis: "bg-destructive/10 border-destructive/50 text-destructive",
  terlambat: "bg-destructive/10 border-destructive/50 text-destructive",
};

const statusLabels: Record<string, string> = {
  aktif: "AKTIF",
  tersedia: "TERSEDIA",
  selesai: "SELESAI",
  maintenance: "MAINTENANCE",
  dalam_proses: "DALAM PROSES",
  menunggu: "MENUNGGU",
  stok_rendah: "STOK RENDAH",
  terjadwal: "TERJADWAL",
  nonaktif: "NONAKTIF",
  habis: "HABIS",
  terlambat: "TERLAMBAT",
};

export const StatusBadge = ({ status, className }: StatusBadgeProps) => {
  const style = statusStyles[status] || statusStyles.nonaktif;
  const label = statusLabels[status] || status.replace(/_/g, " ").toUpperCase();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border font-mono text-xs uppercase tracking-wider",
        style,
        className
      )}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
};
