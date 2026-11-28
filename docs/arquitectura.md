# Arquitectura

## Principio: lo determinista no es IA

Descontar inventario, calcular costos y márgenes, alertar stock mínimo y enrutar comandas son **reglas deterministas**. Viven en `packages/core` como funciones puras:

- no hacen I/O ni dependen de la fecha o del azar;
- no mutan sus argumentos;
- se prueban con el caso práctico oficial (`packages/core/test/caso-practico.test.ts`).

Las usan la API (fuente de verdad) y la PWA (cálculos sin conexión).

| Módulo | Archivo | ¿IA? |
|---|---|---|
| Consumo por receta y descuento de inventario | `core/src/inventory.ts` | No |
| Costeo, márgenes e impacto de un cambio de precio | `core/src/costing.ts` | No |
| Alertas de stock mínimo | `core/src/alerts.ts` | No |
| Enrutamiento Cocina/Barra | `core/src/routing.ts` | No |
| Estados de comanda | `core/src/orderStatus.ts` | No |
| Regla tradicional de compra (línea base) | `core/src/purchasing.ts` | No |
| Compras inteligentes | `apps/api/src/ai/compras.ts` | **Sí**, cuando hay clave y conexión |

## Componentes

```
 ┌──────────── Dispositivo (PWA) ────────────┐        ┌──────────── API (laptop del local) ────────────┐
 │ React + Vite                               │  HTTP  │ Hono                                            │
 │ Dexie / IndexedDB (catálogo offline)       │◄──────►│ SQLite (Drizzle + libsql)                       │
 │ @el-valle/core (costos, alertas locales)   │  SSE   │ @el-valle/core (pedidos, inventario, costos)    │
 │ Service Worker (Workbox)                   │◄───────│ Bus de eventos → /api/eventos                   │
 └────────────────────────────────────────────┘        │ /api/ai/compras → modelo de IA (con internet)  │
                                                       └─────────────────────────────────────────────────┘
```

## Registro de un pedido

`POST /api/pedidos`, en una sola transacción:

1. Valida la entrada con `CrearPedidoSchema` (Zod).
2. `consumoPedido` calcula los insumos según la receta, más 1 envase por plato si es para llevar.
3. `descontarInventario` descuenta. Si falta algún insumo **no descuenta nada** y responde 409.
4. `enrutarPedido` crea una comanda por área (COCINA / BARRA) en estado PENDIENTE.
5. Guarda el pedido, ítems, comandas y stock, y devuelve las alertas de stock mínimo.
6. Emite eventos SSE para Cocina, Barra y Admin.

## Modo offline

- **Hoy:** la PWA se instala y abre sin conexión (Service Worker). El catálogo se guarda en IndexedDB; si nunca hubo conexión, usa la semilla empaquetada. Los costos y márgenes se calculan en el dispositivo.
- **Sin internet en el local:** la API corre en una laptop de la red local. Todo funciona salvo la IA en la nube; en ese caso se muestra solo la regla tradicional.
- **Pendiente (opcional):** cola de cambios (outbox) para registrar pedidos cuando un dispositivo pierde incluso la red local.

## Redondeo

Los cálculos se hacen sin redondear. Se redondea "half-up" solo al presentar (`core/src/money.ts`). `toFixed` falla con algunos valores binarios (por ejemplo, `(1.005).toFixed(2)` da `"1.00"`).
