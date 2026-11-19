import { z } from "zod";

export const orderItemInputSchema = z.object({
  menuId: z.string().min(1),
  quantity: z.number().int().min(1),
  notes: z.string().optional().nullable(),
});

export const createOrderSchema = z.object({
  orderType: z.enum(["DINE_IN", "TAKE_AWAY"]),
  customerName: z.string().optional().nullable(),
  paymentMethod: z.enum(["CASH", "QRIS"]),
  cashReceived: z.number().int().min(0).optional().nullable(),
  items: z.array(orderItemInputSchema).min(1, "Pilih minimal 1 menu"),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(["ON_PROCESS", "DONE", "CANCELLED"]),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
