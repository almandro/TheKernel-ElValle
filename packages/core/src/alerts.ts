/** Alertas de stock mínimo. REGLA DETERMINISTA: no usa IA. */
import type { Insumo, Stock } from "./domain/types.js";

export interface AlertaStock {
  insumoId: string;
  nombre: string;
  stock: number;
  stockMinimo: number;
  /** Cuánto falta para volver al mínimo. */
  deficit: number;
  nivel: "BAJO" | "AGOTADO";
}

/** Insumos con stock por debajo del mínimo (criterio del caso: stock < mínimo). */
export function alertasStockMinimo(stock: Stock, insumos: readonly Insumo[]): AlertaStock[] {
  return insumos
    .map((insumo) => ({ insumo, actual: stock[insumo.id] ?? 0 }))
    .filter(({ insumo, actual }) => actual < insumo.stockMinimo)
    .map(({ insumo, actual }) => ({
      insumoId: insumo.id,
      nombre: insumo.nombre,
      stock: actual,
      stockMinimo: insumo.stockMinimo,
      deficit: insumo.stockMinimo - actual,
      nivel: actual <= 0 ? "AGOTADO" : "BAJO",
    }));
}
