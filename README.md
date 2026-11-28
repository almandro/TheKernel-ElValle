# TheKernel-ElValle — El Valle POS

Sistema de gestión para restaurantes locales de Cochabamba: toma de pedidos, comandas para Cocina y Barra, descuento automático de inventario por receta, recálculo de costos y márgenes ante cambios de precio, y recomendaciones de compra con IA. Funciona sin internet. Hackathon Cochabamba 2026.

> **Estado:** MVP funcional para el flujo del reto; la IA requiere una clave configurada y conexión.

## Problema

En la Silpanchería El Valle, el control de pedidos, inventario y costos se lleva a mano o en hojas sueltas. Por eso no se sabe el costo real de cada plato cuando sube un insumo, hay quiebres de stock en hora pico y las mermas pasan desapercibidas.

## Usuarios

| Perfil | Qué hace |
|---|---|
| **Mesero / Caja** | Registra pedidos en mesa o para llevar y ve el total a cobrar. |
| **Cocina / Barra** | Ve las comandas de su área y las avanza: PENDIENTE → EN_PREPARACION → LISTO. |
| **Administrador** | Ve ventas, alertas de stock mínimo, márgenes y recomendaciones de compra con IA (las aprueba o rechaza). |

## Arquitectura

```
packages/core   Reglas DETERMINISTAS (funciones puras, sin IA): inventario, costos, alertas, comandas
data            Datos del reto en JSON (sintéticos, del paquete oficial)
apps/api        Hono + SQLite (Drizzle/libsql): fuente de verdad, SSE en tiempo real, endpoint de IA
apps/web        PWA React + Vite + Dexie (IndexedDB): funciona offline usando @el-valle/core
docs/           Arquitectura, declaración de uso de IA, prompts
```

La misma lógica de `@el-valle/core` corre en el navegador (offline) y en el servidor. Más detalle en [docs/arquitectura.md](docs/arquitectura.md).

## Tecnologías

TypeScript · pnpm workspaces · Zod · Vitest · Hono · Drizzle ORM · SQLite/libsql · React 18 · Vite · vite-plugin-pwa (Workbox) · Dexie

## Instalación y ejecución

Requisitos: Node.js ≥ 20 y pnpm (la versión está fijada en `packageManager`; con `corepack enable` se usa la correcta).

```bash
pnpm install
```

```bash
cp apps/api/.env.example apps/api/.env
```

```bash
pnpm seed
```

```bash
pnpm dev
```

- Web: http://localhost:5173. Desde otro dispositivo de la red local: `http://<IP-de-la-laptop>:5173`.
- API: http://localhost:3000/api

### Tests (caso práctico oficial)

```bash
pnpm test
```

Reproducen el caso de la demo: alza de la carne a 56 Bs/kg; pedidos PED-101, 102 y 103; stock final de 440 g de carne y 500 g de naranja con alerta; 8 envases; costos 12.52 / 17.00 / 10.43 Bs.

## Demo (caso práctico)

1. `pnpm seed`: deja la base en el estado inicial del reto.
2. Admin: actualizar el precio de INS-01 a 0.056 Bs/g (`POST /api/insumos/INS-01/precio`).
3. Mesero: registrar los tres pedidos del caso práctico en el mismo orden (el sistema genera sus propios identificadores).
4. Cocina y Barra: ver las comandas separadas y avanzarlas.
5. Admin: alertas de carne y naranja, caída de márgenes, recomendación de compra (regla tradicional vs. IA).

### Endpoints actuales

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | Estado |
| GET | `/api/catalogo` | Menú, insumos, recetas |
| GET | `/api/inventario` | Stock y alertas |
| GET | `/api/costos` | Costo y margen por producto |
| POST | `/api/pedidos` | Registra un pedido, descuenta inventario y crea comandas (409 si falta stock) |
| GET | `/api/comandas?area=COCINA` | Comandas activas |
| POST | `/api/comandas/:pedidoId/:area/avanzar` | Siguiente estado |
| POST | `/api/insumos/:id/precio` | Cambia el precio y devuelve el impacto en costos y márgenes |
| GET | `/api/ai/compras` | Regla tradicional y sugerencias de IA cuando está disponible |
| GET | `/api/eventos` | Server-Sent Events |

## Datos

Datos **sintéticos** del *Paquete de Datos de Referencia* oficial de la hackathon. No se usan datos personales. Detalle y supuestos en [data/README.md](data/README.md).

## Uso de IA

Ver [docs/declaracion-uso-ia.md](docs/declaracion-uso-ia.md).

## Estado del MVP y respaldo

La PWA permite registrar pedidos, gestionar comandas y consultar costos, inventario y recomendaciones. La API local debe estar disponible para registrar cambios; sin ella se consulta el catálogo guardado y los costos locales. La primera carga de la aplicación requiere haber servido sus archivos al dispositivo; el service worker permite cargas posteriores sin red. No existe cola de pedidos offline.

Configura `ANTHROPIC_API_KEY` en `apps/api/.env` para activar compras con IA. Opcionalmente `ANTHROPIC_MODEL` selecciona el modelo. Sin clave o ante error se presenta la regla tradicional. La IA usa información sintética y una muestra histórica pequeña; el administrador decide y no se ejecuta ninguna compra automáticamente. Ver [AI_DECLARATION.md](AI_DECLARATION.md).

Antes de la presentación: ejecutar la semilla y el caso práctico, grabar una demostración corta, guardar capturas de pedidos, comandas, alertas, márgenes y compras, y conservar una copia local del proyecto y dependencias. `pnpm seed` reinicia los datos de la base configurada: usar únicamente una base de demostración.
