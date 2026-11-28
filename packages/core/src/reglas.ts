/** Constantes de reglas operativas del negocio. */

/** Insumo que se descuenta en pedidos para llevar. */
export const INSUMO_ENVASE = "INS-13";

/**
 * Un envase por cada plato (producto del área Cocina) en un pedido para llevar.
 * Interpretación tomada del caso PED-102: 4 + 4 platos = 8 envases. Las bebidas no llevan envase.
 */
export const ENVASES_POR_PLATO = 1;

/** Regla tradicional de compra: reponer hasta N veces el stock mínimo. */
export const FACTOR_REPOSICION = 2;
