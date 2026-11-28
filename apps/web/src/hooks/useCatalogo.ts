import { crearCatalogo, type Catalogo, type Insumo, type LineaReceta, type Producto } from "@el-valle/core";
import { useEffect, useState } from "react";
import { leerCatalogoLocal, sincronizarCatalogo } from "../db/local";

export interface EstadoCatalogo {
  productos: Producto[];
  insumos: Insumo[];
  recetas: LineaReceta[];
  catalogo: Catalogo;
  origen: "api" | "local" | "semilla";
}

/** Catálogo disponible offline: API si hay conexión, si no IndexedDB o la semilla. */
export function useCatalogo(): EstadoCatalogo | null {
  const [estado, setEstado] = useState<EstadoCatalogo | null>(null);

  useEffect(() => {
    let activo = true;
    (async () => {
      const origen = await sincronizarCatalogo();
      const { productos, insumos, recetas } = await leerCatalogoLocal();
      if (activo) setEstado({ productos, insumos, recetas, origen, catalogo: crearCatalogo(productos, insumos, recetas) });
    })();
    return () => {
      activo = false;
    };
  }, []);

  return estado;
}
