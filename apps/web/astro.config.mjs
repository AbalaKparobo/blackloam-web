import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import contentChecks from "./tools/integration.mjs";

export default defineConfig({
  site: "https://blackloam.org",
  output: "static",
  trailingSlash: "never",
  build: { format: "file" },
  // Our Content Security Policy blocks inline scripts, so never inline assets.
  vite: { build: { assetsInlineLimit: 0 } },
  integrations: [contentChecks(), sitemap()],
});
