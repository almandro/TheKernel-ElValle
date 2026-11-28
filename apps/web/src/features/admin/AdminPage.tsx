import { useEffect, useMemo, useState } from "react";
import { costearMenu, formatearBs, formatearPorcentaje } from "@el-valle/core";
import { api, escucharEventos } from "../../api/client";
import { useCatalogo } from "../../hooks/useCatalogo";

type Seccion = "resumen" | "inventario" | "costos" | "compras" | "ventas";
type EstadoStock = "Correcto" | "Bajo" | "Crítico";

const secciones: { id: Seccion; titulo: string }[] = [
  { id: "resumen", titulo: "Panel principal" },
  { id: "inventario", titulo: "Inventario" },
  { id: "costos", titulo: "Costos y precios" },
  { id: "compras", titulo: "Compras inteligentes" },
  { id: "ventas", titulo: "Ventas" },
];

function estadoStock(stock: number, minimo: number): EstadoStock {
  if (stock <= 0) return "Crítico";
  if (stock < minimo) return "Bajo";
  return "Correcto";
}

function claseEstado(estado: EstadoStock) {
  if (estado === "Crítico") return "danger";
  if (estado === "Bajo") return "warning";
  return "good";
}

export function AdminPage() {
  const [version, setVersion] = useState(0);
  const catalogo = useCatalogo(version);
  const [seccion, setSeccion] = useState<Seccion>("resumen");
  const [impacto, setImpacto] = useState<Awaited<ReturnType<typeof api.precio>>["impacto"]>([]);
  const [inventario, setInventario] = useState<Awaited<ReturnType<typeof api.inventario>>>();
  const [ventas, setVentas] = useState<Awaited<ReturnType<typeof api.ventas>>>();
  const [proveedores, setProveedores] = useState<Awaited<ReturnType<typeof api.proveedores>>>([]);
  const [compras, setCompras] = useState<Awaited<ReturnType<typeof api.compras>>>();
  const [decisiones, setDecisiones] = useState<Record<string, "APROBADA" | "EDITADA" | "RECHAZADA">>({});
  const [id, setId] = useState("");
  const [precio, setPrecio] = useState("");
  const [cantidadMerma, setCantidadMerma] = useState("");
  const [motivo, setMotivo] = useState("");
  const [filtroInventario, setFiltroInventario] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("Todos");
  const [cantidadesEditadas, setCantidadesEditadas] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [cargandoCompras, setCargandoCompras] = useState(false);

  async function cargar() {
    try {
      const [estadoInventario, estadoVentas, listaProveedores] = await Promise.all([
        api.inventario(),
        api.ventas(),
        api.proveedores(),
      ]);
      setInventario(estadoInventario);
      setVentas(estadoVentas);
      setProveedores(listaProveedores);
      setError("");
    } catch {
      setError("No hay conexión con la API. El catálogo guardado sigue disponible para consultar costos.");
    }
  }

  useEffect(() => {
    void cargar();
    return escucharEventos(() => void cargar());
  }, []);

  const costos = useMemo(() => catalogo ? costearMenu(catalogo.catalogo) : [], [catalogo]);
  const nombresProductos = useMemo(
    () => new Map(catalogo?.productos.map((producto) => [producto.id, producto.nombre]) ?? []),
    [catalogo],
  );
  const insumos = useMemo(
    () => new Map(catalogo?.insumos.map((insumo) => [insumo.id, insumo]) ?? []),
    [catalogo],
  );
  const nombresProveedores = useMemo(
    () => new Map(proveedores.map((proveedor) => [proveedor.id, proveedor.nombre])),
    [proveedores],
  );
  const insumoSeleccionado = id ? insumos.get(id) : undefined;

  if (!catalogo) return <p role="status">Cargando panel…</p>;

  const alertas = inventario?.alertas ?? [];
  const totalVentas = ventas?.pedidos.reduce((suma, pedido) => suma + pedido.total, 0) ?? 0;
  const promedioMargen = costos.length
    ? costos.reduce((suma, producto) => suma + producto.margen, 0) / costos.length
    : 0;
  const inventarioVisible = catalogo.insumos.filter((insumo) => {
    const texto = `${insumo.nombre} ${insumo.id}`.toLocaleLowerCase("es");
    const estado = inventario ? estadoStock(inventario.stock[insumo.id] ?? 0, insumo.stockMinimo) : "Sin datos";
    return texto.includes(filtroInventario.toLocaleLowerCase("es")) &&
      (filtroEstado === "Todos" || estado === filtroEstado);
  });
  const unidadesVendidas = new Map<string, number>();
  for (const item of ventas?.items ?? []) {
    unidadesVendidas.set(item.productoId, (unidadesVendidas.get(item.productoId) ?? 0) + item.cantidad);
  }

  async function guardarPrecio() {
    if (!id || !precio || Number(precio) <= 0) return;
    setMensaje("");
    setError("");
    try {
      const resultado = await api.precio(id, Number(precio));
      setImpacto(resultado.impacto);
      setMensaje("Precio actualizado. Los costos y márgenes afectados se recalcularon.");
      setPrecio("");
      await cargar();
      setVersion((actual) => actual + 1);
    } catch (cause) {
      setError((cause as Error).message);
    }
  }

  async function registrarMerma() {
    if (!id || !cantidadMerma || !motivo.trim() || Number(cantidadMerma) <= 0) return;
    setMensaje("");
    setError("");
    try {
      await api.merma({ insumoId: id, cantidad: Number(cantidadMerma), motivo });
      setMensaje("Merma registrada y descontada del inventario.");
      setCantidadMerma("");
      setMotivo("");
      await cargar();
    } catch (cause) {
      setError((cause as Error).message);
    }
  }

  async function consultarCompras() {
    setCargandoCompras(true);
    setMensaje("");
    setError("");
    try {
      setCompras(await api.compras());
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setCargandoCompras(false);
    }
  }

  async function registrarDecision(
    recomendacion: NonNullable<Awaited<ReturnType<typeof api.compras>>["ia"]["recomendaciones"]>[number],
    decision: "APROBADA" | "EDITADA" | "RECHAZADA",
  ) {
    const cantidadAprobada = decision === "EDITADA"
      ? Number(cantidadesEditadas[recomendacion.insumoId] ?? recomendacion.cantidad)
      : recomendacion.cantidad;
    try {
      await api.decision({
        ...recomendacion,
        decision,
        ...(decision === "RECHAZADA" ? {} : { cantidadAprobada }),
      });
      setDecisiones((actuales) => ({ ...actuales, [recomendacion.insumoId]: decision }));
      setMensaje(`Decisión ${decision.toLocaleLowerCase("es")} registrada. No se realizó ninguna compra.`);
    } catch (cause) {
      setError((cause as Error).message);
    }
  }

  return (
    <section>
      <div className="eyebrow">Administrador · Control del negocio</div>
      <div className="order-heading">
        <div><h1>Administración</h1><p className="intro">Inventario, costos y decisiones del día en un solo lugar.</p></div>
        <span className="tag good">Datos {catalogo.origen === "api" ? "actualizados" : "locales"}</span>
      </div>
      {error && <p role="alert" className="notice">{error}</p>}
      {mensaje && <p role="status" className="notice">{mensaje}</p>}

      <nav className="admin-nav" aria-label="Secciones de administración">
        {secciones.map((item) => (
          <button
            type="button"
            className={seccion === item.id ? "selected" : ""}
            aria-current={seccion === item.id ? "page" : undefined}
            key={item.id}
            onClick={() => setSeccion(item.id)}
          >
            {item.titulo}
          </button>
        ))}
      </nav>

      {seccion === "resumen" && (
        <>
          <div className="stats">
            <article className="panel"><small>VENTAS REGISTRADAS</small><strong>{formatearBs(totalVentas)}</strong><span>Historial disponible</span></article>
            <article className="panel"><small>PEDIDOS REGISTRADOS</small><strong>{ventas?.pedidos.length ?? "—"}</strong><span>Incluye datos de referencia</span></article>
            <article className="panel"><small>MARGEN PROMEDIO</small><strong>{formatearPorcentaje(promedioMargen)}</strong><span>Según costos actuales del catálogo</span></article>
            <article className="panel"><small>ALERTAS DE STOCK</small><strong>{inventario ? alertas.length : "—"}</strong><span>Insumos por debajo del mínimo</span></article>
          </div>
          <div className="admin-grid">
            <article className="panel">
              <div className="section-title"><h2>Stock bajo</h2><button type="button" onClick={() => setSeccion("inventario")}>Ver inventario</button></div>
              {alertas.length ? alertas.map((alerta) => (
                <p className="alert" key={alerta.insumoId}>
                  <strong>{alerta.nombre}</strong><br />
                  Quedan {alerta.stock} {insumos.get(alerta.insumoId)?.unidad} · mínimo {alerta.stockMinimo}
                </p>
              )) : <p>{inventario ? "No hay alertas de stock." : "Inventario no disponible sin conexión."}</p>}
            </article>
            <article className="panel">
              <div className="section-title"><h2>Ganancia por producto</h2><button type="button" onClick={() => setSeccion("costos")}>Ver costos</button></div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Producto</th><th>Precio</th><th>Costo</th><th>Margen</th></tr></thead>
                  <tbody>{costos.map((item) => (
                    <tr key={item.productoId}>
                      <td>{nombresProductos.get(item.productoId)}</td>
                      <td>{formatearBs(item.precioVenta)}</td>
                      <td>{formatearBs(item.costo)}</td>
                      <td><span className={`tag ${item.margen < 0.4 ? "danger" : "good"}`}>{formatearPorcentaje(item.margen)}</span></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </article>
          </div>
          <article className="panel">
            <div className="section-title">
              <div><div className="eyebrow">Asistencia para decidir</div><h2>Compras inteligentes</h2></div>
              <button type="button" className="secondary" onClick={() => { setSeccion("compras"); void consultarCompras(); }}>Consultar recomendaciones</button>
            </div>
            <p>Compara la regla tradicional con la sugerencia de IA. La información disponible es sintética y el administrador decide.</p>
          </article>
        </>
      )}

      {seccion === "inventario" && (
        <article className="panel table-wrap">
          <div className="section-title">
            <div><div className="eyebrow">Existencias por insumo</div><h2>Inventario</h2></div>
            <span>{catalogo.insumos.length} insumos</span>
          </div>
          <div className="admin-grid">
            <label className="search-field">Buscar ingrediente
              <input value={filtroInventario} onChange={(event) => setFiltroInventario(event.target.value)} placeholder="Nombre o código" />
            </label>
            <label>Filtrar por estado
              <select value={filtroEstado} onChange={(event) => setFiltroEstado(event.target.value)}>
                <option>Todos</option><option>Correcto</option><option>Bajo</option><option>Crítico</option>
              </select>
            </label>
          </div>
          <table>
            <thead><tr><th>Ingrediente</th><th>Existencia</th><th>Unidad</th><th>Mínimo</th><th>Nivel</th><th>Estado</th></tr></thead>
            <tbody>{inventarioVisible.map((insumo) => {
              const stock = inventario?.stock[insumo.id] ?? 0;
              const estado = inventario ? estadoStock(stock, insumo.stockMinimo) : null;
              const progreso = inventario && insumo.stockMinimo > 0 ? Math.min(100, stock / insumo.stockMinimo * 100) : 0;
              return (
                <tr key={insumo.id}>
                  <td><strong>{insumo.nombre}</strong><br /><small>{insumo.id}</small></td>
                  <td>{inventario ? stock.toLocaleString("es-BO") : "—"}</td>
                  <td>{insumo.unidad}</td>
                  <td>{insumo.stockMinimo.toLocaleString("es-BO")}</td>
                  <td><div className="stock-level" aria-label={inventario ? `${Math.round(progreso)} % del mínimo` : "Existencia no disponible"}><span className={estado ? claseEstado(estado) : ""} style={{ width: `${progreso}%` }} /></div></td>
                  <td><span className={`tag ${estado ? claseEstado(estado) : ""}`}>{estado ?? "Sin datos"}</span></td>
                </tr>
              );
            })}</tbody>
          </table>
        </article>
      )}

      {seccion === "costos" && (
        <>
          <div className="panel">
            <div className="eyebrow">Cambios de proveedor</div>
            <h2>Actualizar precio de un insumo</h2>
            <p>Se guardará el precio y se recalcularán los costos y márgenes de los productos afectados.</p>
            <div className="admin-grid">
              <label>Ingrediente
                <select value={id} onChange={(event) => setId(event.target.value)}>
                  <option value="">Selecciona un insumo</option>
                  {catalogo.insumos.map((insumo) => (
                    <option key={insumo.id} value={insumo.id}>
                      {insumo.nombre} · {nombresProveedores.get(insumo.proveedorId) ?? "Proveedor"}
                    </option>
                  ))}
                </select>
              </label>
              <label>Nuevo costo por unidad base (Bs/{insumoSeleccionado?.unidad ?? "unidad"})
                <input type="number" min="0" step="any" value={precio} onChange={(event) => setPrecio(event.target.value)} />
              </label>
            </div>
            {insumoSeleccionado && (
              <p className="notice">
                Proveedor: <strong>{nombresProveedores.get(insumoSeleccionado.proveedorId) ?? "No disponible"}</strong>
                {" · "}Precio actual: {formatearBs(insumoSeleccionado.costoUnitario)} Bs/{insumoSeleccionado.unidad}
              </p>
            )}
            <button type="button" className="primary" disabled={!id || !precio || Number(precio) <= 0} onClick={() => void guardarPrecio()}>
              Guardar precio y recalcular
            </button>
            <hr />
            <h3>Registrar merma</h3>
            <div className="admin-grid">
              <label>Cantidad ({insumoSeleccionado?.unidad ?? "unidad"})
                <input type="number" min="0" step="any" value={cantidadMerma} onChange={(event) => setCantidadMerma(event.target.value)} />
              </label>
              <label>Motivo
                <input value={motivo} onChange={(event) => setMotivo(event.target.value)} placeholder="Describe el motivo de la merma" />
              </label>
            </div>
            <button type="button" disabled={!id || !cantidadMerma || !motivo.trim() || Number(cantidadMerma) <= 0} onClick={() => void registrarMerma()}>
              Registrar merma
            </button>
          </div>

          {impacto.length > 0 && (
            <div className="panel table-wrap">
              <h2>Impacto del cambio de precio</h2>
              <table>
                <thead><tr><th>Producto</th><th>Costo anterior</th><th>Costo nuevo</th><th>Margen anterior</th><th>Margen nuevo</th></tr></thead>
                <tbody>{impacto.map((item) => (
                  <tr key={item.productoId}>
                    <td>{nombresProductos.get(item.productoId)}</td><td>{formatearBs(item.costoAntes)}</td>
                    <td>{formatearBs(item.costoDespues)}</td><td>{formatearPorcentaje(item.margenAntes)}</td>
                    <td><span className={`tag ${item.margenDespues < item.margenAntes ? "danger" : "good"}`}>{formatearPorcentaje(item.margenDespues)}</span></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}

          <div className="panel table-wrap">
            <h2>Costos y márgenes actuales</h2>
            <table>
              <thead><tr><th>Producto</th><th>Precio de venta</th><th>Costo actual</th><th>Margen</th></tr></thead>
              <tbody>{costos.map((item) => (
                <tr key={item.productoId}>
                  <td>{nombresProductos.get(item.productoId)}</td><td>{formatearBs(item.precioVenta)}</td>
                  <td>{formatearBs(item.costo)}</td>
                  <td><span className={`tag ${item.margen < 0.4 ? "danger" : "good"}`}>{formatearPorcentaje(item.margen)}</span></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </>
      )}

      {seccion === "compras" && (
        <div className="panel">
          <div className="section-title">
            <div><div className="eyebrow">IA · Apoyo para decidir</div><h2>Compras inteligentes</h2></div>
            <button type="button" onClick={() => void consultarCompras()} disabled={cargandoCompras}>
              {cargandoCompras ? "Consultando…" : "Consultar recomendaciones"}
            </button>
          </div>
          <p>La regla tradicional repone hasta el mínimo. La IA toma en cuenta el historial limitado disponible. La IA sugiere, el administrador decide.</p>
          {compras && (
            <div className="admin-grid">
              <section>
                <h3>Regla tradicional</h3>
                {compras.tradicional.length ? compras.tradicional.map((recomendacion) => (
                  <article className="command-card" key={recomendacion.insumoId}>
                    <strong>{insumos.get(recomendacion.insumoId)?.nombre}</strong>
                    <p>{recomendacion.cantidad} {insumos.get(recomendacion.insumoId)?.unidad} · {recomendacion.fechaCompra}</p>
                    <small>{recomendacion.justificacion}</small>
                  </article>
                )) : <p>No hay insumos bajo el mínimo.</p>}
              </section>
              <section className="ai-panel panel">
                <h3>Recomendación de IA</h3>
                <p>{compras.ia.disponible ? compras.ia.resumen : compras.ia.motivo}</p>
                {compras.ia.recomendaciones?.map((recomendacion) => {
                  const decision = decisiones[recomendacion.insumoId];
                  const cantidadEditada = cantidadesEditadas[recomendacion.insumoId] ?? String(recomendacion.cantidad);
                  return (
                    <article className="command-card" key={recomendacion.insumoId}>
                      <div className="order-heading">
                        <strong>{insumos.get(recomendacion.insumoId)?.nombre}</strong>
                        <span className={`tag ${decision ? "good" : "warning"}`}>{decision ?? "Pendiente"}</span>
                      </div>
                      <p>{recomendacion.cantidad} {insumos.get(recomendacion.insumoId)?.unidad} · comprar {recomendacion.fechaCompra}</p>
                      <p>{recomendacion.justificacion}</p>
                      {!decision && (
                        <>
                          <label>Editar cantidad
                            <input type="number" min="0" step="any" value={cantidadEditada} onChange={(event) => setCantidadesEditadas((actuales) => ({ ...actuales, [recomendacion.insumoId]: event.target.value }))} />
                          </label>
                          <div className="admin-nav">
                            <button type="button" onClick={() => void registrarDecision(recomendacion, "APROBADA")}>Aprobar</button>
                            <button type="button" onClick={() => void registrarDecision(recomendacion, "EDITADA")} disabled={!cantidadEditada || Number(cantidadEditada) < 0}>Guardar cantidad</button>
                            <button type="button" onClick={() => void registrarDecision(recomendacion, "RECHAZADA")}>Rechazar</button>
                          </div>
                        </>
                      )}
                    </article>
                  );
                })}
              </section>
            </div>
          )}
        </div>
      )}

      {seccion === "ventas" && (
        <>
          <div className="stats">
            <article className="panel"><small>VENTAS REGISTRADAS</small><strong>{formatearBs(totalVentas)}</strong><span>Historial cargado en el sistema</span></article>
            <article className="panel"><small>PEDIDOS</small><strong>{ventas?.pedidos.length ?? "—"}</strong><span>Pedidos en el historial</span></article>
            <article className="panel"><small>PRODUCTOS DISTINTOS</small><strong>{unidadesVendidas.size}</strong><span>Con unidades vendidas</span></article>
          </div>
          <div className="admin-grid">
            <article className="panel table-wrap">
              <h2>Pedidos recientes</h2>
              <table>
                <thead><tr><th>Pedido</th><th>Fecha y hora</th><th>Modalidad</th><th>Total</th></tr></thead>
                <tbody>{[...(ventas?.pedidos ?? [])].sort((a, b) => b.fechaHora.localeCompare(a.fechaHora)).slice(0, 15).map((pedido) => (
                  <tr key={pedido.id}>
                    <td>#{pedido.id.slice(0, 8)}</td>
                    <td>{new Date(pedido.fechaHora).toLocaleString("es-BO", { dateStyle: "short", timeStyle: "short" })}</td>
                    <td>{pedido.modalidad === "MESA" ? `Mesa ${pedido.mesa ?? ""}` : "Para llevar"}</td>
                    <td>{formatearBs(pedido.total)}</td>
                  </tr>
                ))}</tbody>
              </table>
              {!ventas?.pedidos.length && <p>El historial de ventas no está disponible.</p>}
            </article>
            <article className="panel table-wrap">
              <h2>Unidades por producto</h2>
              <table>
                <thead><tr><th>Producto</th><th>Unidades</th></tr></thead>
                <tbody>{[...unidadesVendidas.entries()].sort((a, b) => b[1] - a[1]).map(([productoId, cantidad]) => (
                  <tr key={productoId}><td>{nombresProductos.get(productoId) ?? productoId}</td><td>{cantidad}</td></tr>
                ))}</tbody>
              </table>
              {!unidadesVendidas.size && <p>No hay unidades vendidas en los datos disponibles.</p>}
            </article>
          </div>
        </>
      )}
    </section>
  );
}
