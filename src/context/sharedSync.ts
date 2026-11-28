/**
 * Sincronización del estado del restaurante entre pestañas y dispositivos.
 *
 * - Misma máquina: evento `storage` de localStorage (instantáneo).
 * - Distintas máquinas: API /api/state (servidor local o Vercel + Redis),
 *   con sondeo cada POLL_MS y escritura con control de versión optimista.
 * - En conflicto (otro dispositivo escribió antes) se fusiona: se suman los
 *   pedidos nuevos de este dispositivo y sus movimientos de inventario.
 */
import { useEffect, useRef, useState } from 'react';
import type { InventoryItem, Order, TicketStage } from '../types/elValle';
import type { PersistedState } from './StoreContext';

const POLL_MS = 2000;
const PUSH_DEBOUNCE_MS = 250;

export type SharedSyncStatus = 'conectando' | 'conectado' | 'sin-servidor';

const FIELDS: (keyof PersistedState)[] = [
  'menu',
  'inventory',
  'orders',
  'offlineQueue',
  'suppliers',
  'beefPriceHistory',
  'suggestions',
  'nextOrderId',
  'aiStrategyApplied',
];

/** Serialización estable (mismo orden de campos) para comparar estados. */
export function serializeState(state: PersistedState): string {
  const ordered: Record<string, unknown> = {};
  for (const f of FIELDS) ordered[f] = state[f];
  return JSON.stringify(ordered);
}

function isPersistedState(value: unknown): value is PersistedState {
  const v = value as PersistedState | null;
  return !!v && Array.isArray(v.menu) && Array.isArray(v.inventory) && Array.isArray(v.orders);
}

const STAGE_RANK: Record<TicketStage | 'none', number> = {
  none: 0,
  pendiente: 1,
  preparacion: 2,
  listo: 3,
  entregado: 4,
};

function orderProgress(o: Order): number {
  return STAGE_RANK[o.kitchenStatus] + STAGE_RANK[o.barStatus] + (o.paymentMethod !== 'pendiente' ? 1 : 0);
}

/**
 * Fusión de 3 vías: `server` es lo último guardado, `local` lo de este dispositivo
 * y `base` lo que este dispositivo vio sincronizado por última vez.
 */
export function mergeStates(server: PersistedState, local: PersistedState, base: PersistedState | null): PersistedState {
  // Pedidos: unión por id; si el mismo pedido avanzó en ambos lados, gana el más avanzado.
  const serverById = new Map(server.orders.map((o) => [o.id, o]));
  let nextId = Math.max(server.nextOrderId, local.nextOrderId);
  const nuevosLocales: Order[] = [];
  for (const o of local.orders) {
    const s = serverById.get(o.id);
    if (!s) {
      nuevosLocales.push(o);
    } else if (s.createdAt !== o.createdAt || s.total !== o.total) {
      // Dos dispositivos crearon pedidos distintos con el mismo número.
      nuevosLocales.push({ ...o, id: nextId++ });
    } else if (orderProgress(o) > orderProgress(s)) {
      serverById.set(o.id, o);
    }
  }
  const orders = [...nuevosLocales, ...server.orders.map((o) => serverById.get(o.id) as Order)];
  const maxId = orders.reduce((m, o) => Math.max(m, o.id), 0);

  // Inventario: aplica sobre el servidor los movimientos hechos localmente desde `base`.
  const baseStock = new Map((base?.inventory ?? []).map((i) => [i.id, i.stock]));
  const localById = new Map(local.inventory.map((i) => [i.id, i]));
  const inventory: InventoryItem[] = server.inventory.map((item) => {
    const mine = localById.get(item.id);
    const before = baseStock.get(item.id);
    if (!mine || before === undefined || mine.stock === before) return item;
    return { ...item, stock: item.stock + (mine.stock - before) };
  });

  return { ...server, orders, inventory, nextOrderId: Math.max(nextId, maxId + 1) };
}

interface Options {
  state: PersistedState;
  /** Aplica en React un estado recibido de otra pestaña o dispositivo. */
  applyRemote: (state: PersistedState) => void;
  /** Pausa la sincronización con el servidor (modo sin conexión simulado). */
  paused: boolean;
  storageKey: string;
}

