import { prisma } from "../../config/database";
import { AppError } from "../../middlewares/error.middleware";

function toSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-");
}

export async function getAllCategories() {
  return prisma.category.findMany({
    include: {
      _count: { select: { menus: true } },
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function createCategory(name: string) {
  const slug = toSlug(name);
  const existing = await prisma.category.findFirst({
    where: { OR: [{ name }, { slug }] },
  });
  if (existing) {
    throw new AppError("Nama kategori sudah ada.", 409);
  }
  return prisma.category.create({
    data: { name: name.trim(), slug },
  });
}

export async function updateCategory(id: string, name: string) {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) throw new AppError("Kategori tidak ditemukan.", 404);

  return prisma.category.update({
    where: { id },
    data: { name: name.trim(), slug: toSlug(name) },
  });
}

export async function deleteCategory(id: string) {
  const menuCount = await prisma.menu.count({ where: { categoryId: id } });
  if (menuCount > 0) {
    throw new AppError(
      "Kategori tidak bisa dihapus karena masih memiliki menu.",
      400
    );
  }
  return prisma.category.delete({ where: { id } });
}