import { impactoCambioPrecio } from "@el-valle/core";
import { zValidator } from "@hono/zod-validator";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../db/client.js";
import * as t from "../db/schema.js";
import { emitir } from "../events.js";
import { cargarEstado } from "../repo.js";

const CambioPrecioSchema = z.object({
  /** Nuevo costo por unidad base (Bs/g, Bs/ml o Bs/unid). */
  precioUnitario: z.number().positive(),
  fecha: z.string().optional(),
  observacion: z.string().optional(),
});

export const preciosRoutes = new Hono()
  /** Actualiza el precio de un insumo, lo registra en el historial y devuelve el impacto en costos. */
  .post("/insumos/:id/precio", zValidator("json", CambioPrecioSchema), async (c) => {
    const insumoId = c.req.param("id");
    const { precioUnitario, fecha, observacion } = c.req.valid("json");

    const impacto = await db.transaction(async (tx) => {
      const { productos, insumos, recetas } = await cargarEstado(tx);
      const insumo = insumos.find((i) => i.id === insumoId);
      if (!insumo) return null;

      const resultado = impactoCambioPrecio(productos, insumos, recetas, insumoId, precioUnitario);
      await tx.update(t.insumos).set({ costoUnitario: precioUnitario }).where(eq(t.insumos.id, insumoId));
      await tx.insert(t.preciosHistoricos).values({
        id: `PH-${Date.now()}`,
        insumoId,
        proveedorId: insumo.proveedorId,
        fecha: fecha ?? new Date().toISOString().slice(0, 10),
        precioUnitario,
        observacion: observacion ?? null,
      });
      return resultado;
    });

    if (!impacto) return c.json({ error: "Insumo no encontrado" }, 404);
    emitir({ tipo: "precio.actualizado", insumoId });
    return c.json({ insumoId, precioUnitario, impacto });
  });
