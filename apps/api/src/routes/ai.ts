import { reglaTradicionalCompra } from "@el-valle/core";
import { Hono } from "hono";
import { recomendarComprasIA } from "../ai/compras.js";
import { db } from "../db/client.js";
import { cargarEstado } from "../repo.js";

export const aiRoutes = new Hono()
  /** Regla tradicional y recomendación de IA, una al lado de la otra, para comparar. */
  .post("/ai/compras", async (c) => {
    const { insumos, stock } = await cargarEstado(db);
    const hoy = new Date().toISOString().slice(0, 10);
    const tradicional = reglaTradicionalCompra(stock, insumos, hoy);
    const ia = await recomendarComprasIA({ insumos, stock });
    return c.json({ tradicional, ia });
  });
