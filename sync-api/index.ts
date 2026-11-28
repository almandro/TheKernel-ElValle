/**
 * Servicio de sincronización para Vercel (Hono). Recibe /api/state y /api/health.
 * En local no se usa: server.ts expone las mismas rutas con Express.
 */
import { Hono } from 'hono';
import { handleGetState, handlePutState } from './routes.js';
import { storageMode } from './store.js';

const app = new Hono();

app.get('/api/health', (c) => c.json({ ok: true, service: 'el-valle-sync', storage: storageMode }));

app.get('/api/state', async (c) => {
  try {
    const r = await handleGetState(c.req.query('since'));
    c.header('Cache-Control', 'no-store');
    return c.json(r.body as object, r.status as 200);
  } catch (err) {
    return c.json({ error: err instanceof Error ? err.message : 'Error de almacenamiento' }, 503);
  }
});

app.put('/api/state', async (c) => {
  try {
    const r = await handlePutState(await c.req.json().catch(() => null));
    return c.json(r.body as object, r.status as 200);
  } catch (err) {
    return c.json({ error: err instanceof Error ? err.message : 'Error de almacenamiento' }, 503);
  }
});

app.all('/api/*', (c) => c.json({ error: 'Ruta no disponible en el despliegue (el copiloto IA corre solo en el servidor local).' }, 404));

export default app;
