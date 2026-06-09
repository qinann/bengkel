import { useEffect, useState, useCallback } from "react";
import { apiFetch } from "@/lib/api";

export type NotificationCounts = {
  purchaseOrders: number;
  purchaseRequests: number;
  invoices: number;
  total: number;
};

const POLL_INTERVAL = 30_000;

export function useNotifications() {
  const [counts, setCounts] = useState<NotificationCounts>({
    purchaseOrders: 0,
    purchaseRequests: 0,
    invoices: 0,
    total: 0,
  });

  const fetchCounts = useCallback(() => {
    apiFetch<NotificationCounts>("/notifications/counts")
      .then((data) => setCounts(data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchCounts();
    const timer = setInterval(fetchCounts, POLL_INTERVAL);
    return () => clearInterval(timer);
  }, [fetchCounts]);

  return counts;
}
