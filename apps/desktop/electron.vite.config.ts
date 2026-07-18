import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "electron-vite";

const repositoryRoot = process.cwd();
const desktopRoot = resolve(repositoryRoot, "apps/desktop");

export default defineConfig({
  main: {
    build: {
      externalizeDeps: false,
      outDir: resolve(repositoryRoot, "out/main"),
      rollupOptions: {
        input: resolve(desktopRoot, "src/main/index.ts"),
      },
    },
  },
  preload: {
    build: {
      externalizeDeps: false,
      outDir: resolve(repositoryRoot, "out/preload"),
      rollupOptions: {
        input: resolve(desktopRoot, "src/preload/index.ts"),
        output: {
          format: "cjs",
          entryFileNames: "[name].js",
        },
      },
    },
  },
  renderer: {
    root: resolve(desktopRoot, "src/renderer"),
    plugins: [react()],
    build: {
      outDir: resolve(repositoryRoot, "out/renderer"),
      rollupOptions: {
        input: resolve(desktopRoot, "src/renderer/index.html"),
      },
    },
  },
});
