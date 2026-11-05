import { defineConfig } from "vite";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));
const clientRoot = resolve(projectRoot, "client");
const apiProxyTarget = process.env.VITE_API_PROXY_TARGET ?? "http://127.0.0.1:3001";

export default defineConfig({
  root: clientRoot,
  base: "./",
  publicDir: false,
  server: {
    host: "0.0.0.0",
    strictPort: true,
    proxy: {
      "/api": {
        target: apiProxyTarget,
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: "0.0.0.0",
    strictPort: true,
    proxy: { "/api": { target: apiProxyTarget, changeOrigin: true } },
  },
  build: { outDir: resolve(projectRoot, "dist"), emptyOutDir: true },
});
