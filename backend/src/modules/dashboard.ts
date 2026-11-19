import { PaymentStatus } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/database";
import { authMiddleware } from "../middlewares/auth.middleware";
import { sendSuccess } from "../utils/apiResponse";
import { addCalendarDays, getBangkokDateString, startOfBangkokDay } from "../utils/dateRange";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
});
const querySchema = z.object({ date: dateSchema.optional() });
const router = Router();

router.use(authMiddleware);
router.get("/summary", async (req, res, next) => {
  try {
    const { date = getBangkokDateString() } = querySchema.parse({ date: req.query.date });
    const start = startOfBangkokDay(date);
    const end = startOfBangkokDay(addCalendarDays(date, 1));
    const [todayOrders, activeOrders, setting] = await Promise.all([
      prisma.order.findMany({
        where: { createdAt: { gte: start, lt: end } },
        include: { items: { include: { menu: { select: { id: true, name: true } } } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.order.findMany({
        where: { status: "ON_PROCESS" },
        include: {
          cashier: { select: { id: true, name: true } },
          items: { include: { menu: { select: { id: true, name: true, price: true } } } },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.cafeSetting.findUnique({ where: { id: "default" } }),
    ]);
    const validOrders = todayOrders.filter((order) => order.status !== "CANCELLED");
    const paidOrders = validOrders.filter((order) => order.paymentStatus === PaymentStatus.PAID);
    const products = new Map<string, { name: string; quantity: number; revenue: number }>();
    for (const order of paidOrders) {
      for (const item of order.items) {
        const product = products.get(item.menuId) ?? { name: item.menu.name, quantity: 0, revenue: 0 };
        product.quantity += item.quantity;
        product.revenue += item.subtotal;
        products.set(item.menuId, product);
      }
    }
    return sendSuccess(res, "Ringkasan dashboard berhasil diambil", {
      date,
      revenue: paidOrders.reduce((sum, order) => sum + order.totalAmount, 0),
      totalTransactions: paidOrders.length,
      completedOrders: validOrders.filter((order) => order.status === "DONE").length,
      inProgressOrders: activeOrders.length,
      cashDrawerBalance: setting?.cashDrawerBalance ?? 0,
      activeOrders,
      topProducts: [...products.entries()]
        .map(([menuId, product]) => ({ menuId, ...product }))
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 5),
    });
  } catch (error) { next(error); }
});

export default router;
