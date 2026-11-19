import { OrderStatus, PaymentStatus } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { env } from "../config/env";
import { prisma } from "../config/database";
import { authMiddleware } from "../middlewares/auth.middleware";
import { AppError } from "../middlewares/error.middleware";
import { sendSuccess } from "../utils/apiResponse";
import * as orderService from "./orders/order.service";

interface MidtransStatus {
  order_id: string;
  transaction_status: string;
  transaction_id?: string;
  fraud_status?: string;
  gross_amount?: string;
}

interface MidtransSnap {
  createTransaction: (request: Record<string, unknown>) => Promise<{ token: string }>;
  transaction: {
    status: (orderId: string) => Promise<MidtransStatus>;
    notification: (payload: unknown) => Promise<MidtransStatus>;
    cancel: (orderId: string) => Promise<MidtransStatus>;
  };
}

interface MidtransModule {
  Snap: new (options: { isProduction: boolean; serverKey: string; clientKey: string }) => MidtransSnap;
}

const midtransClient = require("midtrans-client") as MidtransModule;
const notificationSchema = z.object({ order_id: z.string().min(1) }).passthrough();
const router = Router();

function getSnapClient() {
  if (!env.MIDTRANS_SERVER_KEY || !env.MIDTRANS_CLIENT_KEY) {
    throw new AppError("Lengkapi MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY di backend/.env.", 503);
  }
  return new midtransClient.Snap({
    isProduction: env.MIDTRANS_IS_PRODUCTION,
    serverKey: env.MIDTRANS_SERVER_KEY,
    clientKey: env.MIDTRANS_CLIENT_KEY,
  });
}

function paymentStatusFromMidtrans(result: MidtransStatus): PaymentStatus {
  if (result.transaction_status === "settlement") return PaymentStatus.PAID;
  if (result.transaction_status === "capture" && result.fraud_status === "accept") return PaymentStatus.PAID;
  if (["cancel", "expire", "failure"].includes(result.transaction_status)) return PaymentStatus.FAILED;
  if (["refund", "partial_refund"].includes(result.transaction_status)) return PaymentStatus.REFUNDED;
  return PaymentStatus.PENDING;
}

async function applyMidtransStatus(result: MidtransStatus) {
  const existing = await prisma.transaction.findUnique({
    where: { transactionCode: result.order_id },
    select: { id: true, orderId: true, amountPaid: true, status: true, paidAt: true },
  });
  if (!existing) throw new AppError("Transaksi tidak ditemukan.", 404);

  if (result.gross_amount && Math.round(Number(result.gross_amount)) !== existing.amountPaid) {
    throw new AppError("Nominal notifikasi Midtrans tidak sesuai pesanan.", 422);
  }

  let paymentStatus = paymentStatusFromMidtrans(result);
  if (existing.status === PaymentStatus.REFUNDED) paymentStatus = PaymentStatus.REFUNDED;
  else if (existing.status === PaymentStatus.PAID && paymentStatus !== PaymentStatus.REFUNDED) paymentStatus = PaymentStatus.PAID;

  const paidAt = paymentStatus === PaymentStatus.PAID ? existing.paidAt ?? new Date() : null;
  return prisma.$transaction(async (tx) => {
    await tx.transaction.update({
      where: { id: existing.id },
      data: {
        status: paymentStatus,
        paidAt,
        ...(result.transaction_id ? { midtransTransactionId: result.transaction_id } : {}),
        ...(paymentStatus === PaymentStatus.REFUNDED ? { refundedAt: new Date() } : {}),
      },
    });
    return tx.order.update({
      where: { id: existing.orderId },
      data: { paymentStatus },
      include: {
        cashier: { select: { id: true, name: true } },
        items: { include: { menu: { select: { id: true, name: true, price: true } } } },
        transaction: true,
      },
    });
  });
}

router.post("/notification", async (req, res, next) => {
  try {
    notificationSchema.parse(req.body);
    const status = await getSnapClient().transaction.notification(req.body);
    await applyMidtransStatus(status);
    return sendSuccess(res, "Notifikasi pembayaran diterima", { received: true });
  } catch (error) {
    next(error);
  }
});

