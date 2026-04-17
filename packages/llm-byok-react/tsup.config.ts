import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: ["src/index.ts"],
    format: ["esm", "cjs"],
    dts: true,
    clean: true,
    sourcemap: true,
    outDir: "dist",
    external: ["react", "react-dom", "@link1987/llm-byok"],
  },
  {
    entry: ["src/headless/index.ts"],
    format: ["esm", "cjs"],
    dts: true,
    sourcemap: true,
    outDir: "dist/headless",
    external: ["react", "react-dom", "@link1987/llm-byok"],
  },
]);
