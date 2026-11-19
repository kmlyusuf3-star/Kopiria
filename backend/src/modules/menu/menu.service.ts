import { prisma } from "../../config/database";
import { AppError } from "../../middlewares/error.middleware";
import { CreateMenuInput, UpdateMenuInput } from "./menu.schema";

export async function getMenus(params: {
  search?: string;
  categoryId?: string;
  availableOnly?: boolean;
}) {
  const { search, categoryId, availableOnly } = params;

  return prisma.menu.findMany({
    where: {
      ...(categoryId && categoryId !== "all" ? { categoryId } : {}),
      ...(availableOnly ? { isAvailable: true } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { category: { name: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    include: {
      category: {
        select: { id: true, name: true, slug: true },
      },
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function getMenuById(id: string) {
  const menu = await prisma.menu.findUnique({
    where: { id },
    include: { category: true },
  });
  if (!menu) throw new AppError("Menu tidak ditemukan.", 404);
  return menu;
}

export async function createMenu(data: CreateMenuInput) {
  const category = await prisma.category.findUnique({
    where: { id: data.categoryId },
  });
  if (!category) throw new AppError("Kategori tidak ditemukan.", 404);

  return prisma.menu.create({
    data: {
      name: data.name.trim(),
      description: data.description || "",
      price: data.price,
      isAvailable: data.isAvailable ?? true,
      categoryId: data.categoryId,
    },
    include: { category: true },
  });
}

export async function updateMenu(id: string, data: UpdateMenuInput) {
  await getMenuById(id);

  return prisma.menu.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name.trim() } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.price !== undefined ? { price: data.price } : {}),
      ...(data.isAvailable !== undefined ? { isAvailable: data.isAvailable } : {}),
      ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
    },
    include: { category: true },
  });
}

export async function toggleMenuAvailability(id: string, isAvailable: boolean) {
  await getMenuById(id);
  return prisma.menu.update({
    where: { id },
    data: { isAvailable },
    include: { category: true },
  });
}

export async function deleteMenu(id: string) {
  await getMenuById(id);
  const usedInOrders = await prisma.orderItem.count({ where: { menuId: id } });
  if (usedInOrders > 0) {
    throw new AppError(
      "Menu sudah tercatat dalam riwayat transaksi. Ubah status menjadi 'Habis' saja.",
      400
    );
  }
  return prisma.menu.delete({ where: { id } });
}