router.use(authMiddleware);
router.post("/orders/:orderId/snap-token", async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: String(req.params.orderId) },
      include: {
        transaction: true,
        cashier: { select: { name: true } },
        items: { include: { menu: { select: { id: true, name: true } } } },
      },
    });
    if (!order?.transaction) throw new AppError("Pesanan tidak ditemukan.", 404);
    if (order.paymentMethod !== "QRIS") throw new AppError("Snap hanya digunakan untuk pembayaran QRIS.", 422);
    if (order.paymentStatus !== PaymentStatus.PENDING) throw new AppError("Pesanan ini tidak menunggu pembayaran.", 409);

    const snap = getSnapClient();
    let snapToken = order.transaction.snapToken;
    if (!snapToken) {
      const itemDetails = order.items.map((item) => ({
        id: item.menu.id,
        price: item.unitPrice,
        quantity: item.quantity,
        name: item.menu.name.slice(0, 50),
      }));
      if (order.serviceChargeAmount > 0) {
        itemDetails.push({ id: "service-charge", price: order.serviceChargeAmount, quantity: 1, name: "Biaya layanan" });
      }
      if (order.taxAmount > 0) {
        itemDetails.push({ id: "tax", price: order.taxAmount, quantity: 1, name: "Pajak" });
      }
      try {
        const created = await snap.createTransaction({
          transaction_details: {
            order_id: order.transaction.transactionCode,
            gross_amount: order.totalAmount,
          },
          item_details: itemDetails,
          customer_details: { first_name: (order.customerName || order.cashier.name).slice(0, 50) },
          enabled_payments: ["other_qris"],
        });
        snapToken = created.token;
        await prisma.transaction.update({
          where: { id: order.transaction.id },
          data: { snapToken, midtransOrderId: order.transaction.transactionCode },
        });
      } catch {
        throw new AppError("Midtrans Snap gagal membuat pembayaran. Periksa kunci dan pengaturan QRIS akun Midtrans.", 502);
      }
    }

    return sendSuccess(res, "Pembayaran QRIS siap", {
      snapToken,
      clientKey: env.MIDTRANS_CLIENT_KEY,
      isProduction: env.MIDTRANS_IS_PRODUCTION,
    });
  } catch (error) {
    next(error);
  }
});

router.get("/orders/:orderId/status", async (req, res, next) => {
  try {
    const transaction = await prisma.transaction.findUnique({
      where: { orderId: String(req.params.orderId) },
      select: { transactionCode: true, paymentMethod: true },
    });
    if (!transaction) throw new AppError("Transaksi tidak ditemukan.", 404);
    if (transaction.paymentMethod !== "QRIS") throw new AppError("Status Midtrans hanya berlaku untuk QRIS.", 422);

    const status = await getSnapClient().transaction.status(transaction.transactionCode);
    const order = await applyMidtransStatus(status);
    return sendSuccess(res, "Status pembayaran berhasil diperbarui", order);
  } catch (error) {
    next(error);
  }
});

router.post("/orders/:orderId/cancel", async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: String(req.params.orderId) },
      include: { transaction: true },
    });
    if (!order?.transaction) throw new AppError("Pesanan tidak ditemukan.", 404);
    if (order.status !== "ON_PROCESS") throw new AppError("Pesanan ini tidak dapat dibatalkan.", 409);
    if (order.paymentMethod !== "QRIS" || order.paymentStatus !== PaymentStatus.PENDING) {
      throw new AppError("Pembatalan pembayaran Midtrans hanya berlaku untuk QRIS yang menunggu pembayaran.", 409);
    }

    if (order.transaction.snapToken) {
      const snap = getSnapClient();
      let latestStatus = await snap.transaction.status(order.transaction.transactionCode);
      let latestPaymentStatus = paymentStatusFromMidtrans(latestStatus);
      if (latestPaymentStatus === PaymentStatus.PAID || latestPaymentStatus === PaymentStatus.REFUNDED) {
        await applyMidtransStatus(latestStatus);
        throw new AppError("Pembayaran sudah diproses dan tidak dapat dibatalkan dari pesanan.", 409);
      }
      if (latestPaymentStatus !== PaymentStatus.FAILED) {
        await snap.transaction.cancel(order.transaction.transactionCode);
        latestStatus = await snap.transaction.status(order.transaction.transactionCode);
        latestPaymentStatus = paymentStatusFromMidtrans(latestStatus);
      }
      if (latestPaymentStatus !== PaymentStatus.FAILED) throw new AppError("Midtrans belum mengonfirmasi pembatalan pembayaran.", 409);
      await applyMidtransStatus(latestStatus);
    }

    const cancelled = await orderService.updateOrderStatus(order.id, OrderStatus.CANCELLED, true);
    return sendSuccess(res, "Pesanan dan pembayaran QRIS dibatalkan", cancelled);
  } catch (error) {
    next(error);
  }
});

export default router;
