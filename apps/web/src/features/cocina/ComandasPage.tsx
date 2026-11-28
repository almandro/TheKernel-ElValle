import type { Area } from "@el-valle/core";

/** PLACEHOLDER: comandas del área con avance PENDIENTE → EN_PREPARACION → LISTO (vía /api/comandas + SSE). */
export function ComandasPage({ area }: { area: Area }) {
  return (
    <section>
      <h1>{area === "COCINA" ? "Cocina" : "Barra"}</h1>
      <p className="nota">Pantalla pendiente. Mostrará las comandas del área {area} en tiempo real.</p>
    </section>
  );
}
