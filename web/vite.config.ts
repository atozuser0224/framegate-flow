import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const rootDir = path.resolve(import.meta.dirname);
const projectRoot = path.resolve(rootDir, "..");

export default defineConfig({
  root: rootDir,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@shared": path.resolve(projectRoot, "shared")
    }
  },
  server: {
    host: true,
    port: Number(process.env.FRAMEGATE_WEB_PORT ?? 4820),
    strictPort: true
  },
  build: {
    outDir: path.resolve(projectRoot, "web/dist"),
    emptyOutDir: true
  }
});
