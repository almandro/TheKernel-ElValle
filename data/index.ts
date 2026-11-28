/**
 * Datos del reto "Silpanchería El Valle" (Hackathon Cochabamba 2026).
 *
 * FUENTE: "Paquete de Datos de Referencia" entregado por la organización.
 * Son datos SINTÉTICOS del caso de estudio: no representan un negocio real
 * ni contienen datos personales.
 *
 * Este paquete no tiene tipos propios: los consumidores validan el contenido
 * con los esquemas Zod de `@el-valle/core` (ver `parseSeed`).
 */
import menu from "./seed/menu.json";
import proveedores from "./seed/proveedores.json";
import insumos from "./seed/insumos.json";
import inventario from "./seed/inventario.json";
import recetas from "./seed/recetas.json";
import preciosHistoricos from "./seed/precios_historicos.json";
import pedidosHistoricos from "./seed/pedidos_historicos.json";
import mermas from "./seed/mermas.json";
import casoPractico from "./seed/caso_practico.json";

export const FUENTE_DATOS =
  "Paquete de Datos de Referencia — Hackathon Cochabamba 2026 (datos sintéticos del caso de estudio)";

export const seedRaw = {
  menu,
  proveedores,
  insumos,
  inventario,
  recetas,
  preciosHistoricos,
  pedidosHistoricos,
  mermas,
} as const;

export const casoPracticoRaw = casoPractico;
