/**
 * Regla TRADICIONAL de compras (sin IA). Es la línea base con la que se
 * comparan las recomendaciones de IA (rúbrica B: comparación con alternativa sin IA).
 */
import type { Insumo, RecomendacionCompra, Stock } from "./domain/types.js";
import { FACTOR_REPOSICION } from "./reglas.js";

/**
 * Si el stock está por debajo del mínimo, comprar hoy lo necesario para
 * llegar a FACTOR_REPOSICION × mínimo. No considera demanda, precios ni mermas.
 */
export function reglaTradicionalCompra(
  stock: Stock,
  insumos: readonly Insumo[],
  fechaHoy: string,
): RecomendacionCompra[] {
  return insumos
    .filter((i) => (stock[i.id] ?? 0) < i.stockMinimo)
    .map((i) => {
      const actual = stock[i.id] ?? 0;
      const objetivo = FACTOR_REPOSICION * i.stockMinimo;
      return {
        insumoId: i.id,
        cantidad: objetivo - actual,
        fechaCompra: fechaHoy,
        justificacion: `Stock ${actual} ${i.unidad} < mínimo ${i.stockMinimo} ${i.unidad}; reponer hasta ${objetivo} ${i.unidad}.`,
        origen: "REGLA_TRADICIONAL" as const,
      };
    });
}
