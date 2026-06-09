import { useState, useEffect, useMemo } from "react";
import { PageHeader } from "@/components/PageHeader";
import { apiFetch } from "@/lib/api";
import {
  Calendar, Clock, CheckCircle2, AlertTriangle, Wrench,
  List, ChevronLeft, ChevronRight,
} from "lucide-react";
import { motion } from "framer-motion";

type WOSparePart = {
  id: number;
  sparePartId: number;
  sparePart: { id: number; partCode: string; name: string; unit: string } | null;
  quantity: number;
  scheduleIntervalDays: number | null;
  scheduleIntervalKm: number | null;
};

type WorkOrder = {
  id: number;
  workOrderNo: string;
  vehicle: { id: number; plateNumber: string; brand: string; model: string; lastKm: number } | null;
  branch: { id: number; name: string } | null;
  status: string;
  completedAt: string | null;
  createdAt: string;
  spareParts: WOSparePart[];
};

type ScheduleItem = {
  key: string;
  workOrderNo: string;
  plateNumber: string;
  vehicleLabel: string;
  branchName: string;
  partCode: string;
  sparePartName: string;
  quantity: number;
  unit: string;
  nextDueDate: string | null;
  nextDueKm: number | null;
  currentKm: number;
  intervalDays: number | null;
  intervalKm: number | null;
};

