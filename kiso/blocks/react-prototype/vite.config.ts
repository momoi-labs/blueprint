import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { componentContracts } from "./component-contracts.ts";

export default defineConfig({
  plugins: [react(), componentContracts()],
  server: {
    fs: { allow: [fileURLToPath(new URL("../../..", import.meta.url))] },
  },
});
