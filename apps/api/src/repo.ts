/** Lectura de la base convertida a los tipos de @el-valle/core. */
import { crearCatalogo, type Catalogo, type Insumo, type LineaReceta, type Producto, type Stock } from "@el-valle/core";
import type { DB } from "./db/client.js";
import * as t from "./db/schema.js";

type Executor = Pick<DB, "select">;

export interface Estado {
  productos: Producto[];
  insumos: Insumo[];
  recetas: LineaReceta[];
  stock: Stock;
  catalogo: Catalogo;
}

export async function cargarEstado(db: Executor): Promise<Estado> {
  const [productos, filasInsumos, recetas] = await Promise.all([
    db.select().from(t.productos),
    db.select().from(t.insumos),
    db.select().from(t.recetas),
  ]);
  const insumos: Insumo[] = filasInsumos.map(({ stock: _stock, ...i }) => i);
  const stock: Stock = Object.fromEntries(filasInsumos.map((i) => [i.id, i.stock]));
  return { productos, insumos, recetas, stock, catalogo: crearCatalogo(productos, insumos, recetas) };
}
