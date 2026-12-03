import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rolldownOptions: {
      onwarn(warning, warn) {
        // Kumo's React Server Components directives have no effect in this client-only build.
        if (warning.code === "MODULE_LEVEL_DIRECTIVE" && warning.id?.includes("/node_modules/@cloudflare/kumo/")) {
          return;
        }
        warn(warning);
      },
    },
  },
});
