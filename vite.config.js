import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "editor-languages",
              test: /node_modules\/(?:@codemirror\/lang-[^/]+|@lezer\/(?:php|html|javascript|css))\//,
              priority: 2,
              includeDependenciesRecursively: false,
            },
            { name: "editor", test: /node_modules\/(?:@codemirror|@lezer)\//, priority: 1 },
            { name: "vendor", test: /node_modules/ },
          ],
        },
      },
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
