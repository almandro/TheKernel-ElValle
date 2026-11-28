import { alertasStockMinimo, costearMenu } from "@el-valle/core";
import { Hono } from "hono";
import { db } from "../db/client.js";
import { cargarEstado } from "../repo.js";

export const catalogoRoutes = new Hono()
  /** Menú, insumos y recetas: lo que la PWA necesita para trabajar offline. */
  .get("/catalogo", async (c) => {
    const { productos, insumos, recetas } = await cargarEstado(db);
    return c.json({ productos, insumos, recetas });
  })
  .get("/inventario", async (c) => {
    const { insumos, stock } = await cargarEstado(db);
    return c.json({ stock, alertas: alertasStockMinimo(stock, insumos) });
  })
  .get("/costos", async (c) => {
    const { catalogo } = await cargarEstado(db);
    return c.json(costearMenu(catalogo));
  });
