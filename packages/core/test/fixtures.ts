import { casoPracticoRaw, seedRaw } from "@el-valle/data";
import { crearCatalogo, parseSeed, PedidoSchema, PrecioHistoricoSchema, stockDesdeInventario } from "../src/index.js";

export const seed = parseSeed(seedRaw);
export const catalogo = crearCatalogo(seed.menu, seed.insumos, seed.recetas);
export const stockInicial = stockDesdeInventario(seed.inventario);

export const caso = {
  cambioPrecio: PrecioHistoricoSchema.parse(casoPracticoRaw.cambioPrecio),
  pedidos: casoPracticoRaw.pedidos.map((p) => PedidoSchema.parse(p)),
  esperado: casoPracticoRaw.esperado,
};
