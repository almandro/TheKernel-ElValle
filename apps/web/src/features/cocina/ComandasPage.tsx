import { useEffect, useState } from "react";
import type { Area } from "@el-valle/core";
import { api, escucharEventos, type Comanda } from "../../api/client";
import { useCatalogo } from "../../hooks/useCatalogo";
export function ComandasPage({area}:{area:Area}) {
  const catalogo=useCatalogo(); const [comandas,setComandas]=useState<Comanda[]>([]); const [error,setError]=useState("");
  async function cargar(){try{setComandas(await api.comandas(area));setError("");}catch{setError("No hay conexión con la API local.");}}
  useEffect(()=>{void cargar();return escucharEventos(()=>void cargar());},[area]);
  return <section><div className="eyebrow">EN EL CORAZÓN DEL VALLE</div><h1>{area==="COCINA"?"Cocina":"Barra"}</h1><p className="intro">Comandas de {area==="COCINA"?"platos":"bebidas"} en tiempo real.</p>{error&&<p role="alert">{error}</p>}<div className="menu-grid">{comandas.map(c=><article className="panel" key={c.pedidoId}><small>ORDEN {c.pedidoId.slice(0,8)}</small><h2>{c.estado.replaceAll("_"," ")}</h2>{c.items.map(i=><p key={i.productoId}><strong>{i.cantidad} ×</strong> {catalogo?.productos.find(p=>p.id===i.productoId)?.nombre||i.productoId}</p>)}{c.estado!=="LISTO"&&<button className="primary" onClick={async()=>{try{await api.avanzar(c.pedidoId,area);await cargar();}catch(e){setError((e as Error).message);}}}>{c.estado==="PENDIENTE"?"Empezar preparación":"Marcar listo"}</button>}</article>)}</div>{!comandas.length&&!error&&<p className="panel">No hay comandas por ahora.</p>}</section>;
}
