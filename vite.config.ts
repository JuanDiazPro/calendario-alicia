import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Identificador único de cada build. Se usa para:
//  1. versionar los archivos cifrados (evita caché vieja del CDN)
//  2. emitir version.json y detectar si hay una actualización al entrar
const BUILD_ID = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

// base relativo: funciona en GitHub Pages con cualquier nombre de repositorio
// y también si algún día se sirve desde un dominio propio.
export default defineConfig({
  base: "./",
  define: {
    __BUILD_ID__: JSON.stringify(BUILD_ID),
  },
  plugins: [
    react(),
    {
      name: "emit-version",
      apply: "build",
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "version.json",
          source: JSON.stringify({ id: BUILD_ID }),
        });
      },
    },
  ],
  build: {
    target: "es2020",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
  },
});
