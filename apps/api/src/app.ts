import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { streamSSE } from "hono/streaming";
import { suscribir, type Evento } from "./events.js";
import { adminRoutes } from "./routes/admin.js";
import { aiRoutes } from "./routes/ai.js";
import { catalogoRoutes } from "./routes/catalogo.js";
import { pedidosRoutes } from "./routes/pedidos.js";
import { preciosRoutes } from "./routes/precios.js";

export const app = new Hono()
  .basePath("/api")
  .use(logger())
  .use(cors())
  .get("/health", (c) => c.json({ ok: true }))
  /** Eventos en tiempo real (Server-Sent Events) para Cocina, Barra y Admin. */
  .get("/eventos", (c) =>
    streamSSE(c, async (stream) => {
      const cola: Evento[] = [];
      let despertar: (() => void) | null = null;
      const desuscribir = suscribir((e) => {
        cola.push(e);
        despertar?.();
      });
      stream.onAbort(() => {
        desuscribir();
        despertar?.();
      });
      while (!stream.aborted) {
        const e = cola.shift();
        if (e) {
          await stream.writeSSE({ event: e.tipo, data: JSON.stringify(e) });
        } else {
          await Promise.race([
            new Promise<void>((r) => (despertar = r)),
            stream.sleep(15_000), // latido para mantener viva la conexión
          ]);
          despertar = null;
          if (!cola.length && !stream.aborted) await stream.writeSSE({ event: "ping", data: "" });
        }
      }
    }),
  )
  .route("/", adminRoutes)
  .route("/", catalogoRoutes)
  .route("/", pedidosRoutes)
  .route("/", preciosRoutes)
  .route("/", aiRoutes);

export type AppType = typeof app;
