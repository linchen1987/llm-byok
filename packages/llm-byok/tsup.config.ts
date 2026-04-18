import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: ["src/index.ts"],
    format: ["esm", "cjs"],
    dts: true,
    clean: true,
    sourcemap: true,
    outDir: "dist",
  },
  {
    entry: ["scripts/build-registry.ts"],
    format: ["cjs"],
    dts: false,
    sourcemap: true,
    outDir: "dist/scripts",
    banner: {
      js: '#!/usr/bin/env node',
    },
  },
  {
    entry: ["scripts/build-registry.ts"],
    format: ["esm"],
    dts: false,
    sourcemap: true,
    outDir: "dist/scripts",
  },
]);
