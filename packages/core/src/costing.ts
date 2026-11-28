/**
 * Costeo de productos y márgenes. REGLA DETERMINISTA: no usa IA.
 * Los valores se devuelven SIN redondear; usar `redondear` / `formatear*` al mostrar.
 */
import { crearCatalogo, obtener, type Catalogo } from "./catalogo.js";
import type { Insumo, LineaReceta, Producto } from "./domain/types.js";

/** Costo de los insumos de una unidad de producto. */
export function costoProducto(productoId: string, catalogo: Catalogo): number {
  const receta = catalogo.recetas.get(productoId) ?? [];
  return receta.reduce((total, linea) => {
    const insumo = obtener(catalogo.insumos, linea.insumoId, "Insumo");
    return total + linea.cantidad * insumo.costoUnitario;
  }, 0);
}

/** Margen bruto como ratio (0.553 = 55.3%). */
export function margen(precioVenta: number, costo: number): number {
  if (precioVenta <= 0) return 0;
  return (precioVenta - costo) / precioVenta;
}

export interface CostoProducto {
  productoId: string;
  precioVenta: number;
  costo: number;
  margen: number;
}

/** Costo y margen de todos los productos del catálogo. */
export function costearMenu(catalogo: Catalogo): CostoProducto[] {
  return [...catalogo.productos.values()].map((p) => {
    const costo = costoProducto(p.id, catalogo);
    return { productoId: p.id, precioVenta: p.precioVenta, costo, margen: margen(p.precioVenta, costo) };
  });
}

/** Devuelve una nueva lista de insumos con el precio actualizado (inmutable). */
export function actualizarPrecioInsumo(
  insumos: readonly Insumo[],
  insumoId: string,
  nuevoCostoUnitario: number,
): Insumo[] {
  if (!insumos.some((i) => i.id === insumoId)) throw new Error(`Insumo no encontrado: ${insumoId}`);
  return insumos.map((i) => (i.id === insumoId ? { ...i, costoUnitario: nuevoCostoUnitario } : i));
}

export interface ImpactoProducto {
  productoId: string;
  costoAntes: number;
  costoDespues: number;
  delta: number;
  margenAntes: number;
  margenDespues: number;
}

/**
 * Recalcula costos y márgenes ante un cambio de precio de insumo y devuelve
 * solo los productos afectados (los que usan ese insumo).
 */
export function impactoCambioPrecio(
  productos: readonly Producto[],
  insumos: readonly Insumo[],
  recetas: readonly LineaReceta[],
  insumoId: string,
  nuevoCostoUnitario: number,
): ImpactoProducto[] {
  const antes = crearCatalogo(productos, insumos, recetas);
  const despues = crearCatalogo(productos, actualizarPrecioInsumo(insumos, insumoId, nuevoCostoUnitario), recetas);
  const afectados = new Set(recetas.filter((r) => r.insumoId === insumoId).map((r) => r.productoId));

  return productos
    .filter((p) => afectados.has(p.id))
    .map((p) => {
      const costoAntes = costoProducto(p.id, antes);
      const costoDespues = costoProducto(p.id, despues);
      return {
        productoId: p.id,
        costoAntes,
        costoDespues,
        delta: costoDespues - costoAntes,
        margenAntes: margen(p.precioVenta, costoAntes),
        margenDespues: margen(p.precioVenta, costoDespues),
      };
    });
}

/** Total a cobrar de un pedido según precios del menú. */
export function totalPedido(items: readonly { productoId: string; cantidad: number }[], catalogo: Catalogo): number {
  return items.reduce((t, i) => t + obtener(catalogo.productos, i.productoId, "Producto").precioVenta * i.cantidad, 0);
}
