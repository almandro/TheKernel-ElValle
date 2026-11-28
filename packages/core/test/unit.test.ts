import { describe, expect, it } from "vitest";
import {
  aplicarMerma,
  avanzarComanda,
  CrearPedidoSchema,
  formatearBs,
  puedeTransicionar,
  redondear,
  reglaTradicionalCompra,
  siguienteEstado,
} from "../src/index.js";
import { seed, stockInicial } from "./fixtures.js";

describe("redondear", () => {
  it("redondea half-up sin el error de toFixed", () => {
    expect((1.005).toFixed(2)).toBe("1.00"); // el problema que evitamos
    expect(redondear(1.005)).toBe(1.01);
    expect(redondear(10.425)).toBe(10.43);
    expect(redondear(9.545)).toBe(9.55);
    expect(formatearBs(12.52)).toBe("12.52 Bs");
  });
});

describe("estados de comanda", () => {
  it("avanza un paso a la vez", () => {
    expect(siguienteEstado("PENDIENTE")).toBe("EN_PREPARACION");
    expect(puedeTransicionar("PENDIENTE", "LISTO")).toBe(false);
    const c = avanzarComanda({ pedidoId: "X", area: "COCINA", estado: "EN_PREPARACION", items: [] });
    expect(c.estado).toBe("LISTO");
    expect(() => avanzarComanda(c)).toThrow();
  });
});

describe("mermas", () => {
  it("descuenta sin dejar stock negativo", () => {
    expect(aplicarMerma({ "INS-01": 100 }, { insumoId: "INS-01", cantidad: 180 })["INS-01"]).toBe(0);
  });
});

describe("validación de pedidos", () => {
  it("exige número de mesa en modalidad MESA", () => {
    expect(CrearPedidoSchema.safeParse({ modalidad: "MESA", items: [{ productoId: "PROD-01", cantidad: 1 }] }).success).toBe(false);
    expect(CrearPedidoSchema.safeParse({ modalidad: "PARA_LLEVAR", items: [{ productoId: "PROD-01", cantidad: 1 }] }).success).toBe(true);
  });
});

describe("regla tradicional de compra", () => {
  it("repone hasta 2× el mínimo los insumos bajo el mínimo", () => {
    const recs = reglaTradicionalCompra({ ...stockInicial, "INS-01": 440 }, seed.insumos, "2026-11-28");
    expect(recs).toHaveLength(1);
    expect(recs[0]).toMatchObject({ insumoId: "INS-01", cantidad: 2560, origen: "REGLA_TRADICIONAL" });
  });
});

describe("catálogo configurable", () => {
  it("utiliza el envase marcado en el catálogo y no un ID específico", async () => {
    const { crearCatalogo, consumoPedido } = await import("../src/index.js");
    const insumos = seed.insumos.map(i => i.esEnvase ? { ...i, id: "ENVASE-NUEVO" } : i);
    const catalogo = crearCatalogo(seed.menu, insumos, seed.recetas);
    const plato = seed.menu.find(p => p.area === "COCINA")!;
    const consumo = consumoPedido({ modalidad: "PARA_LLEVAR", items: [{ productoId: plato.id, cantidad: 2 }] }, catalogo);
    expect(consumo["ENVASE-NUEVO"]).toBe(2);
    expect(consumo["INS-13"]).toBeUndefined();
  });
});
