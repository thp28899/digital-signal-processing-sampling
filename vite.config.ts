import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: '/digital-signal-processing-sampling/',
  plugins: [react()],
  build: {
    outDir: 'docs',
  },
});
