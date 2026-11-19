import { prisma } from "../../config/database";
import { AppError } from "../../middlewares/error.middleware";
import { comparePassword, hashPassword } from "../../utils/password";
import { signToken } from "../../utils/jwt";
import { ChangePasswordInput, LoginInput, RegisterInput } from "./auth.schema";

export async function loginUser(input: LoginInput) {
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: input.identifier.toLowerCase() },
        { username: input.identifier.toLowerCase() },
      ],
    },
  });

  if (!user || !user.isActive) {
    throw new AppError("Email/username atau password salah.", 401);
  }

  const isPasswordValid = await comparePassword(input.password, user.password);
  if (!isPasswordValid) {
    throw new AppError("Email/username atau password salah.", 401);
  }

  const token = signToken({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      username: user.username,
      email: user.email,
      role: user.role,
    },
  };
}

export async function registerUser(input: RegisterInput) {
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: input.email }, { username: input.username }],
    },
  });

  if (existing) {
    throw new AppError("Email atau username sudah terdaftar.", 409);
  }

  const hashedPassword = await hashPassword(input.password);
  const newUser = await prisma.user.create({
    data: {
      name: input.name,
      username: input.username,
      email: input.email,
      password: hashedPassword,
      role: input.role,
    },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  return newUser;
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      role: true,
      isActive: true,
    },
  });

  if (!user) {
    throw new AppError("User tidak ditemukan.", 404);
  }
  return user;
}

export async function changeOwnPassword(userId: string, input: ChangePasswordInput) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError("User tidak ditemukan.", 404);

  const validPassword = await comparePassword(input.currentPassword, user.password);
  if (!validPassword) throw new AppError("Password saat ini tidak sesuai.", 400);

  const password = await hashPassword(input.newPassword);
  await prisma.user.update({ where: { id: userId }, data: { password } });
  return { changed: true };
}