export function useSharedSync({ state, applyRemote, paused, storageKey }: Options) {
  const [status, setStatus] = useState<SharedSyncStatus>('conectando');

  const stateRef = useRef(state);
  stateRef.current = state;
  const applyRef = useRef(applyRemote);
  applyRef.current = applyRemote;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const versionRef = useRef<number | null>(null); // null = aún no se cargó del servidor
  const syncedJsonRef = useRef<string>(''); // último estado igual al del servidor
  const busyRef = useRef(false);
  const forceRef = useRef(false);

  function apply(remote: PersistedState) {
    syncedJsonRef.current = serializeState(remote);
    applyRef.current(remote);
  }

  async function push(): Promise<void> {
    if (pausedRef.current || versionRef.current === null || busyRef.current) return;
    const json = serializeState(stateRef.current);
    if (json === syncedJsonRef.current) return;
    busyRef.current = true;
    try {
      const res = await fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ baseVersion: versionRef.current, state: JSON.parse(json), force: forceRef.current }),
      });
      const body = await res.json();
      if (res.ok) {
        versionRef.current = body.version;
        syncedJsonRef.current = json;
        forceRef.current = false;
        setStatus('conectado');
      } else if (res.status === 409) {
        versionRef.current = body.version;
        if (isPersistedState(body.state)) {
          const base = syncedJsonRef.current ? (JSON.parse(syncedJsonRef.current) as PersistedState) : null;
          const merged = mergeStates(body.state, stateRef.current, base);
          syncedJsonRef.current = serializeState(body.state);
          applyRef.current(merged); // el cambio de estado dispara un nuevo push con lo fusionado
        }
        setStatus('conectado');
      } else {
        setStatus('sin-servidor');
      }
    } catch {
      setStatus('sin-servidor');
    } finally {
      busyRef.current = false;
    }
  }

  async function pull(): Promise<void> {
    if (pausedRef.current || busyRef.current) return;
    busyRef.current = true;
    try {
      const since = versionRef.current === null ? '' : `?since=${versionRef.current}`;
      const res = await fetch(`/api/state${since}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const body = await res.json();
      setStatus('conectado');
      if (body.unchanged) return;
      const first = versionRef.current === null;
      versionRef.current = body.version;
      if (isPersistedState(body.state)) {
        apply(body.state);
      } else if (first) {
        // Servidor vacío: este dispositivo publica su estado como punto de partida.
        syncedJsonRef.current = '';
      }
    } catch {
      setStatus('sin-servidor');
    } finally {
      busyRef.current = false;
    }
  }

  // Sondeo: primero empuja cambios locales pendientes; si no hay, consulta novedades.
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      if (!alive) return;
      const dirty = versionRef.current !== null && serializeState(stateRef.current) !== syncedJsonRef.current;
      if (dirty) await push();
      else await pull();
      // Tras la carga inicial con servidor vacío, publica de inmediato.
      if (versionRef.current !== null && serializeState(stateRef.current) !== syncedJsonRef.current) await push();
    };
    void tick();
    const id = setInterval(() => void tick(), POLL_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  // Cambios locales: se publican enseguida (con un pequeño debounce).
  useEffect(() => {
    const id = setTimeout(() => void push(), PUSH_DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [state]);

  // Al volver del modo sin conexión, sincroniza de inmediato.
  useEffect(() => {
    if (!paused) void push().then(() => pull());
  }, [paused]);

  // Otras pestañas del mismo navegador.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== storageKey || !e.newValue) return;
      try {
        const remote = JSON.parse(e.newValue);
        if (isPersistedState(remote) && serializeState(remote) !== serializeState(stateRef.current)) {
          // Se marca como ya sincronizado: lo publica la pestaña que hizo el cambio
          // (así esta pestaña no lo reenvía ni descuenta inventario dos veces).
          apply(remote);
        }
      } catch {
        /* valor inválido */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [storageKey]);

  /** La próxima publicación reemplaza el estado del servidor (p. ej. al restaurar la demo). */
  function forceNextPush() {
    forceRef.current = true;
  }

  return { status, forceNextPush };
}
