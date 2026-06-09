import { cn } from "@/lib/utils";

interface StockBadgeProps {
  quantity: number;
  minimum: number;
  className?: string;
}

export const StockBadge = ({ quantity, minimum, className }: StockBadgeProps) => {
  const isOut = quantity === 0;
  const isLow = quantity <= minimum;

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 px-3 py-1 rounded border font-mono text-xs tracking-tighter",
        isOut
          ? "bg-destructive/10 border-destructive/50 text-destructive"
          : isLow
          ? "bg-warning/10 border-warning/50 text-warning"
          : "bg-success/10 border-success/50 text-success",
        className
      )}
    >
      <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-current animate-status-pulse" />
      {isOut ? "0 HABIS" : isLow ? `${quantity} RENDAH` : `${quantity} TERSEDIA`}
    </div>
  );
};
