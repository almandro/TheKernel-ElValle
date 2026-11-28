/**
 * "Compras inteligentes" — STUB.
 *
 * Contrato ya definido: la salida de la IA debe validarse con
 * `RespuestaComprasIASchema` (@el-valle/core) antes de mostrarse, y nunca se
 * aplica sola: el administrador aprueba, edita o rechaza (human-in-the-loop).
 *
 * Pendiente de implementar:
 *  1. Construir los datos de entrada de forma determinista (consumo histórico, stock,
 *     mínimos, tendencia de precios y mermas por insumo).
 *  2. Llamar al modelo pidiendo salida estructurada (JSON).
 *  3. Validar con Zod, acotar valores absurdos y marcar divergencias con la regla tradicional.
 *  4. Guardar en la tabla `recomendaciones` con decision = PENDIENTE.
 */
import type { RecomendacionCompra } from "@el-valle/core";
import { config } from "../config.js";

export type ResultadoIA =
  | { disponible: true; recomendaciones: RecomendacionCompra[]; resumen: string }
  | { disponible: false; motivo: string };

export async function recomendarComprasIA(_contexto: unknown): Promise<ResultadoIA> {
  if (!config.anthropicApiKey) {
    return { disponible: false, motivo: "Sin ANTHROPIC_API_KEY: se muestra solo la regla tradicional." };
  }
  return { disponible: false, motivo: "Módulo de IA aún no implementado." };
}
