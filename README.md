# php-rs website

The php-rs project homepage uses React, Cloudflare Kumo UI, and Vite. Its
Playground uses CodeMirror for PHP syntax highlighting and runs the released
php-rs WASI binary in a browser Web Worker. Each run gets a fresh WebAssembly
instance.

## Develop

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Select a bundled `.php` example, edit its source, and click **Run** or press
Ctrl+Enter (Command+Enter on macOS). Changes to each example are kept until the
page reloads. The output pane shows stdout, stderr, and nonzero exit codes.
Click **Stop** to terminate an active run and reload the runtime.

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

`public/runtime/php-rs-v0.1.0-exp.4.wasm.gz` contains the WebAssembly binary from
the browser archive of the [php-rs v0.1.0-exp.4 release](https://github.com/wudi/php-rs/releases/tag/v0.1.0-exp.4).
The website bundles the runtime so builds can run without access to the
php-rs repository. Its browser worker decompresses the gzip stream and compiles
the WASM once per worker. The corresponding license notices are in
`public/runtime/notices/`.

To update the runtime, verify the upstream release archive's SHA-256, extract
`php-rs-wasi.wasm`, and compress it with `gzip -n -9`. Use a new versioned filename
and update the release version in `src/version.js` and the path in `public/_headers`.
Update the release highlights in `src/i18n/` and copy the license files and
notices from the same archive.
