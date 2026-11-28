# El Valle POS

POS táctil, comandas para Cocina y Barra, inventario, costos, compras y ventas para Silpanchería El Valle.

## Requisitos

- Node.js 22.12 o posterior
- npm

## Desarrollo local

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

La aplicación queda en `http://localhost:3000`. El punto de venta, comandas y administración funcionan con datos de demostración guardados en el almacenamiento local del navegador.

Para habilitar el análisis del Copiloto IA, agrega una clave válida en `GEMINI_API_KEY` dentro de `.env`. Sin clave, el resto de la aplicación sigue disponible.

## Verificación y producción

```powershell
npm run lint
npm run build
$env:NODE_ENV = "production"
npm start
```

En producción, Express sirve la compilación de `dist`. Configura `PORT` para cambiar el puerto predeterminado.

## Datos

Los datos iniciales son de demostración y cada navegador conserva sus cambios localmente. No se conectan a una base de datos compartida ni se ejecutan compras o cobros reales.
