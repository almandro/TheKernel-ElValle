import { costearMenu, formatearBs, formatearPorcentaje } from "@el-valle/core";
import { useCatalogo } from "../../hooks/useCatalogo";

/**
 * PLACEHOLDER: ventas, alertas de stock, márgenes y "Compras inteligentes".
 * La tabla de márgenes ya se calcula en el dispositivo con @el-valle/core (funciona offline).
 */
export function AdminPage() {
  const estado = useCatalogo();
  if (!estado) return <p>Cargando…</p>;
  const nombres = new Map(estado.productos.map((p) => [p.id, p.nombre]));

  return (
    <section>
      <h1>Administrador</h1>
      <p className="nota">Pantalla pendiente. Vista previa de costos calculados localmente:</p>
      <table>
        <thead>
          <tr>
            <th>Producto</th>
            <th>Precio</th>
            <th>Costo</th>
            <th>Margen</th>
          </tr>
        </thead>
        <tbody>
          {costearMenu(estado.catalogo).map((c) => (
            <tr key={c.productoId}>
              <td>{nombres.get(c.productoId)}</td>
              <td>{formatearBs(c.precioVenta)}</td>
              <td>{formatearBs(c.costo)}</td>
              <td>{formatearPorcentaje(c.margen)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
