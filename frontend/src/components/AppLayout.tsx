import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Package,
  Wrench,
  Truck,
  Calendar,
  Warehouse,
  Building2,
  FileBarChart,
  Users,
  Settings,
  Bell,
  Search,
  ChevronLeft,
  Menu,
  LogOut,
  User as UserIcon,
  ChevronDown,
  ShoppingCart,
  FileText,
  Tags,
  Receipt,
  Factory,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/hooks/useNotifications";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import { apiFetch, clearToken } from "@/lib/api";
import { useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Me = {
  id: number;
  username: string;
  fullName: string;
  role: string;
  status: string;
  branch: { id: number; name: string } | null;
};

const roleLabels: Record<string, string> = {
  SUPER_ADMIN_ISS: "Super Admin",
  ADMIN_OPERASIONAL_ISS: "Admin Operasional",
  FINANCE_ISS: "Finance",
  MANAGEMENT_ISS: "Management",
  ADMIN_CUSTOMER_PUSAT: "Admin Customer",
  ADMIN_CABANG: "Admin Cabang",
  ADMIN_GUDANG: "Admin Gudang",
  TEKNISI: "Teknisi",
  SUPPLIER: "Supplier",
  BANK: "Bank",
  AUDITOR_VIEWER: "Auditor",
};

const navConfig = [
  { title: "Dashboard", url: "/admin/dashboard", icon: LayoutDashboard, roles: Object.keys(roleLabels) },
  {
    title: "Suku Cadang",
    url: "/admin/spare-parts",
    icon: Package,
    roles: ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT", "ADMIN_GUDANG", "SUPPLIER"],
  },
  {
    title: "Kategori Suku Cadang",
    url: "/admin/spare-part-categories",
    icon: Tags,
    roles: ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"],
  },
  {
    title: "Purchase Orders",
    url: "/admin/purchase-orders",
    icon: ShoppingCart,
    notifKey: "purchaseOrders" as const,
    roles: ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT", "SUPPLIER", "FINANCE_ISS", "MANAGEMENT_ISS"],
  },
  {
    title: "Purchase Requests",
    url: "/admin/purchase-requests",
    icon: FileText,
    notifKey: "purchaseRequests" as const,
    roles: ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT", "FINANCE_ISS", "MANAGEMENT_ISS", "ADMIN_GUDANG"],
  },
  {
    title: "Invoice",
    url: "/admin/invoices",
    icon: Receipt,
    notifKey: "invoices" as const,
    roles: ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "FINANCE_ISS", "MANAGEMENT_ISS", "ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG", "ADMIN_GUDANG"],
  },
  {
    title: "Supplier",
    url: "/admin/suppliers",
    icon: Factory,
    roles: ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "FINANCE_ISS", "MANAGEMENT_ISS", "ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG"],
  },
  {
    title: "Kendaraan",
    url: "/admin/vehicles",
    icon: Truck,
    roles: ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT", "ADMIN_GUDANG", "TEKNISI"],
  },
  {
    title: "Perawatan",
    url: "/admin/maintenance",
    icon: Wrench,
    roles: ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT", "ADMIN_GUDANG", "TEKNISI"],
  },
  {
    title: "Jadwal",
    url: "/admin/schedule",
    icon: Calendar,
    roles: ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT", "ADMIN_GUDANG", "TEKNISI"],
  },
  {
    title: "Cabang",
    url: "/admin/branches",
    icon: Building2,
    roles: ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT", "MANAGEMENT_ISS"],
  },
  {
    title: "Gudang",
    url: "/admin/warehouses",
    icon: Warehouse,
    roles: ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT"],
  },
  { title: "Pengguna", url: "/admin/users", icon: Users, roles: ["SUPER_ADMIN_ISS", "MANAGEMENT_ISS", "ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG"] },
  {
    title: "Laporan",
    url: "/admin/reports",
    icon: FileBarChart,
    roles: ["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT", "ADMIN_GUDANG", "FINANCE_ISS", "MANAGEMENT_ISS", "BANK", "AUDITOR_VIEWER", "SUPPLIER"],
  },
  { title: "Pengaturan", url: "/admin/settings", icon: Settings, roles: ["SUPER_ADMIN_ISS", "MANAGEMENT_ISS", "ADMIN_CABANG", "ADMIN_CUSTOMER_PUSAT"] },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const navigate = useNavigate();
  const notifCounts = useNotifications();

  useEffect(() => {
    let cancelled = false;
    apiFetch<Me>("/auth/me")
      .then((data) => {
        if (cancelled) return;
        setMe(data);
      })
      .catch(() => {
        if (cancelled) return;
        clearToken();
        navigate("/login", { replace: true });
      });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const navItems = useMemo(() => {
    const role = me?.role;
    if (!role) return navConfig;
    return navConfig.filter((n) => n.roles.includes(role));
  }, [me?.role]);

  const initials = useMemo(() => {
    const name = me?.fullName?.trim() || me?.username?.trim() || "A";
    const parts = name.split(/\s+/).slice(0, 2);
    return parts.map((p) => p[0]?.toUpperCase()).join("");
  }, [me?.fullName, me?.username]);

  const handleLogout = () => {
    clearToken();
    navigate("/login");
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 64 : 240 }}
        transition={{ type: "spring", duration: 0.3, bounce: 0 }}
        className="fixed inset-y-0 left-0 z-30 flex flex-col border-r border-sidebar-border bg-sidebar"
      >
        {/* Logo */}
        <div className="h-14 flex items-center px-4 border-b border-sidebar-border">
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center shrink-0">
              <Wrench className="w-4 h-4 text-primary-foreground" />
            </div>
            <AnimatePresence>
              {!collapsed && (
                <motion.div
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: "auto" }}
                  exit={{ opacity: 0, width: 0 }}
                  className="whitespace-nowrap overflow-hidden"
                >
                  <span className="font-bold text-xs text-primary tracking-wide">ADONAI</span>
                  <span className="font-semibold text-xs text-foreground ml-1 tracking-wide">ALFA OMEGA</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const badge = item.notifKey ? notifCounts[item.notifKey] : 0;
            return (
              <NavLink
                key={item.url}
                to={item.url}
                end={item.url === "/admin/dashboard"}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
                  "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
                activeClassName="bg-sidebar-accent text-primary font-medium"
              >
                <div className="relative shrink-0">
                  <item.icon className="w-4 h-4" />
                  {badge > 0 && collapsed && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] rounded-full bg-destructive text-[9px] font-bold text-white flex items-center justify-center px-0.5 leading-none">
                      {badge > 99 ? "99+" : badge}
                    </span>
                  )}
                </div>
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="whitespace-nowrap overflow-hidden flex-1 flex items-center justify-between"
                    >
                      {item.title}
                      {badge > 0 && (
                        <span className="ml-2 min-w-[20px] h-5 rounded-full bg-destructive text-[11px] font-bold text-white flex items-center justify-center px-1.5 leading-none">
                          {badge > 99 ? "99+" : badge}
                        </span>
                      )}
                    </motion.span>
                  )}
                </AnimatePresence>
              </NavLink>
            );
          })}
        </nav>

        {/* Collapse toggle */}
        <div className="p-2 border-t border-sidebar-border">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed(!collapsed)}
            className="w-full justify-center text-sidebar-foreground hover:text-foreground"
          >
            {collapsed ? <Menu className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </Button>
        </div>
      </motion.aside>

      {/* Main content */}
      <motion.div
        animate={{ marginLeft: collapsed ? 64 : 240 }}
        transition={{ type: "spring", duration: 0.3, bounce: 0 }}
        className="flex-1 flex flex-col min-h-screen"
      >
        {/* Top bar */}
        <header className="h-14 border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-20 flex items-center justify-between px-6">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Cari suku cadang, kendaraan, catatan..."
              className="h-8 bg-input border-border text-sm"
            />
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground">
              <Bell className="w-4 h-4" />
              {notifCounts.total > 0 ? (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-destructive text-[10px] font-bold text-white flex items-center justify-center px-1 leading-none">
                  {notifCounts.total > 99 ? "99+" : notifCounts.total}
                </span>
              ) : (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-destructive" />
              )}
            </Button>
            <div className="pl-3 border-l border-border">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-auto p-1 flex items-center gap-2 hover:bg-primary/5 group">
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0 group-hover:bg-primary/30 transition-colors">
                      <span className="text-xs font-mono text-primary">{initials}</span>
                    </div>
                    <div className="text-left hidden sm:block">
                      <p className="text-xs font-medium text-foreground leading-tight">{me?.fullName ?? "..."}</p>
                      <p className="text-[10px] text-muted-foreground leading-tight">
                        {(me?.branch?.name ?? roleLabels[me?.role ?? ""] ?? "…") || "…"}
                      </p>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Akun Saya</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/admin/settings")} className="cursor-pointer">
                    <UserIcon className="mr-2 h-4 w-4" />
                    <span>Edit Profil</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Keluar</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-6">{children}</main>
      </motion.div>
    </div>
  );
}
