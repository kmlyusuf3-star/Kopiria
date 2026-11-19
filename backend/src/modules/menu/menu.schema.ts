import { z } from "zod";

export const createMenuSchema = z.object({
  name: z.string().min(2, "Nama menu minimal 2 karakter"),
  description: z.string().optional().nullable(),
  price: z.coerce.number().int().min(500, "Harga minimal Rp 500"),
  isAvailable: z.boolean().optional().default(true),
  categoryId: z.string().min(1, "Kategori wajib dipilih"),
});

export const updateMenuSchema = createMenuSchema.partial();

export type CreateMenuInput = z.infer<typeof createMenuSchema>;
export type UpdateMenuInput = z.infer<typeof updateMenuSchema>;
