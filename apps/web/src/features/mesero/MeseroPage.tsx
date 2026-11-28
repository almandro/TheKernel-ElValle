import { useState } from "react";
import { formatearBs, totalPedido } from "@el-valle/core";
import { api } from "../../api/client";
import { useCatalogo } from "../../hooks/useCatalogo";

const mesas = Array.from({ length: 10 }, (_, index) => index + 1);

export function MeseroPage() {
  const estado = useCatalogo();
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [modalidad, setModalidad] = useState<"MESA" | "PARA_LLEVAR">("MESA");
  const [mesa, setMesa] = useState(1);
  const [mensaje, setMensaje] = useState("");
  const [ocupado, setOcupado] = useState(false);

  if (!estado) return <p role="status">Cargando menú…</p>;

  const items = Object.entries(cantidades)
    .filter(([, cantidad]) => cantidad > 0)
    .map(([productoId, cantidad]) => ({ productoId, cantidad }));
  const total = totalPedido(items, estado.catalogo);
  const productos = estado.productos;
  const platos = productos.filter((producto) => producto.categoria === "PLATOS");
  const bebidas = productos.filter((producto) => producto.categoria === "BEBIDAS");

  function cambiarCantidad(productoId: string, delta: number) {
    setCantidades((actuales) => ({
      ...actuales,
      [productoId]: Math.max(0, (actuales[productoId] ?? 0) + delta),
    }));
  }

  async function enviar() {
    if (!items.length || (modalidad === "MESA" && !mesas.includes(mesa))) return;
    setOcupado(true);
    setMensaje("");
    try {
      const resultado = await api.pedido({ modalidad, ...(modalidad === "MESA" ? { mesa } : {}), items });
      setMensaje(`Pedido ${resultado.pedidoId.slice(0, 8)} registrado · ${formatearBs(resultado.total)}`);
      setCantidades({});
    } catch (error) {
      setMensaje((error as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section>
      <div className="eyebrow">Mesero / Caja · Punto de venta</div>
      <div className="order-heading">
        <div>
          <h1>Nuevo pedido</h1>
          <p className="intro">Selecciona la modalidad y agrega productos al pedido.</p>
        </div>
        <span className="tag good">Menú {estado.origen === "api" ? "actualizado" : "disponible localmente"}</span>
      </div>

      <div className="order-layout">
        <div>
          <div className="panel">
            <div className="order-mode" role="group" aria-label="Modalidad del pedido">
              <button
                type="button"
                className={modalidad === "MESA" ? "selected" : ""}
                aria-pressed={modalidad === "MESA"}
                onClick={() => setModalidad("MESA")}
              >
                En mesa
              </button>
              <button
                type="button"
                className={`takeaway ${modalidad === "PARA_LLEVAR" ? "selected" : ""}`}
                aria-pressed={modalidad === "PARA_LLEVAR"}
                onClick={() => setModalidad("PARA_LLEVAR")}
              >
                Para llevar
              </button>
            </div>

            {modalidad === "MESA" ? (
              <div className="mesa-selector-wrap">
                <p className="eyebrow mesa-selector-label">Elige una mesa</p>
                <div className="mesa-selector" role="group" aria-label="Número de mesa">
                  {mesas.map((numero) => (
                    <button
                      type="button"
                      key={numero}
                      className={mesa === numero ? "selected" : ""}
                      aria-pressed={mesa === numero}
                      onClick={() => setMesa(numero)}
                    >
                      M{numero}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="notice takeaway-notice">Pedido para llevar · incluye envases desechables cuando corresponda.</p>
            )}
          </div>

          <div className="section-title">
            <div><div className="eyebrow">Carta del día</div><h2>El menú</h2></div>
            <span>Elige cantidad con − y +</span>
          </div>

          {platos.length > 0 && (
            <section aria-labelledby="platos-title">
              <h3 id="platos-title">Platos</h3>
              <div className="menu-grid">
                {platos.map((producto) => (
                  <article className="menu-card" key={producto.id}>
                    <span className="tag danger">Cocina</span>
                    <h3>{producto.nombre}</h3>
                    <strong>{formatearBs(producto.precioVenta)}</strong>
                    <div className="stepper">
                      <button type="button" aria-label={`Quitar ${producto.nombre}`} onClick={() => cambiarCantidad(producto.id, -1)}>−</button>
                      <span aria-live="polite">{cantidades[producto.id] ?? 0}</span>
                      <button type="button" aria-label={`Agregar ${producto.nombre}`} onClick={() => cambiarCantidad(producto.id, 1)}>+</button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {bebidas.length > 0 && (
            <section aria-labelledby="bebidas-title">
              <div className="section-title"><h3 id="bebidas-title">Bebidas</h3></div>
              <div className="menu-grid">
                {bebidas.map((producto) => (
                  <article className="menu-card" key={producto.id}>
                    <span className="tag warning">Barra</span>
                    <h3>{producto.nombre}</h3>
                    <strong>{formatearBs(producto.precioVenta)}</strong>
                    <div className="stepper">
                      <button type="button" aria-label={`Quitar ${producto.nombre}`} onClick={() => cambiarCantidad(producto.id, -1)}>−</button>
                      <span aria-live="polite">{cantidades[producto.id] ?? 0}</span>
                      <button type="button" aria-label={`Agregar ${producto.nombre}`} onClick={() => cambiarCantidad(producto.id, 1)}>+</button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="panel order-summary">
          <div className="eyebrow">Resumen</div>
          <h2>{modalidad === "MESA" ? `Pedido · Mesa ${mesa}` : "Pedido · Para llevar"}</h2>
          <div className="receipt" aria-live="polite">
            {items.length ? items.map((item) => {
              const producto = estado.catalogo.productos.get(item.productoId);
              if (!producto) return null;
              return (
                <div className="receipt-row" key={item.productoId}>
                  <span>{item.cantidad} × {producto.nombre}</span>
                  <strong>{formatearBs(item.cantidad * producto.precioVenta)}</strong>
                </div>
              );
            }) : <p>Agrega productos para comenzar.</p>}
          </div>
          <div className="total"><span>Total a cobrar</span><strong>{formatearBs(total)}</strong></div>
          <button className="primary" disabled={!items.length || ocupado} onClick={() => void enviar()}>
            {ocupado ? "Enviando…" : "Enviar pedido"}
          </button>
          <p className="help-text">
            El pedido se confirma cuando la API está disponible. Si no hay conexión, verifica antes de volver a enviarlo.
          </p>
          {mensaje && <p role="status" className="notice">{mensaje}</p>}
        </aside>
      </div>
    </section>
  );
}
