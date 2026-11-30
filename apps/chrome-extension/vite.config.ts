import { defineConfig } from "vite";
import { crx } from "@crxjs/vite-plugin";

import manifest from "./public/manifest.json" with { type: "json" };

export default defineConfig({
  plugins: [
    crx({ manifest })
  ],

  build: {
    rollupOptions: {
      input: {
        viewer: "viewer.html",
        popup: "popup.html"
      }
    }
  }
});
