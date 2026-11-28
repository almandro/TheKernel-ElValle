/**
 * Estado compartido entre dispositivos (pedidos, inventario, etc.).
 *
 * - En Vercel usa Upstash Redis (variables UPSTASH_REDIS_REST_URL/TOKEN o
 *   KV_REST_API_URL/TOKEN que inyecta la integración del Marketplace).
 * - Sin esas variables (desarrollo local / red local) guarda el estado en memoria
 *   del proceso: todos los dispositivos conectados al mismo servidor lo comparten.
 *
 * Control de concurrencia optimista: cada escritura indica la versión sobre la que
 * se basa; si otro dispositivo escribió antes, se rechaza (conflicto) y el cliente
 * fusiona y reintenta.
 */

export interface SharedSnapshot {
  version: number;
  state: unknown | null;
}

export type PutResult =
  | { ok: true; version: number }
  | { ok: false; conflict: SharedSnapshot };

const KEY_VERSION = 'elvalle:state:version';
const KEY_STATE = 'elvalle:state:data';

const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

export const storageMode: 'redis' | 'memory' = redisUrl && redisToken ? 'redis' : 'memory';

// ── Memoria (local) ─────────────────────────────────────────────────────────
let memory: SharedSnapshot = { version: 0, state: null };

// ── Redis (Upstash REST) ────────────────────────────────────────────────────
async function redis<T = unknown>(command: (string | number)[]): Promise<T> {
  const res = await fetch(redisUrl as string, {
    method: 'POST',
    headers: { Authorization: `Bearer ${redisToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command.map(String)),
  });
  const body = (await res.json()) as { result?: T; error?: string };
  if (!res.ok || body.error) throw new Error(body.error || `Redis HTTP ${res.status}`);
  return body.result as T;
}

// Compara la versión y escribe de forma atómica.
const PUT_SCRIPT = `
local v = tonumber(redis.call('GET', KEYS[1]) or '0')
if ARGV[3] ~= '1' and v ~= tonumber(ARGV[1]) then return {0, v} end
redis.call('SET', KEYS[2], ARGV[2])
local nv = redis.call('INCR', KEYS[1])
return {1, nv}
`;

export async function getSnapshot(): Promise<SharedSnapshot> {
  if (storageMode === 'memory') return memory;
  const [version, raw] = await Promise.all([
    redis<string | null>(['GET', KEY_VERSION]),
    redis<string | null>(['GET', KEY_STATE]),
  ]);
  return { version: Number(version ?? 0), state: raw ? JSON.parse(raw) : null };
}

/** Devuelve solo la versión (consulta barata para el sondeo). */
export async function getVersion(): Promise<number> {
  if (storageMode === 'memory') return memory.version;
  return Number((await redis<string | null>(['GET', KEY_VERSION])) ?? 0);
}

export async function putSnapshot(baseVersion: number, state: unknown, force = false): Promise<PutResult> {
  if (storageMode === 'memory') {
    if (!force && baseVersion !== memory.version) return { ok: false, conflict: memory };
    memory = { version: memory.version + 1, state };
    return { ok: true, version: memory.version };
  }
  const [ok, version] = await redis<[number, number]>([
    'EVAL', PUT_SCRIPT, 2, KEY_VERSION, KEY_STATE, baseVersion, JSON.stringify(state), force ? 1 : 0,
  ]);
  if (ok === 1) return { ok: true, version: Number(version) };
  return { ok: false, conflict: await getSnapshot() };
}
