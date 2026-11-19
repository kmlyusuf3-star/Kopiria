import app from "./app";
import { env } from "./config/env";
import { testDatabaseConnection } from "./config/database";

async function bootstrap() {
  const isDbConnected = await testDatabaseConnection();
  if (!isDbConnected) {
    console.error("Server dihentikan karena database gagal terhubung. Periksa .env Anda.");
    process.exit(1);
  }

  app.listen(env.PORT, () => {
    console.log(`[Server] Kopiria Backend berjalan di http://localhost:${env.PORT}`);
    console.log(`[Health] Cek koneksi di http://localhost:${env.PORT}/api/health`);
  });
}

bootstrap();