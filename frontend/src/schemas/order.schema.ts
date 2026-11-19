import { z } from "zod";

export const createOrderFormSchema = z.object({
  orderType: z.enum(["DINE_IN", "TAKE_AWAY"]),
  paymentMethod: z.enum(["CASH", "QRIS"]),
  cashReceived: z.number().min(0).optional(),
});
