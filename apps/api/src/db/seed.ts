/**
 * Reinicia la base con los datos del reto (estado previo al caso práctico).
 * Uso: `pnpm seed` (crea las tablas con drizzle-kit y luego ejecuta este script).
 */
import { seedRaw } from "@el-valle/data";
import { parseSeed, stockDesdeInventario, totalPedido, crearCatalogo, enrutarPedido } from "@el-valle/core";
import { db } from "./client.js";
import * as t from "./schema.js";

const seed = parseSeed(seedRaw);
const stock = stockDesdeInventario(seed.inventario);
const catalogo = crearCatalogo(seed.menu, seed.insumos, seed.recetas);

await db.transaction(async (tx) => {
  // Borrar en orden inverso a las dependencias.
  for (const tabla of [t.recomendaciones, t.comandas, t.pedidoItems, t.pedidos, t.mermas, t.preciosHistoricos, t.recetas, t.insumos, t.productos, t.proveedores]) {
    await tx.delete(tabla);
  }

  await tx.insert(t.proveedores).values(seed.proveedores);
  await tx.insert(t.productos).values(seed.menu);
  await tx.insert(t.insumos).values(seed.insumos.map((i) => ({ ...i, stock: stock[i.id] ?? 0 })));
  await tx.insert(t.recetas).values(seed.recetas);
  await tx.insert(t.preciosHistoricos).values(seed.preciosHistoricos);
  await tx.insert(t.mermas).values(seed.mermas);

  // Ventas históricas: solo historial, NO descuentan stock.
  for (const p of seed.pedidosHistoricos) {
    await tx.insert(t.pedidos).values({
      id: p.id,
      fechaHora: p.fechaHora,
      modalidad: p.modalidad,
      mesa: p.mesa ?? null,
      total: totalPedido(p.items, catalogo),
    });
    await tx.insert(t.pedidoItems).values(
      p.items.map((i) => ({
        pedidoId: p.id,
        productoId: i.productoId,
        cantidad: i.cantidad,
        precioUnitario: i.precioUnitario ?? catalogo.productos.get(i.productoId)!.precioVenta,
      })),
    );
    await tx.insert(t.comandas).values(
      enrutarPedido(p, catalogo).map((c) => ({
        pedidoId: p.id,
        area: c.area,
        estado: p.estado ?? "ENTREGADO",
        actualizadoEn: p.fechaHora,
      })),
    );
  }
});

console.log(
  `Semilla cargada: ${seed.menu.length} productos, ${seed.insumos.length} insumos, ${seed.pedidosHistoricos.length} pedidos históricos.`,
);
