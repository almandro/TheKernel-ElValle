import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "../db/client.js";
import * as t from "../db/schema.js";
import { emitir } from "../events.js";

export const adminRoutes = new Hono()
  .get("/ventas", async c => c.json({ pedidos: await db.select().from(t.pedidos), items: await db.select().from(t.pedidoItems) }))
  .get("/mermas", async c => c.json(await db.select().from(t.mermas)))
  .get("/proveedores", async c => c.json(await db.select().from(t.proveedores)))
  .get("/precios", async c => c.json(await db.select().from(t.preciosHistoricos)))
  .post("/mermas", zValidator("json", z.object({ insumoId: z.string().min(1), cantidad: z.number().positive(), motivo: z.string().trim().min(1) })), async c => {
    const entrada = c.req.valid("json");
    const resultado = await db.transaction(async tx => {
      const [insumo] = await tx.select().from(t.insumos).where(eq(t.insumos.id, entrada.insumoId));
      if (!insumo) return "NO_ENCONTRADO" as const;
      if (insumo.stock < entrada.cantidad) return "INSUFICIENTE" as const;
      await tx.update(t.insumos).set({ stock: insumo.stock - entrada.cantidad }).where(eq(t.insumos.id, entrada.insumoId));
      await tx.insert(t.mermas).values({ ...entrada, id: randomUUID(), fecha: new Date().toISOString() });
      return "OK" as const;
    });
    if (resultado === "NO_ENCONTRADO") return c.json({ error: "Insumo no encontrado" }, 404);
    if (resultado === "INSUFICIENTE") return c.json({ error: "Stock insuficiente" }, 409);
    emitir({ tipo: "inventario.actualizado" });
    return c.json({ ok: true }, 201);
  });
