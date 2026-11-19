import { z } from "zod";

export const printerSettingsSchema = z.object({
  printerName: z.string().trim().max(100, "Nama printer terlalu panjang"),
  paperWidth: z.enum(["58mm", "80mm"]),
  autoPrintReceipt: z.boolean(),
});

export const taxSettingsSchema = z.object({
  taxEnabled: z.boolean(),
  taxPercentage: z.number().min(0).max(100),
  serviceCharge: z.number().min(0).max(100),
});

export const paymentSettingsSchema = z
  .object({
    cashEnabled: z.boolean(),
    qrisEnabled: z.boolean(),
  })
  .refine((value) => value.cashEnabled || value.qrisEnabled, {
    message: "Aktifkan minimal satu metode pembayaran",
  });

export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(6, "Password saat ini minimal 6 karakter"),
    newPassword: z.string().min(8, "Password baru minimal 8 karakter").max(100),
    confirmPassword: z.string().min(1, "Ulangi password baru"),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "Konfirmasi password tidak sama",
    path: ["confirmPassword"],
  })
  .refine((value) => value.newPassword !== value.currentPassword, {
    message: "Gunakan password baru yang berbeda",
    path: ["newPassword"],
  });
