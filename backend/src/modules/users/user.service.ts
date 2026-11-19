import { prisma } from "../../config/database";
import { AppError } from "../../middlewares/error.middleware";
import { hashPassword } from "../../utils/password";
import { Role } from "@prisma/client";

export async function getAllUsers() {
  return prisma.user.findMany({
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function updateUserStatus(id: string, isActive: boolean) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new AppError("User tidak ditemukan", 404);

  return prisma.user.update({
    where: { id },
    data: { isActive },
    select: { id: true, name: true, role: true, isActive: true },
  });
}

export async function resetUserPassword(id: string, newPassword: string) {
  const hashedPassword = await hashPassword(newPassword);
  return prisma.user.update({
    where: { id },
    data: { password: hashedPassword },
    select: { id: true, name: true, email: true },
  });
}

export async function updateUserRole(id: string, role: Role) {
  return prisma.user.update({
    where: { id },
    data: { role },
    select: { id: true, name: true, role: true },
  });
}