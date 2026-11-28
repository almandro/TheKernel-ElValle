import { RespuestaComprasIASchema, type RecomendacionCompra } from "@el-valle/core";
import { config } from "../config.js";

export type ResultadoIA = { disponible: true; recomendaciones: RecomendacionCompra[]; resumen: string } | { disponible: false; motivo: string };

export async function recomendarComprasIA(contexto: { insumos: { id: string; stockMinimo: number }[]; [key: string]: unknown }): Promise<ResultadoIA> {
  if (!config.anthropicApiKey) return { disponible: false, motivo: "Sin clave de IA; se muestra la regla tradicional." };
  try {
    const respuesta = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: AbortSignal.timeout(12000),
      headers: { "content-type": "application/json", "x-api-key": config.anthropicApiKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-20250514", max_tokens: 1800, temperature: 0,
        system: "Eres asistente de compras. Usa solo los datos suministrados. Devuelve exclusivamente JSON: {resumen:string,recomendaciones:[{insumoId:string,cantidad:number,fechaCompra:YYYY-MM-DD,justificacion:string}]}. No inventes datos. Recomienda cantidades conservadoras. La decisión es humana.",
        messages: [{ role: "user", content: JSON.stringify(contexto) }] }),
    });
    if (!respuesta.ok) throw new Error("Servicio de IA no disponible");
    const body = await respuesta.json() as { content?: { type: string; text?: string }[] };
    const texto = body.content?.find(x => x.type === "text")?.text ?? "";
    const datos = RespuestaComprasIASchema.parse(JSON.parse(texto.replace(/^```(?:json)?\s*|\s*```$/g, "")));
    const ids = new Map(contexto.insumos.map(i => [i.id, i]));
    for (const rec of datos.recomendaciones) {
      const insumo = ids.get(rec.insumoId);
      if (!insumo || !Number.isFinite(rec.cantidad) || rec.cantidad > Math.max(insumo.stockMinimo * 10, 1000) || !/^\d{4}-\d{2}-\d{2}$/.test(rec.fechaCompra)) throw new Error("Respuesta fuera de límites");
    }
    return { disponible: true, resumen: datos.resumen, recomendaciones: datos.recomendaciones.map(r => ({ ...r, origen: "IA" as const })) };
  } catch { return { disponible: false, motivo: "IA no disponible o respuesta inválida; se muestra la regla tradicional." }; }
}
