/** Cliente HTTP mínimo hacia la API (vía proxy /api de Vite). */
import type { Insumo, LineaReceta, Producto } from "@el-valle/core";

const BASE = "/api";

async function pedir<T>(ruta: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${ruta}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}

export const api = {
  health: () => pedir<{ ok: boolean }>("/health"),
  catalogo: () => pedir<{ productos: Producto[]; insumos: Insumo[]; recetas: LineaReceta[] }>("/catalogo"),
};

/** Suscripción a eventos en tiempo real del servidor (SSE). Devuelve la función para cerrar. */
export function escucharEventos(alRecibir: (tipo: string, datos: unknown) => void): () => void {
  const fuente = new EventSource(`${BASE}/eventos`);
  const tipos = ["pedido.creado", "comanda.actualizada", "inventario.actualizado", "precio.actualizado"];
  for (const tipo of tipos) fuente.addEventListener(tipo, (e) => alRecibir(tipo, JSON.parse((e as MessageEvent).data)));
  return () => fuente.close();
}
