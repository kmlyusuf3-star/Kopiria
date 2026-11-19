import dotenv from "dotenv";
import { z } from "zod";
import { isLocalPostgresUrl } from "./databaseUrl";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(5000),
  FRONTEND_URL: z.string().url().default("http://localhost:5173"),
  DATABASE_URL: z
    .string()
    .url("DATABASE_URL harus berupa URL PostgreSQL lokal")
    .refine(isLocalPostgresUrl, "DATABASE_URL hanya boleh memakai PostgreSQL lokal"),
  JWT_SECRET: z.string().min(10, "JWT_SECRET minimal 10 karakter"),
  JWT_EXPIRES_IN: z.enum(["15m", "1h", "1d", "7d", "30d"]).default("1d"),
  MIDTRANS_IS_PRODUCTION: z
    .string()
    .default("false")
    .transform((val) => val === "true"),
  MIDTRANS_SERVER_KEY: z.string().default(""),
  MIDTRANS_CLIENT_KEY: z.string().default(""),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Konfigurasi .env tidak valid:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;