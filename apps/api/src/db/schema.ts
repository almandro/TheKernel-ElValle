import { integer, primaryKey, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const proveedores = sqliteTable("proveedores", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
});

export const productos = sqliteTable("productos", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  categoria: text("categoria", { enum: ["PLATOS", "BEBIDAS"] }).notNull(),
  area: text("area", { enum: ["COCINA", "BARRA"] }).notNull(),
  precioVenta: real("precio_venta").notNull(),
});

/** Insumo + existencias actuales (05_Inventario) en la misma fila. */
export const insumos = sqliteTable("insumos", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  unidad: text("unidad", { enum: ["g", "ml", "unid"] }).notNull(),
  proveedorId: text("proveedor_id").notNull().references(() => proveedores.id),
  costoUnitario: real("costo_unitario").notNull(),
  stockMinimo: real("stock_minimo").notNull(),
  stock: real("stock").notNull(),
  esEnvase: integer("es_envase", { mode: "boolean" }).notNull().default(false),
});

export const recetas = sqliteTable(
  "recetas",
  {
    productoId: text("producto_id").notNull().references(() => productos.id),
    insumoId: text("insumo_id").notNull().references(() => insumos.id),
    cantidad: real("cantidad").notNull(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.productoId, t.insumoId] }) }),
);

export const preciosHistoricos = sqliteTable("precios_historicos", {
  id: text("id").primaryKey(),
  insumoId: text("insumo_id").notNull().references(() => insumos.id),
  proveedorId: text("proveedor_id").notNull().references(() => proveedores.id),
  fecha: text("fecha").notNull(),
  precioUnitario: real("precio_unitario").notNull(),
  observacion: text("observacion"),
});

export const mermas = sqliteTable("mermas", {
  id: text("id").primaryKey(),
  fecha: text("fecha").notNull(),
  insumoId: text("insumo_id").notNull().references(() => insumos.id),
  cantidad: real("cantidad").notNull(),
  motivo: text("motivo").notNull(),
});

export const pedidos = sqliteTable("pedidos", {
  id: text("id").primaryKey(),
  fechaHora: text("fecha_hora").notNull(),
  modalidad: text("modalidad", { enum: ["MESA", "PARA_LLEVAR"] }).notNull(),
  mesa: integer("mesa"),
  total: real("total").notNull(),
});

export const pedidoItems = sqliteTable("pedido_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  pedidoId: text("pedido_id").notNull().references(() => pedidos.id),
  productoId: text("producto_id").notNull().references(() => productos.id),
  cantidad: integer("cantidad").notNull(),
  /** Precio congelado al momento de la venta. */
  precioUnitario: real("precio_unitario").notNull(),
  costoUnitario: real("costo_unitario"),
});

export const comandas = sqliteTable(
  "comandas",
  {
    pedidoId: text("pedido_id").notNull().references(() => pedidos.id),
    area: text("area", { enum: ["COCINA", "BARRA"] }).notNull(),
    estado: text("estado", { enum: ["PENDIENTE", "EN_PREPARACION", "LISTO", "ENTREGADO"] }).notNull(),
    actualizadoEn: text("actualizado_en").notNull(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.pedidoId, t.area] }) }),
);

/** Recomendaciones de compra y la decisión del administrador (human-in-the-loop). */
export const recomendaciones = sqliteTable("recomendaciones", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  insumoId: text("insumo_id").notNull().references(() => insumos.id),
  cantidad: real("cantidad").notNull(),
  fechaCompra: text("fecha_compra").notNull(),
  justificacion: text("justificacion").notNull(),
  origen: text("origen", { enum: ["REGLA_TRADICIONAL", "IA"] }).notNull(),
  confianza: real("confianza"),
  decision: text("decision", { enum: ["PENDIENTE", "APROBADA", "EDITADA", "RECHAZADA"] })
    .notNull()
    .default("PENDIENTE"),
  cantidadAprobada: real("cantidad_aprobada"),
  creadoEn: text("creado_en").notNull(),
});
