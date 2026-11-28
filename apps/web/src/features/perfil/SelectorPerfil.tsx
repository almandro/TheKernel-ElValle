import { Link } from "react-router-dom";

const perfiles = [
  { ruta: "/mesero", titulo: "Mesero / Caja", detalle: "Registrar pedidos en mesa o para llevar.", icono: "✺" },
  { ruta: "/cocina", titulo: "Cocina", detalle: "Consultar platos y actualizar comandas.", icono: "♨" },
  { ruta: "/barra", titulo: "Barra", detalle: "Consultar bebidas y actualizar comandas.", icono: "◒" },
  { ruta: "/admin", titulo: "Administrador", detalle: "Revisar inventario, costos y compras.", icono: "✳" },
];

export function SelectorPerfil() {
  return (
    <section>
      <div className="hero">
        <div>
          <div className="eyebrow">Cochabamba · Bolivia</div>
          <h1>El sabor de casa,<br /><em>bien organizado.</em></h1>
          <p>Un mismo equipo para tomar pedidos, coordinar Cocina y Barra, y cuidar cada ingrediente del negocio.</p>
          <span className="hero-tag">TRADICIÓN QUE NOS UNE</span>
        </div>
        <div className="hero-art" aria-hidden="true">
          <span>✺</span><b>EL<br />VALLE</b><small>COCINA COCHABAMBINA</small>
        </div>
      </div>
      <div className="section-title">
        <div><div className="eyebrow">Empecemos</div><h2>¿Quién usa este dispositivo?</h2></div>
        <span>Elige tu espacio de trabajo</span>
      </div>
      <div className="grilla-perfiles">
        {perfiles.map((perfil) => (
          <Link key={perfil.ruta} to={perfil.ruta} className="tarjeta">
            <span className="card-icon" aria-hidden="true">{perfil.icono}</span>
            <strong>{perfil.titulo}</strong>
            <span>{perfil.detalle}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
