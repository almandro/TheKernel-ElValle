import { NavLink, Outlet } from "react-router-dom";
import { useConexion } from "../hooks/useConexion";

export function Layout() {
  const conexion = useConexion();
  return (
    <div className="app">
      <header className="barra-superior">
        <NavLink to="/" className="marca">
          El Valle POS
        </NavLink>
        <nav>
          <NavLink to="/mesero">Mesero/Caja</NavLink>
          <NavLink to="/cocina">Cocina</NavLink>
          <NavLink to="/barra">Barra</NavLink>
          <NavLink to="/admin">Admin</NavLink>
        </nav>
        <span className={`conexion ${conexion}`}>{conexion === "online" ? "En línea" : "Sin conexión"}</span>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
