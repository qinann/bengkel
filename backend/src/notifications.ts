import { Router } from "express";
import { prisma } from "./prisma.js";
import { requireAuth, AuthenticatedRequest } from "./middleware.js";

const router = Router();

router.get("/counts", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const role = req.auth?.roleName ?? "";
    const userId = req.auth!.userId;

    const counts: Record<string, number> = {
      purchaseOrders: 0,
      purchaseRequests: 0,
      invoices: 0,
    };

    if (["SUPER_ADMIN_ISS", "ADMIN_OPERASIONAL_ISS"].includes(role)) {
      const [po, pr, inv] = await Promise.all([
        prisma.purchaseOrder.count({ where: { status: "SUBMITTED" } }),
        prisma.purchaseRequest.count({ where: { status: "SUBMITTED" } }),
        prisma.invoice.count({ where: { type: "CUSTOMER", status: "WAITING_PAYMENT" } }),
      ]);
      counts.purchaseOrders = po;
      counts.purchaseRequests = pr;
      counts.invoices = inv;

    } else if (role === "FINANCE_ISS") {
      const [po, inv] = await Promise.all([
        prisma.purchaseOrder.count({ where: { status: "CONFIRMED" } }),
        prisma.invoice.count({ where: { type: "CUSTOMER", status: "WAITING_PAYMENT" } }),
      ]);
      counts.purchaseOrders = po;
      counts.invoices = inv;

    } else if (role === "MANAGEMENT_ISS") {
      const [po, pr] = await Promise.all([
        prisma.purchaseOrder.count({ where: { status: "SUBMITTED" } }),
        prisma.purchaseRequest.count({ where: { status: "SUBMITTED" } }),
      ]);
      counts.purchaseOrders = po;
      counts.purchaseRequests = pr;

    } else if (role === "SUPPLIER") {
      counts.purchaseOrders = await prisma.purchaseOrder.count({
        where: { status: "SENT_TO_SUPPLIER" },
      });

    } else if (["ADMIN_CUSTOMER_PUSAT", "ADMIN_CABANG", "ADMIN_GUDANG"].includes(role)) {
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { branchId: true } });
      if (user?.branchId) {
        counts.invoices = await prisma.invoice.count({
          where: { type: "CUSTOMER", status: "ISSUED", branchId: user.branchId },
        });
      }
    }

    counts.total = Object.values(counts).reduce((a, b) => a + b, 0);
    return res.json(counts);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "INTERNAL_ERROR" });
  }
});

export default router;
