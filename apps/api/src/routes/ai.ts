import { reglaTradicionalCompra } from "@el-valle/core";
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { recomendarComprasIA } from "../ai/compras.js";
import { db } from "../db/client.js";
import * as t from "../db/schema.js";
import { cargarEstado } from "../repo.js";

async function compras() {
  const { insumos, stock, recetas } = await cargarEstado(db);
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/La_Paz" }).format(new Date());
  const tradicional = reglaTradicionalCompra(stock, insumos, hoy);
  const [pedidos, items, mermas, precios] = await Promise.all([db.select().from(t.pedidos), db.select().from(t.pedidoItems), db.select().from(t.mermas), db.select().from(t.preciosHistoricos)]);
  const ia = await recomendarComprasIA({ insumos, stock, recetas, pedidos, items, mermas, precios, hoy, tradicional, limitacion: "Datos sintéticos y muestra histórica pequeña" });
  return { tradicional, ia };
}
export const aiRoutes = new Hono().get("/ai/compras", async c => c.json(await compras())).post("/ai/compras", async c => c.json(await compras()))
  .post("/ai/compras/decision", zValidator("json", z.object({ insumoId: z.string().min(1), cantidad: z.number().nonnegative(), fechaCompra: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), justificacion: z.string(), origen: z.enum(["IA", "REGLA_TRADICIONAL"]), decision: z.enum(["APROBADA", "EDITADA", "RECHAZADA"]), cantidadAprobada: z.number().nonnegative().optional() })), async c => {
    const entrada = c.req.valid("json");
    const { insumos } = await cargarEstado(db);
    if (!insumos.some(i => i.id === entrada.insumoId)) return c.json({ error: "Insumo no encontrado" }, 404);
    await db.insert(t.recomendaciones).values({ ...entrada, creadoEn: new Date().toISOString() });
    return c.json({ ok: true }, 201);
  });
