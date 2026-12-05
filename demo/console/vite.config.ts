import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const kitVersion = JSON.parse(readFileSync(resolve(rootDir, "package.json"), "utf8")).version as string;

export default defineConfig({
  // 相对路径，GitHub Pages 的子路径下也能打开
  base: "./",
  plugins: [react()],
  define: {
    __KIT_VERSION__: JSON.stringify(kitVersion),
  },
  server: { port: 5174, strictPort: true },
});
