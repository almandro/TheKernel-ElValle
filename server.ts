import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { handleGetState, handlePutState } from './sync-api/routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'el-valle-pos' });
  });

  // Estado compartido entre pestañas y dispositivos (pedidos, comandas, inventario).
  app.get('/api/state', async (req: Request, res: Response) => {
    try {
      const since = typeof req.query.since === 'string' ? req.query.since : undefined;
      const r = await handleGetState(since);
      res.set('Cache-Control', 'no-store').status(r.status).json(r.body);
    } catch (err) {
      res.status(503).json({ error: err instanceof Error ? err.message : 'Error de almacenamiento' });
    }
  });

  app.put('/api/state', async (req: Request, res: Response) => {
    try {
      const r = await handlePutState(req.body);
      res.status(r.status).json(r.body);
    } catch (err) {
      res.status(503).json({ error: err instanceof Error ? err.message : 'Error de almacenamiento' });
    }
  });

  app.post('/api/copilot/analyze', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(400).json({
        error:
          'GEMINI_API_KEY no configurada en Settings > Secrets. Configúrala para consultar el análisis en vivo con Gemini.',
      });
      return;
    }

    try {
      const { snapshot, question } = req.body as {
        snapshot?: unknown;
        question?: string;
      };

      const promptText = `
Eres el Copiloto Financiero y Operativo IA de "Silpanchería El Valle" en Cochabamba, Bolivia.
Analiza el estado actual del restaurante en tiempo real (en Bolivianos - Bs) y responde en español claro, directo y accionable.

Estado en vivo del restaurante:
${JSON.stringify(snapshot ?? {}, null, 2)}

Consulta del administrador:
${question?.trim() || 'Genera un diagnóstico ejecutivo de costos, márgenes críticos, stock en riesgo y estrategia comercial óptima para el turno actual.'}
`.trim();

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: promptText,
        config: {
          systemInstruction:
            'Eres un experto en ingeniería de menú, escandallos y abastecimiento gastronómico en Cochabamba, Bolivia. Usa cifras exactas basadas en los datos entregados. Sé conciso y práctico.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: {
                type: Type.STRING,
                description: 'Titular breve del diagnóstico operativo.',
              },
              diagnosis: {
                type: Type.STRING,
                description: 'Resumen de 2-3 oraciones explicando el impacto actual en costos y stock.',
              },
              traditionalRisk: {
                type: Type.STRING,
                description: 'Qué pasaría con una regla tradicional (ej. subir precios bruscamente).',
              },
              recommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Lista de 3 a 4 acciones concretas recomendadas.',
              },
              projectedMarginPct: {
                type: Type.NUMBER,
                description: 'Margen porcentual proyectado al aplicar las acciones.',
              },
              estimatedSavingsBs: {
                type: Type.NUMBER,
                description: 'Ahorro estimado en Bolivianos.',
              },
            },
            required: [
              'headline',
              'diagnosis',
              'traditionalRisk',
              'recommendations',
              'projectedMarginPct',
              'estimatedSavingsBs',
            ],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json({ analysis: parsed });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Error al consultar el modelo Gemini.';
      const status =
        message.includes('PERMISSION_DENIED') || message.includes('403')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED') || message.includes('429')
          ? 429
          : 500;
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`El Valle POS & KDS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
