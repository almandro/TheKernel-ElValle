/**
 * Descuento de inventario por receta. REGLA DETERMINISTA: no usa IA.
 * Todas las funciones son puras: no mutan sus argumentos.
 */
import { obtener, type Catalogo } from "./catalogo.js";
import type { Consumo, Merma, Pedido, Stock } from "./domain/types.js";
import { ENVASES_POR_PLATO } from "./reglas.js";

function sumar(consumo: Consumo, insumoId: string, cantidad: number): void {
  consumo[insumoId] = (consumo[insumoId] ?? 0) + cantidad;
}

/** Insumos que consume un pedido según recetas y modalidad. */
export function consumoPedido(pedido: Pick<Pedido, "modalidad" | "items">, catalogo: Catalogo): Consumo {
  const consumo: Consumo = {};
  for (const item of pedido.items) {
    const producto = obtener(catalogo.productos, item.productoId, "Producto");
    const receta = catalogo.recetas.get(producto.id) ?? [];
    if (!receta.length) throw new Error(`Producto sin receta: ${producto.id}`);
    for (const linea of receta) {
      obtener(catalogo.insumos, linea.insumoId, "Insumo");
      sumar(consumo, linea.insumoId, linea.cantidad * item.cantidad);
    }
    if (pedido.modalidad === "PARA_LLEVAR" && producto.area === "COCINA") {
      const envases = [...catalogo.insumos.values()].filter((i) => i.esEnvase);
      if (envases.length !== 1) throw new Error("Debe configurarse un insumo de envase");
      sumar(consumo, envases[0]!.id, ENVASES_POR_PLATO * item.cantidad);
    }
  }
  return consumo;
}

/** Suma varios consumos en uno solo. */
export function sumarConsumos(consumos: readonly Consumo[]): Consumo {
  const total: Consumo = {};
  for (const c of consumos) for (const [insumoId, cant] of Object.entries(c)) sumar(total, insumoId, cant);
  return total;
}

export interface Faltante {
  insumoId: string;
  requerido: number;
  disponible: number;
}

export type ResultadoDescuento =
  | { ok: true; stock: Stock }
  | { ok: false; faltantes: Faltante[] };

/**
 * Descuenta un consumo del stock. Si algún insumo no alcanza, NO descuenta nada
 * y devuelve los faltantes, para que quien llama decida (rechazar o forzar).
 */
export function descontarInventario(stock: Stock, consumo: Consumo): ResultadoDescuento {
  const faltantes: Faltante[] = [];
  for (const [insumoId, requerido] of Object.entries(consumo)) {
    const disponible = stock[insumoId] ?? 0;
    if (requerido > disponible) faltantes.push({ insumoId, requerido, disponible });
  }
  if (faltantes.length > 0) return { ok: false, faltantes };

  const nuevo: Stock = { ...stock };
  for (const [insumoId, requerido] of Object.entries(consumo)) {
    nuevo[insumoId] = (nuevo[insumoId] ?? 0) - requerido;
  }
  return { ok: true, stock: nuevo };
}

/** Registra una merma (pérdida) en el stock. Puede dejarlo en cero, nunca negativo. */
export function aplicarMerma(stock: Stock, merma: Pick<Merma, "insumoId" | "cantidad">): Stock {
  const actual = stock[merma.insumoId] ?? 0;
  return { ...stock, [merma.insumoId]: Math.max(0, actual - merma.cantidad) };
}

/** Registra una compra (ingreso) en el stock. */
export function registrarIngreso(stock: Stock, insumoId: string, cantidad: number): Stock {
  return { ...stock, [insumoId]: (stock[insumoId] ?? 0) + cantidad };
}

/** Convierte la lista de inventario de la semilla en un mapa de stock. */
export function stockDesdeInventario(inventario: readonly { insumoId: string; stock: number }[]): Stock {
  return Object.fromEntries(inventario.map((i) => [i.insumoId, i.stock]));
}
