/**
 * Caso práctico oficial de la demo en vivo (sección 7 del paquete de datos).
 * Si estos tests pasan, la parte determinista de la demo es correcta.
 */
import { describe, expect, it } from "vitest";
import {
  alertasStockMinimo,
  consumoPedido,
  costearMenu,
  descontarInventario,
  enrutarPedido,
  impactoCambioPrecio,
  redondear,
  sumarConsumos,
} from "../src/index.js";
import { caso, catalogo, seed, stockInicial } from "./fixtures.js";

describe("Caso práctico: costos base", () => {
  it("coincide con el costo base y margen del menú oficial", () => {
    const porId = Object.fromEntries(costearMenu(catalogo).map((c) => [c.productoId, c]));
    const esperado: Record<string, [number, number]> = {
      "PROD-01": [11.4, 59.3],
      "PROD-02": [15.4, 56.0],
      "PROD-03": [9.55, 56.6],
      "PROD-04": [3.6, 64.0],
      "PROD-05": [4.5, 43.8],
    };
    for (const [id, [costo, margenPct]] of Object.entries(esperado)) {
      expect(redondear(porId[id]!.costo, 2)).toBe(costo);
      expect(redondear(porId[id]!.margen * 100, 1)).toBe(margenPct);
    }
  });
});

describe("Caso práctico: pedidos en hora pico", () => {
  const consumoTotal = sumarConsumos(caso.pedidos.map((p) => consumoPedido(p, catalogo)));

  it("envía platos a Cocina y bebidas a Barra", () => {
    const [ped101, ped102] = caso.pedidos;
    const comandas101 = enrutarPedido(ped101!, catalogo);
    expect(comandas101.map((c) => c.area).sort()).toEqual(["BARRA", "COCINA"]);
    expect(comandas101.find((c) => c.area === "COCINA")!.items.map((i) => i.productoId)).toEqual(["PROD-01"]);
    expect(comandas101.find((c) => c.area === "BARRA")!.items.map((i) => i.productoId)).toEqual(["PROD-04"]);
    expect(enrutarPedido(ped102!, catalogo).every((c) => c.estado === "PENDIENTE")).toBe(true);
  });

  it("consume 2,060 g de carne y 3,000 g de naranja", () => {
    expect(consumoTotal["INS-01"]).toBe(2060);
    expect(consumoTotal["INS-11"]).toBe(3000);
    expect(consumoTotal["INS-12"]).toBe(4);
  });

  it("descuenta 8 envases solo en el pedido para llevar (1 por plato)", () => {
    const [ped101, ped102, ped103] = caso.pedidos;
    expect(consumoPedido(ped101!, catalogo)["INS-13"]).toBeUndefined();
    expect(consumoPedido(ped102!, catalogo)["INS-13"]).toBe(8);
    expect(consumoPedido(ped103!, catalogo)["INS-13"]).toBeUndefined();
  });

  it("deja el stock final esperado y dispara alertas en carne y naranja", () => {
    const resultado = descontarInventario(stockInicial, consumoTotal);
    expect(resultado.ok).toBe(true);
    if (!resultado.ok) return;

    for (const [insumoId, stock] of Object.entries(caso.esperado.stockFinal)) {
      expect(resultado.stock[insumoId]).toBe(stock);
    }
    const alertas = alertasStockMinimo(resultado.stock, seed.insumos).map((a) => a.insumoId);
    expect(alertas.sort()).toEqual([...caso.esperado.alertas].sort());
  });

  it("no descuenta nada si un insumo no alcanza", () => {
    const resultado = descontarInventario({ ...stockInicial, "INS-01": 100 }, consumoTotal);
    expect(resultado.ok).toBe(false);
    if (resultado.ok) return;
    expect(resultado.faltantes).toEqual([{ insumoId: "INS-01", requerido: 2060, disponible: 100 }]);
  });
});

describe("Caso práctico: alza de la carne a 0.0560 Bs/g", () => {
  const impacto = impactoCambioPrecio(
    seed.menu,
    seed.insumos,
    seed.recetas,
    caso.cambioPrecio.insumoId,
    caso.cambioPrecio.precioUnitario,
  );

  it("solo afecta a los platos que usan carne", () => {
    expect(impacto.map((i) => i.productoId).sort()).toEqual(["PROD-01", "PROD-02", "PROD-03"]);
  });

  it("recalcula costos y márgenes según el caso oficial", () => {
    for (const i of impacto) {
      const e = caso.esperado.costos[i.productoId as keyof typeof caso.esperado.costos];
      expect(redondear(i.costoAntes, 2)).toBe(e.antes);
      expect(redondear(i.costoDespues, 2)).toBe(e.despues);
      expect(redondear(i.margenAntes * 100, 1)).toBe(e.margenAntes);
      expect(redondear(i.margenDespues * 100, 1)).toBe(e.margenDespues);
    }
  });
});
