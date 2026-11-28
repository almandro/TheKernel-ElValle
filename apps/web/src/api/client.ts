import type { Area, Insumo, LineaReceta, Merma, PrecioHistorico, Producto, Proveedor, RecomendacionCompra } from "@el-valle/core";
const BASE = "/api";
async function pedir<T>(ruta: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${ruta}`, { ...init, signal: init?.signal ?? AbortSignal.timeout(10000), headers: { "Content-Type": "application/json", ...init?.headers } });
  } catch {
    throw new Error("No se pudo contactar con la API. Si enviaste un pedido, comprueba las comandas antes de volver a enviarlo.");
  }
  if (!res.ok) { const data = await res.json().catch(() => ({})); throw new Error(data.error || `Error ${res.status}`); }
  return res.json() as Promise<T>;
}
const post = <T,>(ruta: string, body: unknown) => pedir<T>(ruta, { method: "POST", body: JSON.stringify(body) });
export interface Comanda {
  pedidoId: string;
  area: Area;
  estado: "PENDIENTE" | "EN_PREPARACION" | "LISTO";
  fechaHora: string;
  modalidad: "MESA" | "PARA_LLEVAR";
  mesa: number | null;
  total: number;
  items: { productoId: string; cantidad: number }[];
}
export const api = {
  health: () => pedir<{ok:boolean}>("/health"),
  catalogo: () => pedir<{productos:Producto[];insumos:Insumo[];recetas:LineaReceta[]}>("/catalogo"),
  proveedores: () => pedir<Proveedor[]>("/proveedores"),
  inventario: () => pedir<{stock:Record<string,number>;alertas:{insumoId:string;nombre:string;stock:number;stockMinimo:number}[]}>("/inventario"),
  pedido: (body: unknown) => post<{pedidoId:string;total:number}>("/pedidos", body),
  comandas: (area?:Area) => pedir<Comanda[]>(area ? `/comandas?area=${area}` : "/comandas"),
  avanzar: (id:string, area:string) => post(`/comandas/${id}/${area}/avanzar`, {}),
  precio: (id:string, precioUnitario:number, detalle?:{fecha?:string;observacion?:string}) => post<{impacto:{productoId:string;costoAntes:number;costoDespues:number;margenAntes:number;margenDespues:number}[]}>(`/insumos/${id}/precio`, {precioUnitario,...detalle}),
  merma: (body:unknown) => post("/mermas",body),
  mermas: () => pedir<Merma[]>("/mermas"),
  preciosHistoricos: () => pedir<PrecioHistorico[]>("/precios"),
  ventas: () => pedir<{
    pedidos: { id: string; total: number; fechaHora: string; modalidad: "MESA" | "PARA_LLEVAR"; mesa: number | null }[];
    items: { pedidoId: string; productoId: string; cantidad: number; costoUnitario: number | null }[];
  }>("/ventas"),
  decision: (body: unknown) => post("/ai/compras/decision", body),
  compras: () => pedir<{tradicional:RecomendacionCompra[];ia:{disponible:boolean;motivo?:string;resumen?:string;recomendaciones?:RecomendacionCompra[]}}>("/ai/compras"),
};
export function escucharEventos(alRecibir:(tipo:string,datos:unknown)=>void):()=>void {
  const fuente=new EventSource(`${BASE}/eventos`);
  for(const tipo of ["pedido.creado","comanda.actualizada","inventario.actualizado","precio.actualizado"]) fuente.addEventListener(tipo,e=>alRecibir(tipo,JSON.parse((e as MessageEvent).data)));
  return ()=>fuente.close();
}
