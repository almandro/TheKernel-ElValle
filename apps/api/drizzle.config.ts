import { defineConfig } from "drizzle-kit";

// drizzle-kit carga este archivo por su cuenta: se lee el .env aquí mismo
// (mismo valor por defecto que src/config.ts).
try {
  process.loadEnvFile();
} catch {
  /* sin .env */
}

export default defineConfig({
  dialect: "sqlite",
  schema: "./src/db/schema.ts",
  dbCredentials: { url: process.env.DATABASE_URL ?? "file:./el-valle.db" },
});
