import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  // Prebundle the sanitizer's CommonJS dependency graph for the browser in dev.
  optimizeDeps: { include: ["sanitize-html", "sanitize-html > postcss"] },
  plugins: [
    vinext(),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
