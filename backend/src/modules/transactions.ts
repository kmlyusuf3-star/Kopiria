import { OrderStatus, Prisma } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/database";
import { authMiddleware } from "../middlewares/auth.middleware";
import { sendSuccess } from "../utils/apiResponse";
import { getBangkokDateRange } from "../utils/dateRange";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
});
const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  search: z.string().trim().max(80).optional(),
  status: z.enum(["ALL", "DONE", "ON_PROCESS", "CANCELLED"]).default("ALL"),
  date: dateSchema.optional(),
});
const pageSize = 20;
const router = Router();

router.use(authMiddleware);
router.get("/", async (req, res, next) => {
  try {
    const filters = querySchema.parse({
      page: req.query.page,
      search: req.query.search,
      status: req.query.status,
      date: req.query.date,
    });
    const search = filters.search || undefined;
    const where: Prisma.TransactionWhereInput = {
      ...(filters.status !== "ALL" && {
        order: { is: { status: filters.status as OrderStatus } },
      }),
      ...(filters.date && { createdAt: getBangkokDateRange(filters.date, filters.date) }),
      ...(search && {
        OR: [
          { transactionCode: { contains: search, mode: "insensitive" } },
          { order: { is: { orderNumber: { contains: search, mode: "insensitive" } } } },
          { order: { is: { customerName: { contains: search, mode: "insensitive" } } } },
          { order: { is: { cashier: { is: { name: { contains: search, mode: "insensitive" } } } } } },
        ],
      }),
    };
    const [items, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        skip: (filters.page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: "desc" },
        include: {
          order: {
            include: {
              cashier: { select: { id: true, name: true } },
              items: { include: { menu: { select: { id: true, name: true, price: true } } } },
            },
          },
        },
      }),
      prisma.transaction.count({ where }),
    ]);
    return sendSuccess(res, "Riwayat transaksi berhasil diambil", {
      items,
      total,
      page: filters.page,
      pageSize,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
