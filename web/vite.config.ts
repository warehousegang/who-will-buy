import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// GitHub Pages serves the site from /who-will-buy/, so every asset path is relative.
export default defineConfig({
  base: "./",
  plugins: [react()],
});
