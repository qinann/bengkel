import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Lock, User, KeyRound } from "lucide-react";
import { motion } from "framer-motion";
import { apiFetch, setToken } from "@/lib/api";

const DEMO_ACCOUNTS = [
  { label: "Super Admin", username: "admin" },
  { label: "Operasional", username: "operasional" },
  { label: "Finance", username: "finance" },
  { label: "Management", username: "management" },
  { label: "Customer", username: "customer" },
  { label: "Cabang", username: "cabang" },
  { label: "Teknisi", username: "teknisi" },
  { label: "Supplier", username: "supplier" },
  { label: "Bank", username: "bank" },
  { label: "Auditor", username: "auditor" },
];

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleQuickLogin = (u: string) => {
    setUsername(u);
    setPassword("admin123");
    setError("");
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const u = username.trim();
    const p = password.trim();
    if (!u || !p) return;

    setLoading(true);
    try {
      const result = await apiFetch<{ token: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username: u, password: p }),
      });
      setToken(result.token);
      setError("");
      navigate("/admin/dashboard");
    } catch {
      setError("Username atau password tidak valid.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl items-center px-6">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid w-full gap-8 rounded-3xl border border-border bg-card p-8 lg:grid-cols-[1.1fr_0.9fr]"
        >
          <div className="space-y-6">
            <div className="space-y-2">
              <Badge variant="secondary" className="w-fit">
                Admin Access
              </Badge>
              <h1 className="text-3xl font-semibold">Masuk ke Dashboard Admin</h1>
              <p className="text-sm text-muted-foreground">
                Gunakan akun admin untuk mengakses pengelolaan suku cadang, perawatan, dan laporan cabang.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-background p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Login Demo</p>
                  <p className="text-xs text-muted-foreground">Email: admin@gmail.com</p>
                  <p className="text-xs text-muted-foreground">Password: admin123</p>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-border bg-muted/30 p-5">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground">
                <KeyRound className="h-3.5 w-3.5" />
                Akses Cepat (Klik untuk isi otomatis)
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {DEMO_ACCOUNTS.map((acc) => (
                  <Button
                    key={acc.username}
                    variant="outline"
                    size="sm"
                    className="h-8 justify-start px-2 text-[11px] font-medium"
                    onClick={() => handleQuickLogin(acc.username)}
                  >
                    {acc.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-background p-6">
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label htmlFor="username">Email / Username</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder="cth. admin@gmail.com"
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Masukkan password"
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={!username.trim() || !password.trim() || loading}>
                Masuk Dashboard
              </Button>
              <Button type="button" variant="ghost" className="w-full" asChild>
                <Link to="/">Kembali ke Landing</Link>
              </Button>
            </form>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
