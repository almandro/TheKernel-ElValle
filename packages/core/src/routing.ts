/** Enrutamiento de pedidos a Cocina (platos) y Barra (bebidas). */
import { obtener, type Catalogo } from "./catalogo.js";
import type { Area, Comanda, Pedido } from "./domain/types.js";

/** Divide un pedido en una comanda por área. Un área sin ítems no genera comanda. */
export function enrutarPedido(pedido: Pick<Pedido, "id" | "items">, catalogo: Catalogo): Comanda[] {
  const porArea = new Map<Area, Comanda>();
  for (const item of pedido.items) {
    const { area } = obtener(catalogo.productos, item.productoId, "Producto");
    const comanda: Comanda = porArea.get(area) ?? { pedidoId: pedido.id, area, estado: "PENDIENTE", items: [] };
    comanda.items.push(item);
    porArea.set(area, comanda);
  }
  return [...porArea.values()];
}
