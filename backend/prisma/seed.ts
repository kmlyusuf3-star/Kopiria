/// <reference types="node" />
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { requireLocalPostgresUrl } from "../src/config/databaseUrl";

const databaseUrl = requireLocalPostgresUrl(process.env.DATABASE_URL ?? "");

const adapter = new PrismaPg({
  connectionString: databaseUrl,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Mulai mengisi data awal Kopiria...");

  // 1. Buat Akun Admin & Kasir Budi
  const adminPassword = await bcrypt.hash("admin123", 10);
  const kasirPassword = await bcrypt.hash("kopiria123", 10);

  await prisma.user.upsert({
    where: { email: "admin@kopiria.id" },
    update: {
      name: "Admin Kopiria",
      username: "admin",
      password: adminPassword,
      role: Role.ADMIN,
      isActive: true,
    },
    create: {
      name: "Admin Kopiria",
      username: "admin",
      email: "admin@kopiria.id",
      password: adminPassword,
      role: Role.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { email: "budi@kopiria.id" },
    update: {
      name: "Budi",
      username: "budi",
      password: kasirPassword,
      role: Role.CASHIER,
      isActive: true,
    },
    create: {
      name: "Budi",
      username: "budi",
      email: "budi@kopiria.id",
      password: kasirPassword,
      role: Role.CASHIER,
    },
  });

  // 2. Buat Kategori Menu (Kopi, Non-Kopi, Makanan, Camilan)
  const categoriesData = [
    { name: "Kopi", slug: "kopi" },
    { name: "Non-Kopi", slug: "non-kopi" },
    { name: "Makanan", slug: "makanan" },
    { name: "Camilan", slug: "camilan" },
  ];

  const categoryMap: Record<string, string> = {};
  for (const cat of categoriesData) {
    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
    categoryMap[cat.slug] = created.id;
  }

  // 3. Buat Daftar Menu sesuai Gambar
  const menusData = [
    {
      name: "Kopi Susu Gula Aren",
      description: "Kopi espresso dengan susu segar dan pemanis alami gula aren.",
      price: 18000,
      categoryId: categoryMap["kopi"],
      isAvailable: true,
    },
    {
      name: "Iced Caramel Latte",
      description: "Espresso lembut berpadu susu segar dan saus karamel manis.",
      price: 24000,
      categoryId: categoryMap["kopi"],
      isAvailable: true,
    },
    {
      name: "Croissant Butter",
      description: "Pastry renyah berlapis mentega Prancis panggang hangat.",
      price: 22000,
      categoryId: categoryMap["camilan"],
      isAvailable: true,
    },
    {
      name: "Spaghetti Aglio Olio",
      description: "Pasta spaghetti tumis bawang putih, minyak zaitun, dan cabai.",
      price: 32000,
      categoryId: categoryMap["makanan"],
      isAvailable: true,
    },
    {
      name: "Iced Matcha Latte",
      description: "Bubuk matcha Uji premium dengan susu segar dingin.",
      price: 25000,
      categoryId: categoryMap["non-kopi"],
      isAvailable: true,
    },
    {
      name: "Kentang Goreng",
      description: "Kentang goreng renyah gurih disajikan hangat.",
      price: 15000,
      categoryId: categoryMap["camilan"],
      isAvailable: false, // Status Habis seperti di gambar Manajemen Menu
    },
    {
      name: "Espresso",
      description: "Ekstraksi biji kopi pilihan dengan crema tebal.",
      price: 12000,
      categoryId: categoryMap["kopi"],
      isAvailable: true,
    },
    {
      name: "Americano",
      description: "Espresso dengan tambahan air mineral dingin atau panas.",
      price: 15000,
      categoryId: categoryMap["kopi"],
      isAvailable: true,
    },
    {
      name: "Choco Lava Cake",
      description: "Kue cokelat hangat dengan lelehan cokelat pekat di dalamnya.",
      price: 22000,
      categoryId: categoryMap["camilan"],
      isAvailable: true,
    },
  ];

  const existingCount = await prisma.menu.count();
  if (existingCount === 0) {
    await prisma.menu.createMany({ data: menusData });
  }

  // 4. Buat Pengaturan Default Kafe Kopiria
  await prisma.cafeSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      cafeName: "Kopiria",
      phone: "0812-3456-7890",
      address: "Jl. Merdeka No. 12, Bandung, Jawa Barat",
      receiptFooter: "Terima kasih atas kunjungan Anda!\nSelamat menikmati hari.",
      currency: "IDR",
      taxEnabled: true,
      taxPercentage: 10,
      cashDrawerBalance: 1950000,
    },
  });

  console.log("Seeding selesai! Akun demo admin dan kasir siap digunakan.");
}

main()
  .catch((e) => {
    console.error("Error saat seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