function daysUntil(dateStr: string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function statusOf(item: ScheduleItem): "overdue" | "soon" | "ok" {
  if (item.nextDueDate) {
    const days = daysUntil(item.nextDueDate);
    if (days < 0) return "overdue";
    if (days <= 7) return "soon";
  }
  return "ok";
}

function buildScheduleItems(workOrders: WorkOrder[]): ScheduleItem[] {
  const items: ScheduleItem[] = [];
  for (const wo of workOrders) {
    for (const sp of wo.spareParts) {
      if (!sp.scheduleIntervalDays && !sp.scheduleIntervalKm) continue;
      const baseDate = wo.completedAt ?? wo.createdAt;
      const nextDueDate = sp.scheduleIntervalDays ? addDays(baseDate, sp.scheduleIntervalDays) : null;
      const nextDueKm =
        sp.scheduleIntervalKm != null && wo.vehicle
          ? wo.vehicle.lastKm + sp.scheduleIntervalKm
          : null;
      items.push({
        key: `${wo.id}-${sp.id}`,
        workOrderNo: wo.workOrderNo,
        plateNumber: wo.vehicle?.plateNumber ?? "—",
        vehicleLabel: wo.vehicle ? `${wo.vehicle.brand} ${wo.vehicle.model}`.trim() : "—",
        branchName: wo.branch?.name ?? "—",
        partCode: sp.sparePart?.partCode ?? "",
        sparePartName: sp.sparePart?.name ?? `Produk #${sp.sparePartId}`,
        quantity: sp.quantity,
        unit: sp.sparePart?.unit ?? "pcs",
        nextDueDate,
        nextDueKm,
        currentKm: wo.vehicle?.lastKm ?? 0,
        intervalDays: sp.scheduleIntervalDays,
        intervalKm: sp.scheduleIntervalKm,
      });
    }
  }
  items.sort((a, b) => {
    if (a.nextDueDate && b.nextDueDate)
      return new Date(a.nextDueDate).getTime() - new Date(b.nextDueDate).getTime();
    if (a.nextDueDate) return -1;
    if (b.nextDueDate) return 1;
    return 0;
  });
  return items;
}

function ScheduleItemRow({ item }: { item: ScheduleItem }) {
  const status = statusOf(item);
  const days = item.nextDueDate ? daysUntil(item.nextDueDate) : null;
  const kmRemaining = item.nextDueKm != null ? item.nextDueKm - item.currentKm : null;

  return (
    <div className="p-4 flex items-start justify-between gap-3">
      <div className="flex-1 min-w-0">
        {/* Kendaraan — utama */}
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <span
            className={`font-mono text-sm font-semibold ${
              status === "overdue"
                ? "text-destructive"
                : status === "soon"
                ? "text-yellow-500"
                : "text-primary"
            }`}
          >
            {item.plateNumber}
          </span>
          <span className="text-sm text-foreground">{item.vehicleLabel}</span>
          <span className="text-xs text-muted-foreground">— {item.branchName}</span>
        </div>
        {/* Suku cadang — sekunder */}
        <div className="flex items-start gap-1.5">
          <Wrench className="w-3 h-3 shrink-0 text-muted-foreground mt-0.5" />
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs text-foreground/80">{item.sparePartName}</span>
            {item.partCode && (
              <span className="text-[10px] font-mono text-muted-foreground/60 bg-muted/40 px-1 py-0.5 rounded">
                {item.partCode}
              </span>
            )}
            <span className="text-xs text-muted-foreground">
              · {item.quantity} {item.unit}
            </span>
            {item.intervalDays && (
              <span className="text-xs text-muted-foreground">· {item.intervalDays} hari</span>
            )}
            {item.intervalKm && (
              <span className="text-xs text-muted-foreground">· {item.intervalKm.toLocaleString("id-ID")} km</span>
            )}
            <span className="text-[10px] text-muted-foreground/50 font-mono">{item.workOrderNo}</span>
          </div>
        </div>
      </div>
      <div className="text-right shrink-0 space-y-0.5">
        {days !== null && (
          <div
            className={`text-xs font-mono font-medium ${
              status === "overdue"
                ? "text-destructive"
                : status === "soon"
                ? "text-yellow-500"
                : "text-muted-foreground"
            }`}
          >
            {status === "overdue"
              ? `${Math.abs(days)} hari lalu`
              : days === 0
              ? "Hari ini"
              : `${days} hari lagi`}
          </div>
        )}
        {item.nextDueDate && (
          <div className="text-xs text-muted-foreground">
            {new Date(item.nextDueDate).toLocaleDateString("id-ID")}
          </div>
        )}
        {kmRemaining !== null && (
          <div
            className={`text-xs font-mono ${
              kmRemaining <= 0 ? "text-destructive" : "text-muted-foreground"
            }`}
          >
            {kmRemaining <= 0
              ? `${Math.abs(kmRemaining).toLocaleString("id-ID")} km terlewat`
              : `${kmRemaining.toLocaleString("id-ID")} km lagi`}
          </div>
        )}
      </div>
    </div>
  );
}

function ListView({ items }: { items: ScheduleItem[] }) {
  const overdue = items.filter((i) => statusOf(i) === "overdue");
  const soon = items.filter((i) => statusOf(i) === "soon");
  const ok = items.filter((i) => statusOf(i) === "ok");
  const upcoming = items.filter((i) => statusOf(i) !== "overdue");

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {overdue.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-xl border border-destructive/40 bg-card lg:col-span-2"
        >
          <div className="p-4 border-b border-destructive/20 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-destructive" />
            <h3 className="text-xs font-mono uppercase tracking-wider text-destructive">
              Terlambat ({overdue.length})
            </h3>
          </div>
          <div className="divide-y divide-border">
            {overdue.map((i) => <ScheduleItemRow key={i.key} item={i} />)}
          </div>
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { delay: 0.05 } }}
        className="rounded-xl border border-border bg-card"
      >
        <div className="p-4 border-b border-border flex items-center gap-2">
          <Calendar className="w-4 h-4 text-primary" />
          <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
            Jadwal Mendatang ({upcoming.length})
          </h3>
        </div>
        {upcoming.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground font-mono">
            Tidak ada jadwal mendatang
          </div>
        ) : (
          <div className="divide-y divide-border">
            {upcoming.map((i) => <ScheduleItemRow key={i.key} item={i} />)}
          </div>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { delay: 0.1 } }}
        className="rounded-xl border border-border bg-card p-4"
      >
        <div className="flex items-center gap-2 mb-4">
          <CheckCircle2 className="w-4 h-4 text-primary" />
          <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
            Ringkasan
          </h3>
        </div>
        <div className="space-y-3">
          <div className="flex justify-between items-center py-2 border-b border-border">
            <span className="text-xs text-muted-foreground">Total item terjadwal</span>
            <span className="font-mono text-sm text-foreground">{items.length}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-border">
            <span className="text-xs text-destructive">Terlambat</span>
            <span className="font-mono text-sm text-destructive">{overdue.length}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-border">
            <span className="text-xs text-yellow-500">Dalam 7 hari</span>
            <span className="font-mono text-sm text-yellow-500">{soon.length}</span>
          </div>
          <div className="flex justify-between items-center py-2">
            <span className="text-xs text-muted-foreground">Lebih dari 7 hari</span>
            <span className="font-mono text-sm text-foreground">{ok.length}</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

const DAY_NAMES = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

