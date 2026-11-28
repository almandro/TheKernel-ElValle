import { useEffect, useState } from "react";
import { api } from "../api/client";

/** "online" solo si el navegador tiene red Y la API responde. */
export function useConexion(intervaloMs = 10_000): "online" | "offline" {
  const [estado, setEstado] = useState<"online" | "offline">(navigator.onLine ? "online" : "offline");

  useEffect(() => {
    let activo = true;
    const comprobar = () =>
      api
        .health()
        .then(() => activo && setEstado("online"))
        .catch(() => activo && setEstado("offline"));
    comprobar();
    const id = setInterval(comprobar, intervaloMs);
    window.addEventListener("online", comprobar);
    window.addEventListener("offline", comprobar);
    return () => {
      activo = false;
      clearInterval(id);
      window.removeEventListener("online", comprobar);
      window.removeEventListener("offline", comprobar);
    };
  }, [intervaloMs]);

  return estado;
}
