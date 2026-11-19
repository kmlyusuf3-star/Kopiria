import { z } from "zod";

export const menuFormSchema = z.object({
  name: z.string().min(2, "Nama menu minimal 2 karakter"),
  categoryId: z.string().min(1, "Kategori wajib dipilih"),
  price: z.coerce.number().int().min(500, "Harga minimal Rp 500"),
  description: z.string().optional(),
  isAvailable: z.boolean(),
});

export type MenuFormValues = z.infer<typeof menuFormSchema>;
