import { PaymentMethod, PaymentStatus } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/database";
import { authMiddleware } from "../middlewares/auth.middleware";
import { sendSuccess } from "../utils/apiResponse";
import { addCalendarDays, getBangkokDateRange } from "../utils/dateRange";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
});
const querySchema = z.object({ from: dateSchema, to: dateSchema }).refine((value) => value.from <= value.to, {
  message: "Tanggal awal harus sebelum atau sama dengan tanggal akhir",
  path: ["from"],
});
const methods: PaymentMethod[] = ["QRIS", "CASH", "DEBIT"];
const router = Router();

function dateInBangkok(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

router.use(authMiddleware);
router.get("/summary", async (req, res, next) => {
  try {
    const { from, to } = querySchema.parse({ from: String(req.query.from ?? ""), to: String(req.query.to ?? "") });
    const orders = await prisma.order.findMany({
      where: {
        createdAt: getBangkokDateRange(from, to),
        status: { not: "CANCELLED" },
        paymentStatus: PaymentStatus.PAID,
      },
      select: {
        createdAt: true,
        totalAmount: true,
        paymentMethod: true,
        items: { select: { menuId: true, quantity: true, subtotal: true, menu: { select: { name: true } } } },
      },
      orderBy: { createdAt: "asc" },
    });
    const paymentMethods = Object.fromEntries(methods.map((method) => [method, { count: 0, amount: 0 }])) as Record<PaymentMethod, { count: number; amount: number }>;
    const daily = new Map<string, { date: string; revenue: number; transactions: number }>();
    const products = new Map<string, { menuId: string; name: string; quantity: number; revenue: number }>();
    for (const order of orders) {
      paymentMethods[order.paymentMethod].count += 1;
      paymentMethods[order.paymentMethod].amount += order.totalAmount;
      const date = dateInBangkok(order.createdAt);
      const day = daily.get(date) ?? { date, revenue: 0, transactions: 0 };
      day.revenue += order.totalAmount;
      day.transactions += 1;
      daily.set(date, day);
      for (const item of order.items) {
        const product = products.get(item.menuId) ?? { menuId: item.menuId, name: item.menu.name, quantity: 0, revenue: 0 };
        product.quantity += item.quantity;
        product.revenue += item.subtotal;
        products.set(item.menuId, product);
      }
    }
    const dailySales = [];
    for (let date = from; date <= to; date = addCalendarDays(date, 1)) {
      dailySales.push(daily.get(date) ?? { date, revenue: 0, transactions: 0 });
    }
    const totalRevenue = orders.reduce((sum, order) => sum + order.totalAmount, 0);
    return sendSuccess(res, "Ringkasan laporan berhasil diambil", {
      from,
      to,
      totalRevenue,
      transactionCount: orders.length,
      averageTransaction: orders.length ? Math.round(totalRevenue / orders.length) : 0,
      paymentMethods,
      dailySales,
      topProducts: [...products.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 5),
    });
  } catch (error) { next(error); }
});

export default router;
