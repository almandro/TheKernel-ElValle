/**
 * Redondeo seguro. Los cálculos se hacen sin redondear y se redondea SOLO al
 * presentar. `toFixed` y `Math.round(x * 100) / 100` fallan con algunos valores
 * por la representación binaria: (1.005).toFixed(2) === "1.00" en vez de "1.01".
 * El caso oficial tiene costos que terminan en 5 (9.545 → 9.55, 10.425 → 10.43).
 */
export function redondear(valor: number, decimales = 2): number {
  const factor = 10 ** decimales;
  // Corta el ruido de punto flotante (p. ej. 1042.4999999999999 → 1042.5)
  // antes de redondear con "half-up".
  const escalado = Number((valor * factor).toFixed(8));
  return Math.round(escalado) / factor;
}

/** Formatea un monto en Bolivianos: 12.5 → "12.50 Bs". */
export function formatearBs(valor: number): string {
  return `${redondear(valor, 2).toFixed(2)} Bs`;
}

/** Formatea un ratio como porcentaje: 0.5529 → "55.3%". */
export function formatearPorcentaje(ratio: number, decimales = 1): string {
  return `${redondear(ratio * 100, decimales).toFixed(decimales)}%`;
}
