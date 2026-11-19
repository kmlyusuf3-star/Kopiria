import express from "express";
import cors from "cors";
import { env } from "./config/env";
import { prisma } from "./config/database";
import { sendSuccess, sendError } from "./utils/apiResponse";
import { errorMiddleware } from "./middlewares/error.middleware";
import authRoutes from "./modules/auth/auth.routes";
import userRoutes from "./modules/users/user.routes";
import categoryRoutes from "./modules/categories/category.routes";
import menuRoutes from "./modules/menu/menu.routes";
import orderRoutes from "./modules/orders/order.routes";
import dashboardRoutes from "./modules/dashboard";
import reportRoutes from "./modules/reports";
import settingRoutes from "./modules/settings";
import transactionRoutes from "./modules/transactions";
import paymentRoutes from "./modules/payments";

const app = express();

app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return sendSuccess(res, "Server Kopiria & PostgreSQL Lokal Aktif", {
      server: "OK",
      database: "CONNECTED",
    });
  } catch {
    return sendError(res, "Database PostgreSQL tidak terhubung", 503);
  }
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/menus", menuRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/settings", settingRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/payments", paymentRoutes);

app.use(errorMiddleware);

export default app;
