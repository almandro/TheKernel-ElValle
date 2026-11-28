// Carga .env si existe (Node ≥ 21.7). Sin .env se usan los valores por defecto.
try {
  process.loadEnvFile();
} catch {
  /* sin .env */
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? "file:./el-valle.db",
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || undefined,
};
