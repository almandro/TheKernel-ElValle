import type { Insumo, LineaReceta, Producto } from "./domain/types.js";

/** Índice por id; lanza un error claro si falta un id referenciado. */
export function indexar<T extends { id: string }>(lista: readonly T[]): Map<string, T> {
  return new Map(lista.map((x) => [x.id, x]));
}

export function obtener<T>(mapa: Map<string, T>, id: string, tipo: string): T {
  const valor = mapa.get(id);
  if (valor === undefined) throw new Error(`${tipo} no encontrado: ${id}`);
  return valor;
}

/** Líneas de receta agrupadas por producto. */
export function recetasPorProducto(recetas: readonly LineaReceta[]): Map<string, LineaReceta[]> {
  const mapa = new Map<string, LineaReceta[]>();
  for (const linea of recetas) {
    const lista = mapa.get(linea.productoId) ?? [];
    lista.push(linea);
    mapa.set(linea.productoId, lista);
  }
  return mapa;
}

/** Catálogo listo para consultar, construido una vez a partir de la semilla. */
export interface Catalogo {
  productos: Map<string, Producto>;
  insumos: Map<string, Insumo>;
  recetas: Map<string, LineaReceta[]>;
}

export function crearCatalogo(
  productos: readonly Producto[],
  insumos: readonly Insumo[],
  recetas: readonly LineaReceta[],
): Catalogo {
  return {
    productos: indexar(productos),
    insumos: indexar(insumos),
    recetas: recetasPorProducto(recetas),
  };
}
