import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { Area } from "@el-valle/core";
import { api, escucharEventos, type Comanda } from "../../api/client";
import { useCatalogo } from "../../hooks/useCatalogo";

type AreaPantalla = Area | "TODAS";
const estados: Comanda["estado"][] = ["PENDIENTE", "EN_PREPARACION", "LISTO"];
const nombresEstado: Record<Comanda["estado"], string> = {
  PENDIENTE: "Pendiente",
  EN_PREPARACION: "En preparación",
  LISTO: "Listo",
};

function horaPedido(fechaHora: string) {
  return new Date(fechaHora).toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" });
}

function minutosEnCola(fechaHora: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(fechaHora).getTime()) / 60_000));
}

export function ComandasPage({ area }: { area: AreaPantalla }) {
  const catalogo = useCatalogo();
  const [comandas, setComandas] = useState<Comanda[]>([]);
  const [alertasStock, setAlertasStock] = useState<Awaited<ReturnType<typeof api.inventario>>["alertas"]>([]);
  const [error, setError] = useState("");
  const [actualizando, setActualizando] = useState<string | null>(null);

  async function cargar() {
    try {
      setComandas(await api.comandas(area === "TODAS" ? undefined : area));
      if (area === "TODAS") setAlertasStock((await api.inventario()).alertas);
      setError("");
    } catch (cause) {
      setError((cause as Error).message || "No hay conexión con la API local. Las comandas requieren conexión.");
    }
  }

  useEffect(() => {
    void cargar();
    return escucharEventos(() => void cargar());
  }, [area]);

  async function avanzar(comanda: Comanda) {
    setActualizando(comanda.pedidoId);
    setError("");
    try {
      await api.avanzar(comanda.pedidoId, comanda.area);
      await cargar();
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setActualizando(null);
    }
  }

  const titulo = area === "TODAS" ? "Cocina y Barra" : area === "COCINA" ? "Cocina" : "Barra";
  const comandasPorEstado = (estado: Comanda["estado"]) => comandas.filter((comanda) => comanda.estado === estado);
  const cuentasPorArea = {
    COCINA: comandas.filter((comanda) => comanda.area === "COCINA").length,
    BARRA: comandas.filter((comanda) => comanda.area === "BARRA").length,
  };
  const tiempoMedio = comandas.length
    ? Math.round(comandas.reduce((suma, comanda) => suma + minutosEnCola(comanda.fechaHora), 0) / comandas.length)
    : 0;
  const retrasos = comandas.filter((comanda) => minutosEnCola(comanda.fechaHora) >= 15).length;
  const alertasCriticas = alertasStock.filter((alerta) => alerta.stock <= 0 || alerta.stock < alerta.stockMinimo);
  const conteoPorEstado = useMemo(() => new Map(estados.map((estado) => [estado, comandasPorEstado(estado).length])), [comandas]);

  return (
    <section className={`kds kds-${area.toLowerCase()}`}>
      <div className="eyebrow">{area === "TODAS" ? "Centro de comandas" : `Estación de trabajo · ${area === "COCINA" ? "Platos calientes" : "Bebidas"}`}</div>
      <div className="order-heading">
        <div><h1>{titulo}</h1><p className="intro">Comandas activas · actualización en tiempo real</p></div>
        <span className={`tag ${area === "BARRA" ? "warning" : "danger"}`}>{comandas.length} en cola</span>
      </div>
      <nav className="station-nav" aria-label="Vistas de comandas">
        <Link className={area === "TODAS" ? "selected" : ""} to="/kds">KDS principal · {comandas.length}</Link>
        <Link className={area === "COCINA" ? "selected" : ""} to="/cocina">Cocina · {cuentasPorArea.COCINA}</Link>
        <Link className={area === "BARRA" ? "selected" : ""} to="/barra">Barra · {cuentasPorArea.BARRA}</Link>
      </nav>
      {error && <p role="alert" className="notice">{error}</p>}

      {area === "TODAS" && (
        <div className="stats kds-stats">
          <article className="panel"><small>COMANDAS ACTIVAS</small><strong>{comandas.length}</strong><span>{cuentasPorArea.COCINA} Cocina · {cuentasPorArea.BARRA} Barra</span></article>
          <article className="panel"><small>TIEMPO MEDIO EN COLA</small><strong>{tiempoMedio} min</strong><span>Antigüedad promedio de las comandas activas</span></article>
          <article className="panel"><small>RETRASO CRÍTICO</small><strong className={retrasos ? "metric-danger" : ""}>{retrasos}</strong><span>Comandas con 15 minutos o más</span></article>
          <article className="panel kds-alert-panel">
            <small>ALERTAS DE INVENTARIO</small>
            <strong>{alertasCriticas.length}</strong>
            <span>{alertasCriticas.slice(0, 2).map((alerta) => alerta.nombre).join(" · ") || "Sin alertas críticas"}</span>
          </article>
        </div>
      )}

      <div className="kds-board">
        {estados.map((estado) => {
          const grupo = comandasPorEstado(estado);
          return (
            <section className={`status-column status-${estado.toLowerCase()}`} key={estado} aria-labelledby={`estado-${estado}`}>
              <h2 id={`estado-${estado}`}>
                {nombresEstado[estado]}
                <span className="status-pill">{conteoPorEstado.get(estado)}</span>
              </h2>
              {grupo.map((comanda) => (
                <article className="command-card" key={`${comanda.pedidoId}-${comanda.area}`}>
                  <div className="command-meta">
                    <strong>#{comanda.pedidoId.slice(0, 8)}</strong>
                    <span>{comanda.modalidad === "MESA" ? `Mesa ${comanda.mesa}` : "Para llevar"}</span>
                  </div>
                  <div className="command-labels">
                    <span className={`tag ${comanda.area === "COCINA" ? "danger" : "ai"}`}>
                      {comanda.area === "COCINA" ? "Cocina · Platos" : "Barra · Bebidas"}
                    </span>
                    <span className={`status-pill status-${estado.toLowerCase()}`}>{nombresEstado[estado]}</span>
                  </div>
                  <p className="command-time">Ingresó {horaPedido(comanda.fechaHora)} · hace {minutosEnCola(comanda.fechaHora)} min</p>
                  <div className="command-items">
                    {comanda.items.map((item) => (
                      <p key={item.productoId}>
                        <strong>{item.cantidad} ×</strong>{" "}
                        {catalogo?.productos.find((producto) => producto.id === item.productoId)?.nombre ?? item.productoId}
                      </p>
                    ))}
                  </div>
                  {estado !== "LISTO" && (
                    <button
                      className={estado === "PENDIENTE" ? "primary" : "ready-button"}
                      disabled={actualizando === comanda.pedidoId}
                      onClick={() => void avanzar(comanda)}
                    >
                      {actualizando === comanda.pedidoId
                        ? "Actualizando…"
                        : estado === "PENDIENTE" ? "Iniciar preparación" : "Marcar listo"}
                    </button>
                  )}
                  {estado === "LISTO" && <span className="status-pill status-ready">Listo para entregar</span>}
                </article>
              ))}
              {!grupo.length && <p className="empty-column">No hay comandas</p>}
            </section>
          );
        })}
      </div>
    </section>
  );
}
