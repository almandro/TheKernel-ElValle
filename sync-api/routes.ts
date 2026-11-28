/**
 * Manejadores HTTP de la sincronización, independientes del framework:
 * los usan el servidor Express local (server.ts) y el servicio Hono de Vercel.
 */
import { getSnapshot, getVersion, putSnapshot, storageMode } from './store.js';

type Reply = { status: number; body: unknown };

/** GET /api/state?since=N → { unchanged: true } si no hay cambios; si los hay, el snapshot completo. */
export async function handleGetState(since: string | undefined): Promise<Reply> {
  if (since !== undefined) {
    const version = await getVersion();
    if (version === Number(since)) return { status: 200, body: { version, unchanged: true, storage: storageMode } };
  }
  const snap = await getSnapshot();
  return { status: 200, body: { ...snap, storage: storageMode } };
}

/** PUT /api/state  { baseVersion, state, force? } */
export async function handlePutState(body: unknown): Promise<Reply> {
  const { baseVersion, state, force } = (body ?? {}) as {
    baseVersion?: unknown;
    state?: unknown;
    force?: unknown;
  };
  if (typeof baseVersion !== 'number' || state === undefined || state === null || typeof state !== 'object') {
    return { status: 400, body: { error: 'Se requiere { baseVersion: number, state: object }' } };
  }
  const result = await putSnapshot(baseVersion, state, force === true);
  if (result.ok) return { status: 200, body: { version: result.version } };
  return { status: 409, body: { error: 'Conflicto de versión', ...result.conflict } };
}
