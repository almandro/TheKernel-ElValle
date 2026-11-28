import {
  alertasStockMinimo,
  avanzarComanda,
  consumoPedido,
  costoProducto,
  CrearPedidoSchema,
  descontarInventario,
  enrutarPedido,
  totalPedido,
  type Area,
} from "@el-valle/core";
import { zValidator } from "@hono/zod-validator";
import { and, eq } from "drizzle-orm";
import { Hono } from "hono";
import { randomUUID } from "node:crypto";
import { db } from "../db/client.js";
import * as t from "../db/schema.js";
import { emitir } from "../events.js";
import { cargarEstado } from "../repo.js";

export const pedidosRoutes = new Hono()
  /**
   * Registrar pedido: valida, descuenta inventario por receta y crea una comanda
   * por área, todo en una sola transacción.
   */
  .post("/pedidos", zValidator("json", CrearPedidoSchema), async (c) => {
    const entrada = c.req.valid("json");

    const resultado = await db.transaction(async (tx) => {
      const { catalogo, stock, insumos } = await cargarEstado(tx);
      if (entrada.items.some(i => !catalogo.productos.has(i.productoId))) return { ok: false as const, invalido: true as const, faltantes: [] };
      const consumo = consumoPedido(entrada, catalogo);
      const descuento = descontarInventario(stock, consumo);
      if (!descuento.ok) return { ok: false as const, faltantes: descuento.faltantes };

      const id = randomUUID();
      const ahora = new Date().toISOString();

      await tx.insert(t.pedidos).values({
        id,
        fechaHora: ahora,
        modalidad: entrada.modalidad,
        mesa: entrada.mesa ?? null,
        total: totalPedido(entrada.items, catalogo),
      });
      await tx.insert(t.pedidoItems).values(
        entrada.items.map((i) => ({
          pedidoId: id,
          productoId: i.productoId,
          cantidad: i.cantidad,
          precioUnitario: catalogo.productos.get(i.productoId)!.precioVenta,
          costoUnitario: costoProducto(i.productoId, catalogo) + (entrada.modalidad === "PARA_LLEVAR" && catalogo.productos.get(i.productoId)!.area === "COCINA" ? [...catalogo.insumos.values()].find(insumo => insumo.esEnvase)!.costoUnitario : 0),
        })),
      );
      const comandas = enrutarPedido({ id, items: entrada.items }, catalogo);
      await tx.insert(t.comandas).values(
        comandas.map((cm) => ({ pedidoId: id, area: cm.area, estado: cm.estado, actualizadoEn: ahora })),
      );
      for (const insumoId of Object.keys(consumo)) {
        await tx.update(t.insumos).set({ stock: descuento.stock[insumoId]! }).where(eq(t.insumos.id, insumoId));
      }
      return {
        ok: true as const,
        pedidoId: id,
        total: totalPedido(entrada.items, catalogo),
        comandas,
        consumo,
        alertas: alertasStockMinimo(descuento.stock, insumos),
      };
    });

    if (!resultado.ok) {
      if ("invalido" in resultado) return c.json({ error: "Producto no encontrado" }, 400);
      return c.json({ error: "Stock insuficiente", faltantes: resultado.faltantes }, 409);
    }
    emitir({ tipo: "pedido.creado", pedidoId: resultado.pedidoId });
    emitir({ tipo: "inventario.actualizado" });
    return c.json(resultado, 201);
  })

  /** Comandas activas (no entregadas), opcionalmente filtradas por área. */
  .get("/comandas", async (c) => {
    const area = c.req.query("area") as Area | undefined;
    const filas = await db.select().from(t.comandas);
    const items = await db.select().from(t.pedidoItems);
    const pedidos = new Map((await db.select().from(t.pedidos)).map((pedido) => [pedido.id, pedido]));
    const productos = new Map((await db.select().from(t.productos)).map((p) => [p.id, p]));
    const activas = filas.filter((f) => f.estado !== "ENTREGADO" && (!area || f.area === area));
    return c.json(
      activas.map((f) => ({
        ...f,
        fechaHora: pedidos.get(f.pedidoId)?.fechaHora,
        modalidad: pedidos.get(f.pedidoId)?.modalidad,
        mesa: pedidos.get(f.pedidoId)?.mesa ?? null,
        total: pedidos.get(f.pedidoId)?.total ?? 0,
        items: items.filter((i) => i.pedidoId === f.pedidoId && productos.get(i.productoId)?.area === f.area),
      })),
    );
  })

  /** Avanza una comanda un estado: PENDIENTE → EN_PREPARACION → LISTO. */
  .post("/comandas/:pedidoId/:area/avanzar", async (c) => {
    const { pedidoId, area } = c.req.param();
    const where = and(eq(t.comandas.pedidoId, pedidoId), eq(t.comandas.area, area as Area));
    const [fila] = await db.select().from(t.comandas).where(where);
    if (!fila) return c.json({ error: "Comanda no encontrada" }, 404);
    try {
      const { estado } = avanzarComanda({ ...fila, items: [] });
      await db.update(t.comandas).set({ estado, actualizadoEn: new Date().toISOString() }).where(where);
      emitir({ tipo: "comanda.actualizada", pedidoId, area, estado });
      return c.json({ pedidoId, area, estado });
    } catch (e) {
      return c.json({ error: (e as Error).message }, 409);
    }
  });
