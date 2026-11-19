import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/database";
import { authMiddleware } from "../middlewares/auth.middleware";
import { AppError } from "../middlewares/error.middleware";
import { validateBody } from "../middlewares/validate.middleware";
import { sendSuccess } from "../utils/apiResponse";

const settingsSchema = z.object({
  currency: z.enum(["IDR"]).optional(),
  taxEnabled: z.boolean().optional(),
  taxPercentage: z.number().min(0).max(100).optional(),
  serviceCharge: z.number().min(0).max(100).optional(),
  paperWidth: z.enum(["58mm", "80mm"]).optional(),
  autoPrintReceipt: z.boolean().optional(),
  printerName: z.string().trim().max(100).optional(),
  qrisEnabled: z.boolean().optional(),
  cashEnabled: z.boolean().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "Pilih setidaknya satu pengaturan untuk disimpan");
const router = Router();

router.use(authMiddleware);
router.get("/", async (_req, res, next) => {
  try {
    const settings = await prisma.cafeSetting.upsert({
      where: { id: "default" }, update: {}, create: { id: "default" },
    });
    return sendSuccess(res, "Pengaturan kafe berhasil diambil", settings);
  } catch (error) { next(error); }
});
router.patch("/", validateBody(settingsSchema), async (req, res, next) => {
  try {
    const current = await prisma.cafeSetting.findUnique({ where: { id: "default" } });
    const nextSettings = { ...current, ...req.body };
    if (!nextSettings.cashEnabled && !nextSettings.qrisEnabled) {
      throw new AppError("Aktifkan setidaknya satu metode pembayaran.", 422);
    }
    const settings = await prisma.cafeSetting.update({ where: { id: "default" }, data: req.body });
    return sendSuccess(res, "Pengaturan kafe berhasil disimpan", settings);
  } catch (error) { next(error); }
});

export default router;
