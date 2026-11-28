import { useEffect, useState } from "react";
import type { Area } from "@el-valle/core";
import { api, escucharEventos, type Comanda } from "../../api/client";
import { useCatalogo } from "../../hooks/useCatalogo";

const estados: Comanda["estado"][] = ["PENDIENTE", "EN_PREPARACION", "LISTO"];
const nombresEstado: Record<Comanda["estado"], string> = {
  PENDIENTE: "Pendiente",
  EN_PREPARACION: "En preparación",
  LISTO: "Listo",
};

function horaPedido(fechaHora: string) {
  return new Date(fechaHora).toLocaleTimeString("es-BO", { hour: "2-digit", minute: "2-digit" });
}

export function ComandasPage({ area }: { area: Area }) {
  const catalogo = useCatalogo();
  const [comandas, setComandas] = useState<Comanda[]>([]);
  const [error, setError] = useState("");
  const [actualizando, setActualizando] = useState<string | null>(null);

  async function cargar() {
    try {
      setComandas(await api.comandas(area));
      setError("");
    } catch {
      setError("No hay conexión con la API local. Las comandas requieren conexión.");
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
      await api.avanzar(comanda.pedidoId, area);
      await cargar();
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setActualizando(null);
    }
  }

  const titulo = area === "COCINA" ? "Cocina" : "Barra";
  const comandasPorEstado = (estado: Comanda["estado"]) => comandas.filter((comanda) => comanda.estado === estado);

  return (
    <section className={`kds kds-${area.toLowerCase()}`}>
      <div className="eyebrow">Estación de trabajo · {area === "COCINA" ? "Platos calientes" : "Bebidas"}</div>
      <div className="order-heading">
        <div><h1>{titulo}</h1><p className="intro">Comandas activas · actualización en tiempo real</p></div>
        <span className={`tag ${area === "COCINA" ? "danger" : "warning"}`}>{comandas.length} en cola</span>
      </div>
      {error && <p role="alert" className="notice">{error}</p>}

      <div className="kds-board">
        {estados.map((estado) => {
          const grupo = comandasPorEstado(estado);
          return (
            <section className="status-column" key={estado} aria-labelledby={`estado-${estado}`}>
              <h2 id={`estado-${estado}`}>
                {nombresEstado[estado]}
                <span className="status-pill">{grupo.length}</span>
              </h2>
              {grupo.map((comanda) => (
                <article className="command-card" key={comanda.pedidoId}>
                  <div className="command-meta">
                    <strong>#{comanda.pedidoId.slice(0, 8)}</strong>
                    <span>{comanda.modalidad === "MESA" ? `Mesa ${comanda.mesa}` : "Para llevar"}</span>
                  </div>
                  <p className="command-time">Ingresó {horaPedido(comanda.fechaHora)}</p>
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
