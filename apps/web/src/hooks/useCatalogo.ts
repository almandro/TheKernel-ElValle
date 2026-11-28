import { crearCatalogo, type Catalogo, type Insumo, type LineaReceta, type Producto } from "@el-valle/core";
import { useEffect, useState } from "react";
import { seedRaw } from "@el-valle/data";
import { parseSeed } from "@el-valle/core";
import { leerCatalogoLocal, sincronizarCatalogo } from "../db/local";

export interface EstadoCatalogo {
  productos: Producto[];
  insumos: Insumo[];
  recetas: LineaReceta[];
  catalogo: Catalogo;
  origen: "api" | "local" | "semilla";
}

/** Catálogo disponible offline: API si hay conexión, si no IndexedDB o la semilla. */
export function useCatalogo(version = 0): EstadoCatalogo | null {
  const [estado, setEstado] = useState<EstadoCatalogo | null>(null);

  useEffect(() => {
    let activo = true;
    (async () => {
      try {
        const origen = await sincronizarCatalogo();
        const { productos, insumos, recetas } = await leerCatalogoLocal();
        if (activo) setEstado({ productos, insumos, recetas, origen, catalogo: crearCatalogo(productos, insumos, recetas) });
      } catch {
        const seed = parseSeed(seedRaw);
        const { insumos, recetas, menu: productos } = seed;
        if (activo) setEstado({ productos, insumos, recetas, origen: "semilla", catalogo: crearCatalogo(productos, insumos, recetas) });
      }
    })();
    return () => {
      activo = false;
    };
  }, [version]);

  return estado;
}
