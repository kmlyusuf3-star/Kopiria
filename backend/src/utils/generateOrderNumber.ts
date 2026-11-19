import { prisma } from "../config/database";

export async function generateOrderNumber(): Promise<string> {
  const lastOrder = await prisma.order.findFirst({
    orderBy: { createdAt: "desc" },
    select: { orderNumber: true },
  });

  if (!lastOrder) {
    return "#0124";
  }

  const numericPart = parseInt(lastOrder.orderNumber.replace(/\D/g, ""), 10);
  const nextNumber = isNaN(numericPart) ? 124 : numericPart + 1;
  return `#${String(nextNumber).padStart(4, "0")}`;
}