function CalendarView({ items }: { items: ScheduleItem[] }) {
  const now = new Date();
  const [currentMonth, setCurrentMonth] = useState(
    new Date(now.getFullYear(), now.getMonth(), 1)
  );
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const itemsByDate = useMemo(() => {
    const map = new Map<string, ScheduleItem[]>();
    for (const item of items) {
      if (!item.nextDueDate) continue;
      const key = item.nextDueDate.slice(0, 10);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    }
    return map;
  }, [items]);

  const days = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    let startDow = (firstDay.getDay() + 6) % 7; // Mon=0 … Sun=6
    const arr: (Date | null)[] = [];
    for (let i = 0; i < startDow; i++) arr.push(null);
    for (let d = 1; d <= lastDay.getDate(); d++) arr.push(new Date(year, month, d));
    while (arr.length % 7 !== 0) arr.push(null);
    return arr;
  }, [year, month]);

  const todayKey = now.toISOString().slice(0, 10);
  const selectedItems = selectedDateKey ? (itemsByDate.get(selectedDateKey) ?? []) : [];

  const prevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));

  const monthLabel = currentMonth.toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {/* Month nav */}
        <div className="p-4 border-b border-border flex items-center justify-between">
          <button
            onClick={prevMonth}
            className="p-1.5 rounded hover:bg-accent transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-mono uppercase tracking-wider capitalize">
            {monthLabel}
          </span>
          <button
            onClick={nextMonth}
            className="p-1.5 rounded hover:bg-accent transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 border-b border-border">
          {DAY_NAMES.map((d) => (
            <div
              key={d}
              className="py-2 text-center text-xs text-muted-foreground font-mono"
            >
              {d}
            </div>
          ))}
        </div>

        {/* Day cells */}
        <div className="grid grid-cols-7">
          {days.map((day, idx) => {
            if (!day) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="min-h-[72px] border-b border-r border-border/20 bg-muted/5"
                />
              );
            }
            const dateKey = day.toISOString().slice(0, 10);
            const dayItems = itemsByDate.get(dateKey) ?? [];
            const isToday = dateKey === todayKey;
            const isSelected = dateKey === selectedDateKey;
            const hasOverdue = dayItems.some((i) => statusOf(i) === "overdue");
            const hasSoon = !hasOverdue && dayItems.some((i) => statusOf(i) === "soon");

            return (
              <button
                key={dateKey}
                onClick={() =>
                  setSelectedDateKey(isSelected ? null : dateKey)
                }
                className={`min-h-[72px] p-2 text-left border-b border-r border-border/20 hover:bg-accent/40 transition-colors ${
                  isSelected ? "bg-accent" : ""
                }`}
              >
                <span
                  className={`text-xs font-mono w-6 h-6 flex items-center justify-center rounded-full ${
                    isToday
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground"
                  }`}
                >
                  {day.getDate()}
                </span>
                {dayItems.length > 0 && (
                  <div className="mt-1 space-y-0.5">
                    {dayItems.slice(0, 2).map((item) => (
                      <div
                        key={item.key}
                        className={`text-[10px] px-1 py-0.5 rounded leading-tight ${
                          statusOf(item) === "overdue"
                            ? "bg-destructive/20 text-destructive"
                            : statusOf(item) === "soon"
                            ? "bg-yellow-500/20 text-yellow-500"
                            : "bg-primary/20 text-primary"
                        }`}
                      >
                        <div className="truncate font-semibold font-mono">{item.plateNumber}</div>
                        <div className="truncate opacity-70">{item.sparePartName}</div>
                      </div>
                    ))}
                    {dayItems.length > 2 && (
                      <div className="text-[10px] text-muted-foreground pl-1">
                        +{dayItems.length - 2} lagi
                      </div>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="p-3 border-t border-border flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded bg-destructive/30" />
            <span className="text-xs text-muted-foreground">Terlambat</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded bg-yellow-500/30" />
            <span className="text-xs text-muted-foreground">Dalam 7 hari</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded bg-primary/30" />
            <span className="text-xs text-muted-foreground">Terjadwal</span>
          </div>
        </div>
      </div>

      {/* Selected date detail */}
      {selectedDateKey && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-border bg-card"
        >
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
              {new Date(selectedDateKey).toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </h3>
            <span className="text-xs text-muted-foreground">
              {selectedItems.length} item
            </span>
          </div>
          {selectedItems.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground font-mono">
              Tidak ada jadwal
            </div>
          ) : (
            <div className="divide-y divide-border">
              {selectedItems.map((i) => (
                <ScheduleItemRow key={i.key} item={i} />
              ))}
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}

export default function SchedulePage() {
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");

  useEffect(() => {
    apiFetch<WorkOrder[]>("/work-orders")
      .then((wos) => setItems(buildScheduleItems(wos)))
      .finally(() => setLoading(false));
  }, []);

  const empty = (
    <div className="flex items-center justify-center h-[300px] text-muted-foreground text-sm">
      <div className="text-center">
        <Calendar className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
        <p className="text-xs font-mono">Belum ada jadwal perawatan.</p>
        <p className="text-xs text-muted-foreground/60 mt-1">
          Isi "Jadwal Perbaikan Berikutnya" saat membuat work order perawatan.
        </p>
      </div>
    </div>
  );

  return (
    <div>
      <PageHeader
        title="JADWAL PERAWATAN"
        description="Jadwal penggantian dan perbaikan berdasarkan catatan work order"
      />

      {/* View toggle */}
      <div className="flex items-center gap-1 mb-4 p-1 rounded-lg border border-border bg-card w-fit">
        <button
          onClick={() => setViewMode("list")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono transition-colors ${
            viewMode === "list"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <List className="w-3.5 h-3.5" />
          List
        </button>
        <button
          onClick={() => setViewMode("calendar")}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono transition-colors ${
            viewMode === "calendar"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          Kalender
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Memuat...</p>
      ) : items.length === 0 ? (
        empty
      ) : viewMode === "list" ? (
        <ListView items={items} />
      ) : (
        <CalendarView items={items} />
      )}
    </div>
  );
}
