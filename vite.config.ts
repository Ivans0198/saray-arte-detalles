import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import { type Plugin, defineConfig } from "vite";

// El dominio público del túnel. Sin él, Vite rechaza las visitas que no vienen
// de localhost.
const demoHost = process.env.DEMO_HOST;

// Cloudflare sirve en /cdn-cgi/ un explorador de la base, sin contraseña. En la
// demo quedaría publicado en internet: se apaga y se cierra toda la ruta.
process.env.X_LOCAL_EXPLORER = "false";

const privateLocalTools: Plugin = {
  name: "saray:private-local-tools",
  enforce: "pre",
  configurePreviewServer(server) {
    server.middlewares.use((request, response, next) => {
      if (!/cdn-cgi/i.test(request.url ?? "")) {
        next();
        return;
      }
      response.statusCode = 404;
      response.end();
    });
  },
};

export default defineConfig({
  plugins: [
    privateLocalTools,
    cloudflare({
      viteEnvironment: { name: "ssr" },
      persistState: { path: process.env.SARAY_STATE ?? ".wrangler/state" },
    }),
    reactRouter(),
  ],
  preview: { allowedHosts: demoHost ? [demoHost] : [] },
  // .claude/worktrees tiene una copia del repo por cada issue en curso.
  server: { watch: { ignored: ["**/.claude/**", "**/.factory/**"] } },
});
