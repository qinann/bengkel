import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  trend?: string;
  variant?: "default" | "warning" | "danger" | "success";
  className?: string;
}

const variantStyles = {
  default: "border-border",
  warning: "border-warning/30",
  danger: "border-destructive/30",
  success: "border-success/30",
};

const iconBg = {
  default: "bg-primary/10 text-primary",
  warning: "bg-warning/10 text-warning",
  danger: "bg-destructive/10 text-destructive",
  success: "bg-success/10 text-success",
};

export const StatCard = ({
  label,
  value,
  icon,
  trend,
  variant = "default",
  className,
}: StatCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", duration: 0.3, bounce: 0 }}
      className={cn(
        "rounded-xl border bg-card p-4 shadow-sm",
        variantStyles[variant],
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wider font-mono">
            {label}
          </p>
          <p className="text-2xl font-semibold font-mono tracking-tight text-foreground">
            {value}
          </p>
          {trend && (
            <p className="text-xs text-muted-foreground">{trend}</p>
          )}
        </div>
        <div className={cn("p-2 rounded-lg", iconBg[variant])}>{icon}</div>
      </div>
    </motion.div>
  );
};
