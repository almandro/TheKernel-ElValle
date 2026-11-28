import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { formatearBs, totalPedido, type Area } from "@el-valle/core";
import { api, escucharEventos, type Comanda } from "../../api/client";
import { useCatalogo } from "../../hooks/useCatalogo";

const mesas = Array.from({ length: 10 }, (_, index) => index + 1);
type CategoriaMenu = "TODOS" | "PLATOS" | "BEBIDAS";

function estadoLabel(estado?: Comanda["estado"]) {
  if (!estado) return "Sin comanda";
  if (estado === "EN_PREPARACION") return "En preparación";
  return estado === "LISTO" ? "Listo" : "Pendiente";
}

function PedidosActivos() {
  const catalogo = useCatalogo();
  const [comandas, setComandas] = useState<Comanda[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function cargar() {
      try {
        setComandas(await api.comandas());
        setError("");
      } catch (cause) {
        setError((cause as Error).message);
      }
    }
    void cargar();
    return escucharEventos(() => void cargar());
  }, []);

  const pedidos = useMemo(() => {
    const agrupados = new Map<string, {
      id: string;
      fechaHora: string;
      modalidad: Comanda["modalidad"];
      mesa: number | null;
      total: number;
      estados: Partial<Record<Area, Comanda["estado"]>>;
      items: Map<string, number>;
    }>();
    for (const comanda of comandas) {
      const pedido = agrupados.get(comanda.pedidoId) ?? {
        id: comanda.pedidoId,
        fechaHora: comanda.fechaHora,
        modalidad: comanda.modalidad,
        mesa: comanda.mesa,
        total: comanda.total,
        estados: {},
        items: new Map<string, number>(),
      };
      pedido.estados[comanda.area] = comanda.estado;
      for (const item of comanda.items) {
        pedido.items.set(item.productoId, (pedido.items.get(item.productoId) ?? 0) + item.cantidad);
      }
      agrupados.set(comanda.pedidoId, pedido);
    }
    return [...agrupados.values()].sort((a, b) => b.fechaHora.localeCompare(a.fechaHora));
  }, [comandas]);

  return (
    <section>
      <div className="eyebrow">Mesero / Caja · Seguimiento</div>
      <div className="order-heading">
        <div><h1>Pedidos activos</h1><p className="intro">Estado de Cocina y Barra en tiempo real.</p></div>
        <Link className="button-link" to="/mesero">Nuevo pedido</Link>
      </div>
      {error && <p role="alert" className="notice">{error}</p>}
      {!pedidos.length && !error && <p className="panel">No hay pedidos activos.</p>}
      <div className="active-orders-grid">
        {pedidos.map((pedido) => (
          <article className="panel active-order-card" key={pedido.id}>
            <div className="order-heading">
              <h2>#{pedido.id.slice(0, 8)} · {pedido.modalidad === "MESA" ? `Mesa ${pedido.mesa}` : "Para llevar"}</h2>
              <strong>{formatearBs(pedido.total)}</strong>
            </div>
            <p className="command-time">
              {new Date(pedido.fechaHora).toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" })}
              {" · "}{pedido.modalidad === "PARA_LLEVAR" ? "Incluye envases cuando corresponda" : "Pedido en mesa"}
            </p>
            <div className="order-statuses">
              {(["COCINA", "BARRA"] as const).map((area) => (
                <span className={`tag ${pedido.estados[area] === "LISTO" ? "good" : pedido.estados[area] ? "warning" : ""}`} key={area}>
                  {area === "COCINA" ? "Cocina" : "Barra"} · {estadoLabel(pedido.estados[area])}
                </span>
              ))}
            </div>
            <ul className="active-order-items">
              {[...pedido.items.entries()].map(([productoId, cantidad]) => (
                <li key={productoId}>
                  {cantidad} × {catalogo?.productos.find((producto) => producto.id === productoId)?.nombre ?? productoId}
                </li>
              ))}
            </ul>
            <small className="sync-label">✓ Sincronizado con la API</small>
          </article>
        ))}
      </div>
    </section>
  );
}

