import { formatearBs } from "@el-valle/core";
import { useCatalogo } from "../../hooks/useCatalogo";

/** PLACEHOLDER: aquí irá la toma de pedidos (mesa / para llevar) y el total a cobrar. */
export function MeseroPage() {
  const estado = useCatalogo();
  if (!estado) return <p>Cargando menú…</p>;

  return (
    <section>
      <h1>Mesero / Caja</h1>
      <p className="nota">Pantalla pendiente. Menú cargado desde: {estado.origen}.</p>
      <ul className="lista">
        {estado.productos.map((p) => (
          <li key={p.id}>
            {p.nombre} — {formatearBs(p.precioVenta)} <small>({p.area})</small>
          </li>
        ))}
      </ul>
    </section>
  );
}
