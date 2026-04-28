import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import AppLayout from "@/components/AppLayout";
import DashboardPage from "./pages/DashboardPage";
import SparePartsPage from "./pages/SparePartsPage";
import VehiclesPage from "./pages/VehiclesPage";
import MaintenancePage from "./pages/MaintenancePage";
import SchedulePage from "./pages/SchedulePage";
import WarehousesPage from "./pages/WarehousesPage";
import BranchesPage from "./pages/BranchesPage";
import ReportsPage from "./pages/ReportsPage";
import UsersPage from "./pages/UsersPage";
import SettingsPage from "./pages/SettingsPage";
import NotFound from "./pages/NotFound.tsx";
import LandingSpareParts from "./pages/LandingSpareParts.tsx";
import LoginPage from "./pages/LoginPage.tsx";
import { getToken } from "@/lib/api";

import PurchaseOrdersPage from "./pages/PurchaseOrdersPage"; // Import halaman PO
import CreatePurchaseOrderPage from "./pages/CreatePurchaseOrderPage"; // Import halaman buat PO
import PurchaseOrderDetailPage from "./pages/PurchaseOrderDetailPage"; // Import halaman detail PO
import PurchaseRequestsPage from "./pages/PurchaseRequestsPage"; // Import halaman PR
import CreatePurchaseRequestPage from "./pages/CreatePurchaseRequestPage"; // Import halaman buat PR
import PurchaseRequestDetailPage from "./pages/PurchaseRequestDetailPage"; // Import halaman detail PR

const queryClient = new QueryClient();

function RequireAuth({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const token = getToken();
  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingSpareParts />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
          <Route
            path="/admin/*"
            element={
              <RequireAuth>
                <AppLayout>
                  <Routes>
                    <Route path="dashboard" element={<DashboardPage />} />
                    <Route path="spare-parts" element={<SparePartsPage />} />
                    <Route path="vehicles" element={<VehiclesPage />} />
                    <Route path="maintenance" element={<MaintenancePage />} />
                    <Route path="schedule" element={<SchedulePage />} />
                    <Route path="warehouses" element={<WarehousesPage />} />
                    <Route path="branches" element={<BranchesPage />} />
                    <Route path="reports" element={<ReportsPage />} />
                    <Route path="users" element={<UsersPage />} />
                    <Route path="settings" element={<SettingsPage />} />
                    <Route path="purchase-orders" element={<PurchaseOrdersPage />} />
                    <Route path="purchase-orders/new" element={<CreatePurchaseOrderPage />} />
                    <Route path="purchase-orders/:id" element={<PurchaseOrderDetailPage />} />
                    <Route path="purchase-requests" element={<PurchaseRequestsPage />} />
                    <Route path="purchase-requests/new" element={<CreatePurchaseRequestPage />} />
                    <Route path="purchase-requests/:id" element={<PurchaseRequestDetailPage />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </AppLayout>
              </RequireAuth>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
