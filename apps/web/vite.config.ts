import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const API_URL = process.env.VITE_API_PROXY ?? "http://localhost:3000";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg"],
      manifest: {
        name: "El Valle POS",
        short_name: "El Valle",
        description: "Pedidos, comandas, inventario y costos para Silpanchería El Valle",
        lang: "es-BO",
        theme_color: "#8a3b12",
        background_color: "#fffaf3",
        display: "standalone",
        start_url: "/",
        icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }],
      },
      workbox: {
        // La app (HTML/JS/CSS) queda en caché para abrir sin conexión.
        globPatterns: ["**/*.{js,css,html,svg}"],
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith("/api/catalogo"),
            handler: "NetworkFirst",
            options: { cacheName: "api-catalogo", networkTimeoutSeconds: 3 },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  server: {
    host: true, // accesible desde otros dispositivos de la red local
    proxy: { "/api": { target: API_URL, changeOrigin: true } },
  },
  preview: {
    host: true,
    proxy: { "/api": { target: API_URL, changeOrigin: true } },
  },
});