export function MeseroPage() {
  const { vista } = useParams();
  const estado = useCatalogo();
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [modalidad, setModalidad] = useState<"MESA" | "PARA_LLEVAR">("MESA");
  const [mesa, setMesa] = useState(1);
  const [mensaje, setMensaje] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [categoria, setCategoria] = useState<CategoriaMenu>("TODOS");
  const [busqueda, setBusqueda] = useState("");

  if (vista === "activos") return <PedidosActivos />;
  if (!estado) return <p role="status">Cargando menú…</p>;

  const items = Object.entries(cantidades)
    .filter(([, cantidad]) => cantidad > 0)
    .map(([productoId, cantidad]) => ({ productoId, cantidad }));
  const total = totalPedido(items, estado.catalogo);
  const productos = estado.productos.filter((producto) =>
    (categoria === "TODOS" || producto.categoria === categoria) &&
    producto.nombre.toLocaleLowerCase("es").includes(busqueda.toLocaleLowerCase("es")),
  );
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
      <nav className="mesero-tabs" aria-label="Vistas de Mesero / Caja">
        <Link className="selected" to="/mesero">Nuevo pedido</Link>
        <Link to="/mesero/activos">Pedidos activos</Link>
      </nav>

      <div className="order-layout">
        <div>
          <div className="panel">
            <div className="order-mode" role="group" aria-label="Modalidad del pedido">
              <button type="button" className={modalidad === "MESA" ? "selected" : ""} aria-pressed={modalidad === "MESA"} onClick={() => setModalidad("MESA")}>En mesa</button>
              <button type="button" className={`takeaway ${modalidad === "PARA_LLEVAR" ? "selected" : ""}`} aria-pressed={modalidad === "PARA_LLEVAR"} onClick={() => setModalidad("PARA_LLEVAR")}>Para llevar</button>
            </div>
            {modalidad === "MESA" ? (
              <div>
                <p className="eyebrow mesa-selector-label">Mesas disponibles (1–10)</p>
                <div className="mesa-selector" role="group" aria-label="Número de mesa">
                  {mesas.map((numero) => (
                    <button type="button" key={numero} className={mesa === numero ? "selected" : ""} aria-pressed={mesa === numero} onClick={() => setMesa(numero)}>M{numero}</button>
                  ))}
                </div>
              </div>
            ) : <p className="notice takeaway-notice">Para llevar · envases se descuentan según la receta configurada.</p>}
          </div>

          <div className="menu-tools">
            <label className="search-field">
              <span className="sr-only">Buscar producto</span>
              <input value={busqueda} onChange={(event) => setBusqueda(event.target.value)} placeholder="Buscar plato o bebida…" />
            </label>
            <div className="category-filter" aria-label="Filtrar menú">
              {([
                ["TODOS", `Menú oficial (${estado.productos.length})`],
                ["PLATOS", `Platos (${estado.productos.filter((p) => p.categoria === "PLATOS").length})`],
                ["BEBIDAS", `Bebidas (${estado.productos.filter((p) => p.categoria === "BEBIDAS").length})`],
              ] as const).map(([id, label]) => (
                <button type="button" key={id} className={categoria === id ? "selected" : ""} aria-pressed={categoria === id} onClick={() => setCategoria(id)}>{label}</button>
              ))}
            </div>
          </div>

          {platos.length > 0 && (
            <section aria-labelledby="platos-title">
              <div className="section-title"><h2 id="platos-title">Platos fuertes</h2><span>{platos.length} productos · Cocina</span></div>
              <div className="menu-grid">
                {platos.map((producto, index) => (
                  <article className="menu-card product-card" key={producto.id}>
                    <div className={`product-photo product-photo-${index % 3}`} aria-hidden="true">🍽</div>
                    <span className="tag danger">Cocina</span>
                    <h3>{producto.nombre}</h3>
                    <strong>{formatearBs(producto.precioVenta)}</strong>
                    <div className="stepper">
                      <button type="button" aria-label={`Quitar ${producto.nombre}`} onClick={() => cambiarCantidad(producto.id, -1)}>−</button>
                      <span aria-live="polite">{cantidades[producto.id] ?? 0}</span>
                      <button type="button" aria-label={`Agregar ${producto.nombre}`} onClick={() => cambiarCantidad(producto.id, 1)}>+ Agregar</button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
          {bebidas.length > 0 && (
            <section aria-labelledby="bebidas-title">
              <div className="section-title"><h2 id="bebidas-title">Bebidas refrescantes</h2><span>{bebidas.length} productos · Barra</span></div>
              <div className="menu-grid">
                {bebidas.map((producto, index) => (
                  <article className="menu-card product-card" key={producto.id}>
                    <div className={`product-photo product-photo-drink-${index % 2}`} aria-hidden="true">🥤</div>
                    <span className="tag ai">Barra</span>
                    <h3>{producto.nombre}</h3>
                    <strong>{formatearBs(producto.precioVenta)}</strong>
                    <div className="stepper">
                      <button type="button" aria-label={`Quitar ${producto.nombre}`} onClick={() => cambiarCantidad(producto.id, -1)}>−</button>
                      <span aria-live="polite">{cantidades[producto.id] ?? 0}</span>
                      <button type="button" aria-label={`Agregar ${producto.nombre}`} onClick={() => cambiarCantidad(producto.id, 1)}>+ Agregar</button>
                    </div>
                  </article>
                ))}
              </div>
          </section>
          )}
        </div>

        <aside className="panel order-summary">
          <div className="eyebrow">Comanda en curso</div>
          <h2>{modalidad === "MESA" ? `Pedido · Mesa ${mesa}` : "Pedido · Para llevar"}</h2>
          <div className="receipt" aria-live="polite">
            {items.length ? items.map((item) => {
              const producto = estado.catalogo.productos.get(item.productoId);
              if (!producto) return null;
              return (
                <div className="receipt-row receipt-product" key={item.productoId}>
                  <div><strong>{producto.nombre}</strong><small>{formatearBs(producto.precioVenta)} c/u</small></div>
                  <strong>{formatearBs(item.cantidad * producto.precioVenta)}</strong>
                  <div className="stepper receipt-stepper">
                    <button type="button" aria-label={`Quitar una unidad de ${producto.nombre}`} onClick={() => cambiarCantidad(producto.id, -1)}>−</button>
                    <span>{item.cantidad}</span>
                    <button type="button" aria-label={`Agregar una unidad de ${producto.nombre}`} onClick={() => cambiarCantidad(producto.id, 1)}>+</button>
                  </div>
                  <button type="button" className="remove-item" aria-label={`Eliminar ${producto.nombre}`} onClick={() => setCantidades((actuales) => ({ ...actuales, [producto.id]: 0 }))}>Eliminar</button>
                </div>
              );
            }) : <p>Agrega productos para comenzar.</p>}
          </div>
          <div className="total"><span>Total a cobrar</span><strong>{formatearBs(total)}</strong></div>
          <button className="primary" disabled={!items.length || ocupado} onClick={() => void enviar()}>{ocupado ? "Enviando…" : "Enviar pedido"}</button>
          <button className="secondary quick-pay" type="button" disabled title="Este MVP todavía no integra cobros digitales">Cobro QR · no configurado</button>
          <p className="help-text">Los pedidos requieren conexión con la API; si se pierde, verifica las comandas antes de reenviar.</p>
          {mensaje && <p role="status" className="notice">{mensaje}</p>}
        </aside>
      </div>
    </section>
  );
}
