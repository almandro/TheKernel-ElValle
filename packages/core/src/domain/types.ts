/**
 * Tipos del dominio. Se derivan de los esquemas Zod para que exista una
 * única fuente de verdad (validación en runtime + tipos en compilación).
 */
import type { z } from "zod";
import type {
  AreaSchema,
  CategoriaSchema,
  ComandaSchema,
  EstadoComandaSchema,
  InsumoSchema,
  ItemPedidoSchema,
  LineaRecetaSchema,
  MermaSchema,
  ModalidadSchema,
  PedidoSchema,
  PrecioHistoricoSchema,
  ProductoSchema,
  ProveedorSchema,
  RecomendacionCompraSchema,
  UnidadSchema,
} from "../schemas/index.js";

export type Unidad = z.infer<typeof UnidadSchema>;
export type Area = z.infer<typeof AreaSchema>;
export type Categoria = z.infer<typeof CategoriaSchema>;
export type Modalidad = z.infer<typeof ModalidadSchema>;
export type EstadoComanda = z.infer<typeof EstadoComandaSchema>;

export type Producto = z.infer<typeof ProductoSchema>;
export type Proveedor = z.infer<typeof ProveedorSchema>;
export type Insumo = z.infer<typeof InsumoSchema>;
export type LineaReceta = z.infer<typeof LineaRecetaSchema>;
export type PrecioHistorico = z.infer<typeof PrecioHistoricoSchema>;
export type Merma = z.infer<typeof MermaSchema>;
export type ItemPedido = z.infer<typeof ItemPedidoSchema>;
export type Pedido = z.infer<typeof PedidoSchema>;
export type Comanda = z.infer<typeof ComandaSchema>;
export type RecomendacionCompra = z.infer<typeof RecomendacionCompraSchema>;

/** Existencias por insumo: insumoId → cantidad en su unidad (g, ml o unid). */
export type Stock = Record<string, number>;

/** Consumo de insumos: insumoId → cantidad. */
export type Consumo = Record<string, number>;
