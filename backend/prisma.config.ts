import "dotenv/config";
import { defineConfig, env } from "prisma/config";
import { requireLocalPostgresUrl } from "./src/config/databaseUrl";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: requireLocalPostgresUrl(env("DATABASE_URL")),
  },
});
