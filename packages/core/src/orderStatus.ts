/** Máquina de estados de una comanda: PENDIENTE → EN_PREPARACION → LISTO → ENTREGADO. */
import type { Comanda, EstadoComanda } from "./domain/types.js";

export const ORDEN_ESTADOS: readonly EstadoComanda[] = ["PENDIENTE", "EN_PREPARACION", "LISTO", "ENTREGADO"];

export function siguienteEstado(estado: EstadoComanda): EstadoComanda | null {
  const i = ORDEN_ESTADOS.indexOf(estado);
  return ORDEN_ESTADOS[i + 1] ?? null;
}

/** Solo se permite avanzar un paso a la vez. */
export function puedeTransicionar(desde: EstadoComanda, hacia: EstadoComanda): boolean {
  return siguienteEstado(desde) === hacia;
}

export function avanzarComanda(comanda: Comanda): Comanda {
  const siguiente = siguienteEstado(comanda.estado);
  if (!siguiente) throw new Error(`La comanda ${comanda.pedidoId}/${comanda.area} ya está en estado final`);
  return { ...comanda, estado: siguiente };
}
