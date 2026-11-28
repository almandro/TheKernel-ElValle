import { serve } from "@hono/node-server";
import { app } from "./app.js";
import { config } from "./config.js";

// hostname 0.0.0.0: accesible desde otros dispositivos de la red local.
serve({ fetch: app.fetch, port: config.port, hostname: "0.0.0.0" }, (info) => {
  console.log(`API El Valle escuchando en http://localhost:${info.port}/api`);
});
