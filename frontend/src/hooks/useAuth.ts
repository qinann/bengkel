import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/api";

export type User = {
  id: number;
  username: string;
  fullName: string;
  role: string;
  branch: { id: number; name: string } | null;
  warehouseId?: number | null;
  warehouse?: { id: number; name: string } | null;
  customer: { id: number; companyName: string } | null;
};

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    apiFetch<User>("/auth/me")
      .then((data) => {
        if (!cancelled) {
          setUser(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUser(null);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { user, loading };
}
