import { Link } from "react-router-dom";

const PERFILES = [
  { ruta: "/mesero", titulo: "Mesero / Caja", detalle: "Registrar pedidos en mesa o para llevar" },
  { ruta: "/cocina", titulo: "Cocina", detalle: "Comandas de platos" },
  { ruta: "/barra", titulo: "Barra", detalle: "Comandas de bebidas" },
  { ruta: "/admin", titulo: "Administrador", detalle: "Ventas, stock, márgenes y compras" },
];

export function SelectorPerfil() {
  return (
    <section>
      <h1>¿Quién usa este dispositivo?</h1>
      <div className="grilla-perfiles">
        {PERFILES.map((p) => (
          <Link key={p.ruta} to={p.ruta} className="tarjeta">
            <strong>{p.titulo}</strong>
            <span>{p.detalle}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
