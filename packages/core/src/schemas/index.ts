import { z } from "zod";

// ── Enumeraciones ────────────────────────────────────────────────────────────
export const UnidadSchema = z.enum(["g", "ml", "unid"]);
export const AreaSchema = z.enum(["COCINA", "BARRA"]);
export const CategoriaSchema = z.enum(["PLATOS", "BEBIDAS"]);
export const ModalidadSchema = z.enum(["MESA", "PARA_LLEVAR"]);
/** ENTREGADO aparece en el historial de ventas; el flujo de Cocina/Barra termina en LISTO. */
export const EstadoComandaSchema = z.enum(["PENDIENTE", "EN_PREPARACION", "LISTO", "ENTREGADO"]);

const id = z.string().min(1);
const cantidadPositiva = z.number().positive();

// ── Catálogo ─────────────────────────────────────────────────────────────────
export const ProductoSchema = z.object({
  id,
  nombre: z.string(),
  categoria: CategoriaSchema,
  area: AreaSchema,
  precioVenta: cantidadPositiva,
});

export const ProveedorSchema = z.object({ id, nombre: z.string() });

export const InsumoSchema = z.object({
  id,
  nombre: z.string(),
  unidad: UnidadSchema,
  proveedorId: id,
  /** Bs por unidad base (g, ml o unid). */
  costoUnitario: z.number().nonnegative(),
  stockMinimo: z.number().nonnegative(),
  esEnvase: z.boolean().optional(),
});

export const LineaRecetaSchema = z.object({
  productoId: id,
  insumoId: id,
  cantidad: cantidadPositiva,
});

export const InventarioSchema = z.object({ insumoId: id, stock: z.number() });

export const PrecioHistoricoSchema = z.object({
  id,
  insumoId: id,
  proveedorId: id,
  fecha: z.string(),
  precioUnitario: z.number().nonnegative(),
  observacion: z.string().optional(),
});

export const MermaSchema = z.object({
  id,
  fecha: z.string(),
  insumoId: id,
  cantidad: cantidadPositiva,
  motivo: z.string(),
});

// ── Pedidos ──────────────────────────────────────────────────────────────────
export const ItemPedidoSchema = z.object({
  productoId: id,
  cantidad: z.number().int().positive(),
  /** Precio congelado al momento de la venta (opcional al crear). */
  precioUnitario: z.number().positive().optional(),
});

export const PedidoSchema = z
  .object({
    id,
    fechaHora: z.string(),
    modalidad: ModalidadSchema,
    mesa: z.number().int().positive().optional(),
    estado: EstadoComandaSchema.optional(),
    items: z.array(ItemPedidoSchema).min(1),
  })
  .refine((p) => p.modalidad !== "MESA" || p.mesa !== undefined, {
    message: "Un pedido en mesa requiere número de mesa",
    path: ["mesa"],
  });

/** Entrada del mesero para crear un pedido (el id y la fecha los pone el sistema). */
export const CrearPedidoSchema = z
  .object({
    modalidad: ModalidadSchema,
    mesa: z.number().int().positive().optional(),
    items: z.array(ItemPedidoSchema.omit({ precioUnitario: true })).min(1),
  })
  .refine((p) => p.modalidad !== "MESA" || p.mesa !== undefined, {
    message: "Un pedido en mesa requiere número de mesa",
    path: ["mesa"],
  });

export const ComandaSchema = z.object({
  pedidoId: id,
  area: AreaSchema,
  estado: EstadoComandaSchema,
  items: z.array(ItemPedidoSchema),
});

// ── Compras (contrato compartido por la regla tradicional y la IA) ─────────────
export const RecomendacionCompraSchema = z.object({
  insumoId: id,
  cantidad: z.number().nonnegative(),
  /** Fecha sugerida de compra (YYYY-MM-DD). */
  fechaCompra: z.string(),
  justificacion: z.string(),
  origen: z.enum(["REGLA_TRADICIONAL", "IA"]),
  /** 0..1; solo aplica a recomendaciones de IA. */
  confianza: z.number().min(0).max(1).optional(),
});

export const RespuestaComprasIASchema = z.object({
  recomendaciones: z.array(RecomendacionCompraSchema.omit({ origen: true })),
  resumen: z.string(),
});

// ── Semilla completa ─────────────────────────────────────────────────────────
export const SeedSchema = z.object({
  menu: z.array(ProductoSchema),
  proveedores: z.array(ProveedorSchema),
  insumos: z.array(InsumoSchema),
  inventario: z.array(InventarioSchema),
  recetas: z.array(LineaRecetaSchema),
  preciosHistoricos: z.array(PrecioHistoricoSchema),
  pedidosHistoricos: z.array(PedidoSchema),
  mermas: z.array(MermaSchema),
});

export type Seed = z.infer<typeof SeedSchema>;

/** Valida datos de semilla (p. ej. `seedRaw` de `@el-valle/data`). Lanza si no cumplen. */
export function parseSeed(raw: unknown): Seed {
  return SeedSchema.parse(raw);
}
