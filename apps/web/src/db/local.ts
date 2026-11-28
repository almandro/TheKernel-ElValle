/**
 * Base local del dispositivo (IndexedDB vía Dexie). Permite abrir la app y
 * consultar el catálogo sin conexión.
 */
import { parseSeed, type Insumo, type LineaReceta, type Producto } from "@el-valle/core";
import { seedRaw } from "@el-valle/data";
import Dexie, { type EntityTable } from "dexie";
import { api } from "../api/client";

interface Meta {
  clave: string;
  valor: string;
}

export const dbLocal = new Dexie("el-valle-pos") as Dexie & {
  productos: EntityTable<Producto, "id">;
  insumos: EntityTable<Insumo, "id">;
  recetas: EntityTable<LineaReceta & { clave: string }, "clave">;
  meta: EntityTable<Meta, "clave">;
};

dbLocal.version(1).stores({
  productos: "id, area",
  insumos: "id",
  recetas: "clave, productoId",
  meta: "clave",
});

async function guardarCatalogo(productos: Producto[], insumos: Insumo[], recetas: LineaReceta[], origen: string) {
  await dbLocal.transaction("rw", [dbLocal.productos, dbLocal.insumos, dbLocal.recetas, dbLocal.meta], async () => {
    await Promise.all([dbLocal.productos.clear(), dbLocal.insumos.clear(), dbLocal.recetas.clear()]);
    await dbLocal.productos.bulkPut(productos);
    await dbLocal.insumos.bulkPut(insumos);
    await dbLocal.recetas.bulkPut(recetas.map((r) => ({ ...r, clave: `${r.productoId}:${r.insumoId}` })));
    await dbLocal.meta.put({ clave: "catalogo.origen", valor: `${origen} @ ${new Date().toISOString()}` });
  });
}

/**
 * Sincroniza el catálogo: intenta traerlo de la API; si no hay conexión y la
 * base local está vacía, usa la semilla empaquetada en la app.
 */
export async function sincronizarCatalogo(): Promise<"api" | "local" | "semilla"> {
  try {
    const { productos, insumos, recetas } = await api.catalogo();
    await guardarCatalogo(productos, insumos, recetas, "api");
    return "api";
  } catch {
    if ((await dbLocal.productos.count()) > 0) return "local";
    const seed = parseSeed(seedRaw);
    await guardarCatalogo(seed.menu, seed.insumos, seed.recetas, "semilla");
    return "semilla";
  }
}

export async function leerCatalogoLocal() {
  const [productos, insumos, recetas] = await Promise.all([
    dbLocal.productos.toArray(),
    dbLocal.insumos.toArray(),
    dbLocal.recetas.toArray(),
  ]);
  return { productos, insumos, recetas: recetas.map(({ clave: _clave, ...r }) => r) };
}
