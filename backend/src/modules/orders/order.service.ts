import { OrderStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "../../config/database";
import { AppError } from "../../middlewares/error.middleware";
import { generateOrderNumber } from "../../utils/generateOrderNumber";
import { CreateOrderInput } from "./order.schema";

export async function createOrder(input: CreateOrderInput, cashierId: string) {
  const menuIds = input.items.map((item) => item.menuId);
  const dbMenus = await prisma.menu.findMany({
    where: { id: { in: menuIds } },
  });

  if (dbMenus.length !== menuIds.length) {
    throw new AppError("Beberapa menu tidak ditemukan.", 404);
  }

  const menuMap = new Map(dbMenus.map((m) => [m.id, m]));

  let subtotal = 0;
  const preparedItems = input.items.map((item) => {
    const menu = menuMap.get(item.menuId)!;
    if (!menu.isAvailable) {
      throw new AppError(`Menu "${menu.name}" sedang habis.`, 400);
    }
    const itemSubtotal = menu.price * item.quantity;
    subtotal += itemSubtotal;

    return {
      menuId: menu.id,
      quantity: item.quantity,
      unitPrice: menu.price,
      subtotal: itemSubtotal,
      notes: item.notes || null,
    };
  });

  const setting = await prisma.cafeSetting.findUnique({
    where: { id: "default" },
  });
  const paymentIsEnabled = input.paymentMethod === "CASH"
    ? setting?.cashEnabled !== false
    : setting?.qrisEnabled !== false;
  if (!paymentIsEnabled) {
    throw new AppError("Metode pembayaran ini sedang dinonaktifkan.", 422);
  }

  const serviceChargeAmount = Math.round((subtotal * (setting?.serviceCharge ?? 0)) / 100);
  const taxRate = setting?.taxEnabled ? setting.taxPercentage : 0;
  const taxAmount = Math.round(((subtotal + serviceChargeAmount) * taxRate) / 100);
  const totalAmount = subtotal + serviceChargeAmount + taxAmount;

  let cashReceived: number | null = null;
  let changeAmount: number | null = null;

  if (input.paymentMethod === "CASH") {
    cashReceived = input.cashReceived ?? totalAmount;
    if (cashReceived < totalAmount) {
      throw new AppError(
        `Uang tunai yang diterima kurang dari total tagihan (Rp ${totalAmount.toLocaleString("id-ID")}).`,
        400
      );
    }
    changeAmount = cashReceived - totalAmount;
  }

  const orderNumber = await generateOrderNumber();
  const paymentStatus = input.paymentMethod === "CASH"
    ? PaymentStatus.PAID
    : PaymentStatus.PENDING;

  const createdOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        orderNumber,
        orderType: input.orderType,
        tableNumber: null,
        customerName: input.customerName || null,
        status: OrderStatus.ON_PROCESS,
        subtotal,
        serviceChargeAmount,
        taxRate,
        taxAmount,
        totalAmount,
        paymentMethod: input.paymentMethod,
        paymentStatus,
        cashReceived,
        changeAmount,
        cashierId,
        items: {
          create: preparedItems,
        },
        transaction: {
          create: {
            transactionCode: `TRX-${orderNumber.replace("#", "")}-${Date.now().toString().slice(-4)}`,
            paymentMethod: input.paymentMethod,
            amountPaid: totalAmount,
            cashReceived,
            changeAmount,
            status: paymentStatus,
            paidAt: paymentStatus === PaymentStatus.PAID ? new Date() : null,
          },
        },
      },
      include: {
        cashier: { select: { id: true, name: true } },
        items: {
          include: {
            menu: { select: { id: true, name: true, price: true } },
          },
        },
        transaction: true,
      },
    });

    // Jika pembayaran tunai lunas, tambahkan ke saldo uang di laci kasir
    if (input.paymentMethod === "CASH" && paymentStatus === PaymentStatus.PAID) {
      await tx.cafeSetting.updateMany({
        where: { id: "default" },
        data: {
          cashDrawerBalance: { increment: totalAmount },
        },
      });
    }

    return order;
  });

  return createdOrder;
}

export async function getOrders(status?: OrderStatus) {
  return prisma.order.findMany({
    where: status ? { status } : undefined,
    include: {
      cashier: { select: { id: true, name: true } },
      items: {
        include: {
          menu: { select: { id: true, name: true, price: true } },
        },
      },
      transaction: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getOrderById(id: string) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      cashier: { select: { id: true, name: true } },
      items: {
        include: {
          menu: { select: { id: true, name: true, price: true } },
        },
      },
      transaction: true,
    },
  });
  if (!order) throw new AppError("Pesanan tidak ditemukan.", 404);
  return order;
}

export async function updateOrderStatus(id: string, status: OrderStatus, midtransCancellationConfirmed = false) {
  const existing = await getOrderById(id);

  if (existing.status !== OrderStatus.ON_PROCESS) {
    throw new AppError("Hanya pesanan yang masih dalam proses yang dapat diubah.", 409);
  }
  if (status === OrderStatus.ON_PROCESS) {
    throw new AppError("Status pesanan tidak berubah.", 400);
  }
  if (
    status === OrderStatus.CANCELLED &&
    existing.paymentMethod === "QRIS" &&
    existing.paymentStatus === PaymentStatus.PENDING &&
    existing.transaction?.snapToken &&
    !midtransCancellationConfirmed
  ) {
    throw new AppError("Batalkan pembayaran QRIS melalui Midtrans terlebih dahulu.", 409);
  }
  if (status === OrderStatus.DONE && existing.paymentStatus !== PaymentStatus.PAID) {
    throw new AppError("Pesanan belum lunas dan belum dapat diselesaikan.", 409);
  }
  if (
    status === OrderStatus.CANCELLED &&
    existing.paymentStatus === PaymentStatus.PAID &&
    existing.paymentMethod !== "CASH"
  ) {
    throw new AppError("Refund pembayaran non-tunai harus diproses sebelum pesanan dibatalkan.", 409);
  }

  const cancelledPaymentStatus =
    existing.paymentStatus === PaymentStatus.PAID
      ? PaymentStatus.REFUNDED
      : PaymentStatus.FAILED;

  return prisma.$transaction(async (tx) => {
    if (status === OrderStatus.CANCELLED && existing.transaction) {
      await tx.transaction.update({
        where: { id: existing.transaction.id },
        data: {
          status: cancelledPaymentStatus,
          ...(cancelledPaymentStatus === PaymentStatus.REFUNDED
            ? { refundedAt: new Date(), refundReason: "Pembatalan pesanan tunai" }
            : {}),
        },
      });
    }

    const updated = await tx.order.update({
      where: { id },
      data: {
        status,
        ...(status === OrderStatus.CANCELLED ? { paymentStatus: cancelledPaymentStatus } : {}),
      },
      include: {
        cashier: { select: { id: true, name: true } },
        items: {
          include: {
            menu: { select: { id: true, name: true, price: true } },
          },
        },
        transaction: true,
      },
    });

    if (
      status === OrderStatus.CANCELLED &&
      existing.paymentMethod === "CASH" &&
      existing.paymentStatus === PaymentStatus.PAID
    ) {
      await tx.cafeSetting.updateMany({
        where: { id: "default" },
        data: { cashDrawerBalance: { decrement: existing.totalAmount } },
      });
    }

    return updated;
  });
}
