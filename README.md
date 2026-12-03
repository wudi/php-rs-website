# php-rs website

The php-rs project homepage uses React, Cloudflare Kumo UI, and Vite. Its
interactive terminal runs the released php-rs WASI command in a browser
Web Worker. Each command gets a fresh WebAssembly instance.

## Develop

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Enter PHP code directly, or use `php-rs -r 'echo 2 + 2;'`. Paste a full script
beginning with `<?php` to run it through standard input. Enter submits the
command, Shift+Enter adds a line break, and the up and down keys recall
commands. Use `help` or `clear` at the prompt. Ctrl+C or the Stop button
terminates the browser worker and reloads the runtime.

## Deploy to Cloudflare Workers

Wrangler serves Vite's `dist/` output as Workers Static Assets. Authenticate
with `npx wrangler login` or set `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID` in the deployment environment.

```sh
npm ci
npm run deploy
```

To exercise the production assets and headers locally, run `npm run build`
followed by `npx wrangler dev`.

## Runtime

`public/runtime/php-rs-v0.1.0-exp.1.wasm.gz` contains the WebAssembly binary from
the [php-rs v0.1.0-exp.1 release](https://github.com/wudi/php-rs/releases/tag/v0.1.0-exp.1).
The website bundles the runtime so builds can run without access to the
php-rs repository. Its browser worker decompresses the gzip stream and compiles
the WASM once per worker. The corresponding license notices are in
`public/runtime/notices/`.

To update the runtime, verify the upstream release archive's SHA-256, extract
`php-rs-wasi.wasm`, and compress it with `gzip -n -9`. Use a new versioned filename
and update its references in `src/php.worker.js` and `public/_headers`. Copy the
license files and notices from the same archive.
