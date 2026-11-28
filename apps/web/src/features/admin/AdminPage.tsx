import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { costearMenu, formatearBs, formatearPorcentaje, type Area, type Merma } from "@el-valle/core";
import { api, escucharEventos } from "../../api/client";
import { useCatalogo } from "../../hooks/useCatalogo";

type Seccion = "resumen" | "inventario" | "costos" | "proveedores" | "control" | "compras" | "ventas";
type EstadoStock = "Correcto" | "Bajo" | "Crítico";

const secciones: { id: Seccion; titulo: string }[] = [
  { id: "resumen", titulo: "Panel principal" },
  { id: "inventario", titulo: "Inventario" },
  { id: "costos", titulo: "Costos y ganancias" },
  { id: "proveedores", titulo: "Proveedores y precios" },
  { id: "control", titulo: "Centro de mando IA" },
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
  const navigate = useNavigate();
  const { seccion: seccionParam } = useParams();
  const seccion = secciones.find((item) => item.id === seccionParam)?.id ?? "resumen";
  const [impacto, setImpacto] = useState<Awaited<ReturnType<typeof api.precio>>["impacto"]>([]);
  const [inventario, setInventario] = useState<Awaited<ReturnType<typeof api.inventario>>>();
  const [ventas, setVentas] = useState<Awaited<ReturnType<typeof api.ventas>>>();
  const [proveedores, setProveedores] = useState<Awaited<ReturnType<typeof api.proveedores>>>([]);
  const [historialPrecios, setHistorialPrecios] = useState<Awaited<ReturnType<typeof api.preciosHistoricos>>>([]);
  const [mermas, setMermas] = useState<Merma[]>([]);
  const [compras, setCompras] = useState<Awaited<ReturnType<typeof api.compras>>>();
  const [decisiones, setDecisiones] = useState<Record<string, "APROBADA" | "EDITADA" | "RECHAZADA">>({});
  const [id, setId] = useState("");
  const [precio, setPrecio] = useState("");
  const [fechaPrecio, setFechaPrecio] = useState(new Date().toISOString().slice(0, 10));
  const [observacionPrecio, setObservacionPrecio] = useState("");
  const [cantidadMerma, setCantidadMerma] = useState("");
  const [motivo, setMotivo] = useState("");
  const [filtroInventario, setFiltroInventario] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("Todos");
  const [filtroCategoriaInsumo, setFiltroCategoriaInsumo] = useState("Todas");
  const [filtroVentaModalidad, setFiltroVentaModalidad] = useState("Todas");
  const [filtroVentaProducto, setFiltroVentaProducto] = useState("Todos");
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");
  const [productoReceta, setProductoReceta] = useState("");
  const [insumoHistorico, setInsumoHistorico] = useState("");
  const [copilotoAbierto, setCopilotoAbierto] = useState(false);
  const [cantidadesEditadas, setCantidadesEditadas] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [cargandoCompras, setCargandoCompras] = useState(false);

  async function cargar() {
    try {
      const [estadoInventario, estadoVentas, listaProveedores, preciosHistoricos, registrosMermas] = await Promise.all([
        api.inventario(),
        api.ventas(),
        api.proveedores(),
        api.preciosHistoricos(),
        api.mermas(),
      ]);
      setInventario(estadoInventario);
      setVentas(estadoVentas);
      setProveedores(listaProveedores);
      setHistorialPrecios(preciosHistoricos);
      setMermas(registrosMermas);
      setError("");
    } catch {
      setError("No hay conexión con la API. El catálogo guardado sigue disponible para consultar costos.");
    }
  }

  useEffect(() => {
    void cargar();
    return escucharEventos(() => void cargar());
  }, []);

  useEffect(() => {
    setCopilotoAbierto(seccion === "control");
    if (seccion === "control" && !compras) void consultarCompras();
  }, [seccion, compras]);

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
  const insumoDelHistorial = insumoHistorico ? insumos.get(insumoHistorico) : undefined;
  const productoConReceta = productoReceta ? catalogo?.productos.find((producto) => producto.id === productoReceta) : undefined;

  function cambiarSeccion(nuevaSeccion: Seccion) {
    navigate(nuevaSeccion === "resumen" ? "/admin" : `/admin/${nuevaSeccion}`);
  }

  if (!catalogo) return <p role="status">Cargando panel…</p>;

  const alertas = inventario?.alertas ?? [];
  const totalVentas = ventas?.pedidos.reduce((suma, pedido) => suma + pedido.total, 0) ?? 0;
  const valorInventario = catalogo.insumos.reduce((suma, insumo) =>
    suma + (inventario?.stock[insumo.id] ?? 0) * insumo.costoUnitario, 0);
  const promedioMargen = costos.length
    ? costos.reduce((suma, producto) => suma + producto.margen, 0) / costos.length
    : 0;
  const inventarioVisible = catalogo.insumos.filter((insumo) => {
    const texto = `${insumo.nombre} ${insumo.id}`.toLocaleLowerCase("es");
    const estado = inventario ? estadoStock(inventario.stock[insumo.id] ?? 0, insumo.stockMinimo) : "Sin datos";
    const areasProducto = catalogo.recetas
      .filter((linea) => linea.insumoId === insumo.id)
      .map((linea) => catalogo.productos.find((producto) => producto.id === linea.productoId)?.area);
    const categoriaInsumo = insumo.esEnvase ? "Envases" : areasProducto.length && areasProducto.every((area) => area === "BARRA") ? "Bebidas" : "Cocina";
    return texto.includes(filtroInventario.toLocaleLowerCase("es")) &&
      (filtroEstado === "Todos" || estado === filtroEstado) &&
      (filtroCategoriaInsumo === "Todas" || categoriaInsumo === filtroCategoriaInsumo);
  });
  const unidadesVendidas = new Map<string, number>();
  const itemsPorPedido = new Map<string, NonNullable<typeof ventas>["items"]>();
  for (const item of ventas?.items ?? []) {
    const items = itemsPorPedido.get(item.pedidoId) ?? [];
    items.push(item);
    itemsPorPedido.set(item.pedidoId, items);
  }
  for (const item of ventas?.items ?? []) {
    unidadesVendidas.set(item.productoId, (unidadesVendidas.get(item.productoId) ?? 0) + item.cantidad);
  }
  const fechaPedidos = new Map((ventas?.pedidos ?? []).map((pedido) => [pedido.id, pedido.fechaHora]));
  const ultimoMovimiento = new Map<string, { fecha: string; descripcion: string }>();
  for (const item of ventas?.items ?? []) {
    const fecha = fechaPedidos.get(item.pedidoId);
    if (!fecha) continue;
    for (const receta of catalogo.recetas.filter((linea) => linea.productoId === item.productoId)) {
      const actual = ultimoMovimiento.get(receta.insumoId);
      if (!actual || fecha > actual.fecha) {
        const insumo = insumos.get(receta.insumoId);
        const cantidadConsumida = receta.cantidad * item.cantidad;
        ultimoMovimiento.set(receta.insumoId, {
          fecha,
          descripcion: `−${cantidadConsumida.toLocaleString("es-BO")} ${insumo?.unidad ?? ""} · Pedido #${item.pedidoId.slice(-3)}`,
        });
      }
    }
  }
  for (const merma of mermas) {
    const actual = ultimoMovimiento.get(merma.insumoId);
    if (!actual || merma.fecha > actual.fecha) {
      const insumo = insumos.get(merma.insumoId);
      ultimoMovimiento.set(merma.insumoId, {
        fecha: merma.fecha,
        descripcion: `−${merma.cantidad.toLocaleString("es-BO")} ${insumo?.unidad ?? ""} · Merma`,
      });
    }
  }
  const ventasFiltradas = (ventas?.pedidos ?? []).filter((pedido) => {
    const fecha = pedido.fechaHora.slice(0, 10);
    const itemsPedido = itemsPorPedido.get(pedido.id) ?? [];
    return (filtroVentaModalidad === "Todas" || pedido.modalidad === filtroVentaModalidad) &&
      (!fechaDesde || fecha >= fechaDesde) &&
      (!fechaHasta || fecha <= fechaHasta) &&
      (filtroVentaProducto === "Todos" || itemsPedido.some((item) => item.productoId === filtroVentaProducto));
  }).sort((a, b) => b.fechaHora.localeCompare(a.fechaHora));
  const unidadesFiltradas = new Map<string, number>();
  for (const pedido of ventasFiltradas) {
    for (const item of itemsPorPedido.get(pedido.id) ?? []) {
      unidadesFiltradas.set(item.productoId, (unidadesFiltradas.get(item.productoId) ?? 0) + item.cantidad);
    }
  }
  const totalVentasFiltradas = ventasFiltradas.reduce((suma, pedido) => suma + pedido.total, 0);
  const ultimaFechaVenta = [...(ventas?.pedidos ?? [])]
    .map((pedido) => pedido.fechaHora.slice(0, 10))
    .sort()
    .at(-1);
  const ventasUltimosSieteDias = ultimaFechaVenta
    ? Array.from({ length: 7 }, (_, index) => {
      const fecha = new Date(`${ultimaFechaVenta}T12:00:00`);
      fecha.setDate(fecha.getDate() - (6 - index));
      const clave = fecha.toISOString().slice(0, 10);
      const pedidosDia = (ventas?.pedidos ?? []).filter((pedido) => pedido.fechaHora.slice(0, 10) === clave);
      return { fecha: clave, total: pedidosDia.reduce((suma, pedido) => suma + pedido.total, 0) };
    })
    : [];
  const ventaMaxima = Math.max(1, ...ventasUltimosSieteDias.map((dia) => dia.total));

  async function guardarPrecio() {
    if (!id || !precio || Number(precio) <= 0) return;
    setMensaje("");
    setError("");
    try {
      const resultado = await api.precio(id, Number(precio), {
        fecha: fechaPrecio,
        observacion: observacionPrecio || undefined,
      });
      setImpacto(resultado.impacto);
      setInsumoHistorico(id);
      setMensaje("Precio actualizado. Los costos y márgenes afectados se recalcularon.");
      setPrecio("");
      setObservacionPrecio("");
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
            onClick={() => cambiarSeccion(item.id)}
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
          {alertas.length > 0 && (
            <article className="alert critical-banner">
              <div>
                <strong>Alertas de stock crítico — inventario en riesgo</strong>
                <p>{alertas.map((alerta) => `${alerta.nombre}: ${alerta.stock} ${insumos.get(alerta.insumoId)?.unidad ?? ""}`).join(" · ")}</p>
              </div>
              <button type="button" onClick={() => cambiarSeccion("inventario")}>Revisar inventario</button>
            </article>
          )}
          <div className="admin-grid">
            <article className="panel">
              <div className="section-title"><h2>Stock bajo</h2><button type="button" onClick={() => cambiarSeccion("inventario")}>Ver inventario</button></div>
              {alertas.length ? alertas.map((alerta) => (
                <p className="alert" key={alerta.insumoId}>
                  <strong>{alerta.nombre}</strong><br />
                  Quedan {alerta.stock} {insumos.get(alerta.insumoId)?.unidad} · mínimo {alerta.stockMinimo}
                </p>
              )) : <p>{inventario ? "No hay alertas de stock." : "Inventario no disponible sin conexión."}</p>}
            </article>
            <article className="panel">
              <div className="section-title"><h2>Ganancia por producto</h2><button type="button" onClick={() => cambiarSeccion("costos")}>Ver costos</button></div>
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
          <div className="admin-grid dashboard-analytics">
            <article className="panel">
              <div className="section-title"><div><h2>Unidades vendidas por producto</h2><span>Según el historial disponible</span></div></div>
              {[...unidadesVendidas.entries()].sort((a, b) => b[1] - a[1]).map(([productoId, cantidad]) => {
                const maximo = Math.max(1, ...unidadesVendidas.values());
                return (
                  <div className="sales-bar-row" key={productoId}>
                    <div className="sales-bar-label"><span>{nombresProductos.get(productoId) ?? productoId}</span><strong>{cantidad} un.</strong></div>
                    <div className="sales-bar-track"><span style={{ width: `${cantidad / maximo * 100}%` }} /></div>
                  </div>
                );
              })}
              {!unidadesVendidas.size && <p>No hay unidades vendidas en el historial disponible.</p>}
            </article>
            <article className="panel dashboard-shortcuts">
              <div className="eyebrow">Copiloto IA El Valle</div>
              <h2>Recomendaciones revisables</h2>
              <p>Compara la regla tradicional con el análisis disponible y decide si aprobar, editar o rechazar.</p>
              <button type="button" className="ai-button" onClick={() => { cambiarSeccion("control"); setCopilotoAbierto(true); void consultarCompras(); }}>Abrir centro de mando IA</button>
              <button type="button" onClick={() => cambiarSeccion("proveedores")}>Proveedores y precios</button>
            </article>
          </div>
          <article className="panel">
            <div className="section-title">
              <div><div className="eyebrow">Asistencia para decidir</div><h2>Compras inteligentes</h2></div>
              <button type="button" className="secondary" onClick={() => { cambiarSeccion("compras"); void consultarCompras(); }}>Consultar recomendaciones</button>
            </div>
            <p>Compara la regla tradicional con la sugerencia de IA. La información disponible es sintética y el administrador decide.</p>
          </article>
        </>
      )}

      {seccion === "inventario" && (
        <>
          <div className="order-heading inventory-heading">
            <div><div className="eyebrow">Módulo administrativo · Existencias</div><h2>Gestión de inventario y control de stock</h2><p className="intro">Monitorea insumos, mermas y movimientos de pedidos.</p></div>
            <button type="button" className="primary inventory-adjust" onClick={() => cambiarSeccion("control")}>Registrar ajuste o merma</button>
          </div>
          {alertas.length > 0 && (
            <article className="alert critical-banner">
              <div><strong>Alerta crítica operativa</strong><p>{alertas.map((alerta) => `${alerta.nombre} (${alerta.stock} ${insumos.get(alerta.insumoId)?.unidad ?? ""})`).join(" · ")} por debajo del mínimo.</p></div>
              <button type="button" className="ai-button" onClick={() => { cambiarSeccion("compras"); void consultarCompras(); }}>Ir a compras inteligentes</button>
            </article>
          )}
          <div className="stats">
            <article className="panel"><small>INSUMOS CRÍTICOS</small><strong>{inventario ? alertas.length : "—"}</strong><span>Por debajo del stock mínimo</span></article>
            <article className="panel"><small>VALORIZACIÓN ACTUAL</small><strong>{inventario ? formatearBs(valorInventario) : "—"}</strong><span>Según último costo conocido</span></article>
            <article className="panel"><small>INSUMOS MONITOREADOS</small><strong>{catalogo.insumos.length}</strong><span>En las unidades del catálogo</span></article>
          </div>
          <article className="panel table-wrap">
            <div className="section-title">
              <div><div className="eyebrow">Existencias por insumo</div><h2>Inventario</h2></div>
              <span>{inventarioVisible.length} de {catalogo.insumos.length} insumos</span>
            </div>
            <div className="inventory-filters">
              <label className="search-field">Buscar ingrediente
                <input value={filtroInventario} onChange={(event) => setFiltroInventario(event.target.value)} placeholder="Nombre o código" />
              </label>
              <label>Filtrar por estado
                <select value={filtroEstado} onChange={(event) => setFiltroEstado(event.target.value)}>
                  <option>Todos</option><option>Correcto</option><option>Bajo</option><option>Crítico</option>
                </select>
              </label>
              <label>Categoría
                <select value={filtroCategoriaInsumo} onChange={(event) => setFiltroCategoriaInsumo(event.target.value)}>
                  <option>Todas</option><option>Cocina</option><option>Bebidas</option><option>Envases</option>
                </select>
              </label>
            </div>
            <table>
              <thead><tr><th>Ingrediente / Insumo</th><th>Existencia</th><th>Unidad</th><th>Stock mínimo</th><th>Nivel de stock</th><th>Estado</th><th>Último movimiento</th></tr></thead>
              <tbody>{inventarioVisible.map((insumo) => {
                const stock = inventario?.stock[insumo.id] ?? 0;
                const estado = inventario ? estadoStock(stock, insumo.stockMinimo) : null;
                const progreso = inventario && insumo.stockMinimo > 0 ? Math.min(100, stock / insumo.stockMinimo * 100) : 0;
                const movimiento = ultimoMovimiento.get(insumo.id);
                return (
                  <tr key={insumo.id}>
                    <td><strong>{insumo.nombre}</strong><br /><small>{insumo.id}</small></td>
                    <td className={estado === "Crítico" ? "metric-danger" : ""}>{inventario ? stock.toLocaleString("es-BO") : "—"}</td>
                    <td>{insumo.unidad}</td>
                    <td>{insumo.stockMinimo.toLocaleString("es-BO")}</td>
                    <td><div className="stock-level" aria-label={inventario ? `${Math.round(progreso)} % del mínimo` : "Existencia no disponible"}><span className={estado ? claseEstado(estado) : ""} style={{ width: `${progreso}%` }} /></div></td>
                    <td><span className={`tag ${estado ? claseEstado(estado) : ""}`}>{estado ?? "Sin datos"}</span></td>
                    <td>{movimiento ? <span title={new Date(movimiento.fecha).toLocaleString("es-BO")}>{movimiento.descripcion}</span> : "Sin movimientos registrados"}</td>
                  </tr>
                );
              })}</tbody>
            </table>
          </article>
        </>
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
              <label>Fecha del cambio
                <input type="date" value={fechaPrecio} onChange={(event) => setFechaPrecio(event.target.value)} />
              </label>
              <label>Observación
                <input value={observacionPrecio} onChange={(event) => setObservacionPrecio(event.target.value)} placeholder="Cotización o nota del proveedor" />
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
                  <td><button type="button" className="table-link" onClick={() => setProductoReceta(item.productoId)}>{nombresProductos.get(item.productoId)}</button></td><td>{formatearBs(item.precioVenta)}</td>
                  <td>{formatearBs(item.costo)}</td>
                  <td><span className={`tag ${item.margen < 0.4 ? "danger" : "good"}`}>{formatearPorcentaje(item.margen)}</span></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          {productoConReceta && (
            <article className="panel recipe-panel">
              <div className="section-title">
                <div><div className="eyebrow">Desglose de receta</div><h2>{productoConReceta.nombre}</h2></div>
                <button type="button" onClick={() => setProductoReceta("")}>Cerrar</button>
              </div>
              <table>
                <thead><tr><th>Ingrediente</th><th>Cantidad</th><th>Precio unitario</th><th>Costo parcial</th></tr></thead>
                <tbody>{catalogo.recetas.filter((linea) => linea.productoId === productoConReceta.id).map((linea) => {
                  const insumo = insumos.get(linea.insumoId);
                  if (!insumo) return null;
                  return (
                    <tr className={linea.insumoId === id ? "recipe-highlight" : ""} key={linea.insumoId}>
                      <td>{insumo.nombre}{linea.insumoId === id && <span className="tag warning">Precio actualizado</span>}</td>
                      <td>{linea.cantidad} {insumo.unidad}</td>
                      <td>{formatearBs(insumo.costoUnitario)} / {insumo.unidad}</td>
                      <td>{formatearBs(linea.cantidad * insumo.costoUnitario)}</td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </article>
          )}
        </>
      )}

      {seccion === "proveedores" && (
        <section>
          <div className="order-heading">
            <div><div className="eyebrow">Abastecimiento</div><h2>Proveedores y precios</h2><p className="intro">Consulta insumos, costos vigentes e historial de precios.</p></div>
            <button type="button" className="primary inventory-adjust" onClick={() => cambiarSeccion("costos")}>Actualizar precio</button>
          </div>
          <div className="supplier-grid">
            {proveedores.map((proveedor) => {
              const insumosProveedor = catalogo.insumos.filter((insumo) => insumo.proveedorId === proveedor.id);
              return (
                <article className="panel supplier-card" key={proveedor.id}>
                  <div className="eyebrow">{proveedor.id}</div>
                  <h3>{proveedor.nombre}</h3>
                  <p>{insumosProveedor.length} insumos registrados</p>
                  <ul>
                    {insumosProveedor.map((insumo) => (
                      <li key={insumo.id}>
                        <button type="button" className="supplier-item" onClick={() => setInsumoHistorico(insumo.id)}>
                          <span>{insumo.nombre}</span>
                          <strong>{formatearBs(insumo.costoUnitario)} Bs/{insumo.unidad}</strong>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {!insumosProveedor.length && <small>No hay ingredientes asociados.</small>}
                </article>
              );
            })}
          </div>

          <article className="panel price-history-panel">
            <div className="section-title">
              <div><div className="eyebrow">Evolución de costos</div><h2>{insumoDelHistorial?.nombre ?? "Selecciona un ingrediente"}</h2></div>
              <label>Ingrediente
                <select value={insumoHistorico} onChange={(event) => setInsumoHistorico(event.target.value)}>
                  <option value="">Selecciona un insumo</option>
                  {catalogo.insumos.map((insumo) => <option key={insumo.id} value={insumo.id}>{insumo.nombre}</option>)}
                </select>
              </label>
            </div>
            {insumoDelHistorial && (
              <>
                <p>Proveedor: <strong>{nombresProveedores.get(insumoDelHistorial.proveedorId) ?? "No disponible"}</strong> · Precio actual: {formatearBs(insumoDelHistorial.costoUnitario)} Bs/{insumoDelHistorial.unidad}</p>
                <div className="price-chart" role="img" aria-label={`Historial de precios de ${insumoDelHistorial.nombre}`}>
                  {historialPrecios.filter((item) => item.insumoId === insumoDelHistorial.id).sort((a, b) => a.fecha.localeCompare(b.fecha)).map((item) => {
                    const precios = historialPrecios.filter((registro) => registro.insumoId === insumoDelHistorial.id);
                    const maximo = Math.max(insumoDelHistorial.costoUnitario, ...precios.map((registro) => registro.precioUnitario), 0.0001);
                    return (
                      <div className="price-chart-column" key={item.id} title={item.observacion ?? item.fecha}>
                        <strong>{formatearBs(item.precioUnitario)}</strong>
                        <span style={{ height: `${Math.max(8, item.precioUnitario / maximo * 100)}%` }} />
                        <small>{item.fecha}</small>
                      </div>
                    );
                  })}
                  {!historialPrecios.some((item) => item.insumoId === insumoDelHistorial.id) && <p>No hay cambios de precio registrados para este insumo.</p>}
                </div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Fecha</th><th>Precio</th><th>Proveedor</th><th>Observación</th></tr></thead>
                    <tbody>{historialPrecios.filter((item) => item.insumoId === insumoDelHistorial.id).sort((a, b) => b.fecha.localeCompare(a.fecha)).map((item) => (
                      <tr key={item.id}>
                        <td>{item.fecha}</td><td>{formatearBs(item.precioUnitario)} Bs/{insumoDelHistorial.unidad}</td>
                        <td>{nombresProveedores.get(item.proveedorId) ?? item.proveedorId}</td><td>{item.observacion ?? "—"}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
                <button type="button" onClick={() => { setId(insumoDelHistorial.id); cambiarSeccion("costos"); }}>
                  Editar precio de este insumo
                </button>
              </>
            )}
          </article>
        </section>
      )}

      {seccion === "control" && (
        <section>
          <div className="control-title panel">
            <div className="card-icon" aria-hidden="true">✦</div>
            <div><div className="eyebrow">Sucursal El Valle · Control en vivo</div><h2>Centro de mando y control de costos</h2><p>Precios, inventario crítico y márgenes calculados desde los datos del sistema.</p></div>
            <button type="button" className="ai-button" onClick={() => setCopilotoAbierto((abierto) => !abierto)}>{copilotoAbierto ? "Ocultar Copiloto IA" : "Abrir Copiloto IA"}</button>
          </div>
          <div className={`control-layout ${copilotoAbierto ? "with-copilot" : ""}`}>
            <div className="control-main">
              <article className="panel">
                <div className="section-title"><h2>1. Control de insumos</h2><button type="button" onClick={() => cambiarSeccion("proveedores")}>Proveedores y precios</button></div>
                <p>Selecciona un insumo para revisar su precio vigente o ingresar un cambio.</p>
                <div className="control-insumos">
                  {catalogo.insumos.map((insumo) => {
                    const stock = inventario?.stock[insumo.id];
                    const estado = stock === undefined ? undefined : estadoStock(stock, insumo.stockMinimo);
                    return (
                      <article className={`control-insumo ${estado === "Crítico" ? "control-insumo-critical" : ""}`} key={insumo.id}>
                        <div><small>{insumo.id}</small><h3>{insumo.nombre}</h3></div>
                        <span className={`tag ${estado ? claseEstado(estado) : ""}`}>{estado ?? "Sin datos"}</span>
                        <div className="control-insumo-price">{formatearBs(insumo.costoUnitario)} Bs/{insumo.unidad}</div>
                        <button type="button" onClick={() => { setId(insumo.id); cambiarSeccion("costos"); }}>Editar precio</button>
                      </article>
                    );
                  })}
                </div>
              </article>
              <article className="panel">
                <div className="section-title"><h2>2. Monitor de inventario crítico</h2><button type="button" onClick={() => cambiarSeccion("inventario")}>Abrir inventario</button></div>
                <div className="critical-stock-grid">
                  {alertas.map((alerta) => (
                    <div className="critical-stock-card" key={alerta.insumoId}>
                      <span className={`tag ${claseEstado(estadoStock(alerta.stock, alerta.stockMinimo))}`}>{alerta.stock <= 0 ? "Crítico" : "Bajo"}</span>
                      <h3>{alerta.nombre}</h3>
                      <strong>{alerta.stock.toLocaleString("es-BO")} {insumos.get(alerta.insumoId)?.unidad}</strong>
                      <span>Mínimo: {alerta.stockMinimo.toLocaleString("es-BO")}</span>
                      <div className="stock-level"><span className="danger" style={{ width: `${Math.min(100, alerta.stock / Math.max(alerta.stockMinimo, 1) * 100)}%` }} /></div>
                    </div>
                  ))}
                  {!alertas.length && <p>{inventario ? "No hay insumos bajo el mínimo." : "El inventario requiere conexión para mostrar existencias."}</p>}
                </div>
              </article>
              <article className="panel table-wrap">
                <div className="section-title"><div><div className="eyebrow">Recalculo determinista</div><h2>3. Tabla de márgenes en tiempo real</h2></div></div>
                <table>
                  <thead><tr><th>Producto</th><th>Costo actual</th><th>Precio</th><th>Margen</th><th>Estado</th></tr></thead>
                  <tbody>{costos.map((item) => (
                    <tr key={item.productoId}>
                      <td>{nombresProductos.get(item.productoId)}</td><td>{formatearBs(item.costo)}</td><td>{formatearBs(item.precioVenta)}</td>
                      <td>{formatearPorcentaje(item.margen)}</td><td><span className={`tag ${item.margen < 0.4 ? "danger" : item.margen < 0.5 ? "warning" : "good"}`}>{item.margen < 0.4 ? "Margen bajo" : item.margen < 0.5 ? "Advertencia" : "Saludable"}</span></td>
                    </tr>
                  ))}</tbody>
                </table>
              </article>
            </div>
            {copilotoAbierto && (
              <aside className="copilot-drawer panel" aria-label="Copiloto IA El Valle">
                <div className="copilot-header">
                  <div><div className="eyebrow">Apoyo para decidir</div><h2>Copiloto IA El Valle</h2></div>
                  <button type="button" aria-label="Cerrar Copiloto IA" onClick={() => setCopilotoAbierto(false)}>×</button>
                </div>
                <p className="ai-diagnostic">
                  {impacto.length
                    ? `El último cambio de precio afectó ${impacto.length} producto(s). Revisa el costo y margen antes de modificar precios de venta.`
                    : `${alertas.length} alerta(s) de stock activas. La regla de costos actual se mantiene determinista; las recomendaciones no ejecutan compras.`}
                </p>
                <h3>Regla tradicional</h3>
                {compras?.tradicional.length
                  ? compras.tradicional.map((item) => <p key={item.insumoId}><strong>{insumos.get(item.insumoId)?.nombre}</strong><br />Reponer {item.cantidad} {insumos.get(item.insumoId)?.unidad} · {item.fechaCompra}</p>)
                  : <p>{compras ? "No hay reposiciones bajo el mínimo." : "Consultando recomendaciones…"}</p>}
                <h3>Recomendación de IA</h3>
                <p>{compras?.ia.disponible ? compras.ia.resumen : compras?.ia.motivo ?? "La recomendación se carga desde la API."}</p>
                {compras?.ia.recomendaciones?.map((recomendacion) => (
                  <article className="copilot-recommendation" key={recomendacion.insumoId}>
                    <strong>{insumos.get(recomendacion.insumoId)?.nombre}</strong>
                    <p>{recomendacion.cantidad} {insumos.get(recomendacion.insumoId)?.unidad} · {recomendacion.fechaCompra}</p>
                    <small>{recomendacion.justificacion}</small>
                    <button type="button" onClick={() => cambiarSeccion("compras")}>Revisar y decidir</button>
                  </article>
                ))}
                <p className="ai-disclaimer">La IA sugiere, el administrador decide. No se realizan compras automáticamente.</p>
              </aside>
            )}
          </div>
        </section>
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
                  const tradicional = compras.tradicional.find((item) => item.insumoId === recomendacion.insumoId);
                  const insumo = insumos.get(recomendacion.insumoId);
                  const costoIA = insumo ? recomendacion.cantidad * insumo.costoUnitario : 0;
                  const costoRegla = tradicional && insumo ? tradicional.cantidad * insumo.costoUnitario : 0;
                  const variacionPorcentual = costoRegla > 0 ? Math.round((1 - costoIA / costoRegla) * 100) : null;
                  return (
                    <article className="command-card" key={recomendacion.insumoId}>
                      <div className="order-heading">
                        <strong>{insumo?.nombre}</strong>
                        <span className={`tag ${decision ? "good" : "warning"}`}>{decision ?? "Pendiente"}</span>
                      </div>
                      <div className="comparison-columns">
                        <div><h4>Regla tradicional</h4><strong>{tradicional ? `${tradicional.cantidad} ${insumo?.unidad}` : "Sin reposición"}</strong><p>{tradicional ? formatearBs(costoRegla) : "No aplica"}</p></div>
                        <div><h4>Recomendación IA</h4><strong>{recomendacion.cantidad} {insumo?.unidad}</strong><p>{formatearBs(costoIA)} · {recomendacion.fechaCompra}</p></div>
                      </div>
                      {variacionPorcentual !== null && variacionPorcentual > 0 && <span className="tag good">{variacionPorcentual}% menos de gasto estimado</span>}
                      {variacionPorcentual !== null && variacionPorcentual < 0 && <span className="tag warning">{Math.abs(variacionPorcentual)}% más de gasto estimado</span>}
                      <p>{recomendacion.justificacion}</p>
                      {insumo && <small>Proveedor actual: {nombresProveedores.get(insumo.proveedorId) ?? "No disponible"}</small>}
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
            <article className="panel"><small>VENTAS FILTRADAS</small><strong>{formatearBs(totalVentasFiltradas)}</strong><span>Importe del período seleccionado</span></article>
            <article className="panel"><small>PEDIDOS</small><strong>{ventasFiltradas.length}</strong><span>Coinciden con los filtros</span></article>
            <article className="panel"><small>PRODUCTOS DISTINTOS</small><strong>{unidadesFiltradas.size}</strong><span>Con unidades vendidas</span></article>
          </div>
          <article className="panel">
            <div className="section-title"><div><div className="eyebrow">Actividad de ventas</div><h2>Historial de pedidos</h2></div></div>
            <div className="inventory-filters sales-filters">
              <label>Desde<input type="date" value={fechaDesde} onChange={(event) => setFechaDesde(event.target.value)} /></label>
              <label>Hasta<input type="date" value={fechaHasta} onChange={(event) => setFechaHasta(event.target.value)} /></label>
              <label>Modalidad
                <select value={filtroVentaModalidad} onChange={(event) => setFiltroVentaModalidad(event.target.value)}>
                  <option>Todas</option><option value="MESA">En mesa</option><option value="PARA_LLEVAR">Para llevar</option>
                </select>
              </label>
              <label>Producto
                <select value={filtroVentaProducto} onChange={(event) => setFiltroVentaProducto(event.target.value)}>
                  <option>Todos</option>{catalogo.productos.map((producto) => <option key={producto.id} value={producto.id}>{producto.nombre}</option>)}
                </select>
              </label>
            </div>
            <div className="sales-week-chart" aria-label="Ventas por día en los últimos siete días del historial">
              {ventasUltimosSieteDias.map((dia) => (
                <div className="sales-day" key={dia.fecha}>
                  <strong>{formatearBs(dia.total)}</strong>
                  <div className="sales-day-track"><span style={{ height: `${Math.max(3, dia.total / ventaMaxima * 100)}%` }} /></div>
                  <small>{new Date(`${dia.fecha}T12:00:00`).toLocaleDateString("es-BO", { weekday: "short", day: "numeric" })}</small>
                </div>
              ))}
              {!ventasUltimosSieteDias.length && <p>No hay ventas para graficar.</p>}
            </div>
          </article>
          <div className="admin-grid">
            <article className="panel table-wrap">
              <h2>Pedidos del período</h2>
              <table>
                <thead><tr><th>Pedido</th><th>Hora</th><th>Tipo</th><th>Productos</th><th>Total</th></tr></thead>
                <tbody>{ventasFiltradas.slice(0, 50).map((pedido) => (
                  <tr key={pedido.id}>
                    <td>#{pedido.id.slice(0, 8)}</td>
                    <td>{new Date(pedido.fechaHora).toLocaleString("es-BO", { dateStyle: "short", timeStyle: "short" })}</td>
                    <td>{pedido.modalidad === "MESA" ? `Mesa ${pedido.mesa ?? ""}` : "Para llevar"}</td>
                    <td>{(itemsPorPedido.get(pedido.id) ?? []).map((item) => `${item.cantidad} × ${nombresProductos.get(item.productoId) ?? item.productoId}`).join(", ")}</td>
                    <td>{formatearBs(pedido.total)}</td>
                  </tr>
                ))}</tbody>
              </table>
              {!ventasFiltradas.length && <p>No hay pedidos que coincidan con los filtros.</p>}
            </article>
            <article className="panel table-wrap">
              <h2>Unidades por producto</h2>
              <table>
                <thead><tr><th>Producto</th><th>Unidades</th></tr></thead>
                <tbody>{[...unidadesFiltradas.entries()].sort((a, b) => b[1] - a[1]).map(([productoId, cantidad]) => (
                  <tr key={productoId}><td>{nombresProductos.get(productoId) ?? productoId}</td><td>{cantidad}</td></tr>
                ))}</tbody>
              </table>
              {!unidadesFiltradas.size && <p>No hay unidades vendidas en el período seleccionado.</p>}
            </article>
          </div>
        </>
      )}
    </section>
  );
}
