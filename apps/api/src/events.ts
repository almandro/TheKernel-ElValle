/**
 * Bus de eventos en memoria para notificar en tiempo real (SSE) a Cocina, Barra
 * y Administración. Suficiente para un solo proceso de API en la red local.
 */
export type Evento =
  | { tipo: "pedido.creado"; pedidoId: string }
  | { tipo: "comanda.actualizada"; pedidoId: string; area: string; estado: string }
  | { tipo: "inventario.actualizado" }
  | { tipo: "precio.actualizado"; insumoId: string };

type Oyente = (e: Evento) => void;
const oyentes = new Set<Oyente>();

export function emitir(evento: Evento): void {
  for (const o of oyentes) o(evento);
}

export function suscribir(oyente: Oyente): () => void {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}
