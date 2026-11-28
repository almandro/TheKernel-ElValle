import { NavLink, Outlet } from "react-router-dom";
import { useConexion } from "../hooks/useConexion";

export function Layout() {
  const conexion = useConexion();
  return (
    <div className="app">
      <header className="barra-superior">
        <NavLink to="/" className="marca">
          <span className="marca-sello" aria-hidden="true">✺</span>
          <span className="marca-texto">
            <strong>Silpanchería El Valle</strong>
            <small>POS · Cochabamba</small>
          </span>
        </NavLink>
        <nav aria-label="Perfiles de trabajo">
          <NavLink to="/mesero">Mesero / Caja</NavLink>
          <NavLink to="/cocina">Cocina</NavLink>
          <NavLink to="/barra">Barra</NavLink>
          <NavLink to="/admin">Administrador</NavLink>
        </nav>
        <span className={`conexion ${conexion}`} role="status">
          {conexion === "online" ? "API conectada" : "Sin conexión · modo local"}
        </span>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
