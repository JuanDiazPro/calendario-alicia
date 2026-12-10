import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base relativo: funciona en GitHub Pages con cualquier nombre de repositorio
// y también si algún día se sirve desde un dominio propio.
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    target: "es2020",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
  },
});
