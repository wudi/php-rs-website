import { ConsoleStdout, File, OpenFile, PreopenDirectory, WASI } from "@bjorn3/browser_wasi_shim";
import { releaseVersion } from "./version.js";

const runtimeUrl = `/runtime/php-rs-${releaseVersion}.wasm.gz`;
const outputLimit = 32 * 1024;
let module;

async function loadRuntime() {
  const response = await fetch(runtimeUrl);
  if (!response.ok || !response.body) {
    throw new Error(`Unable to download the WASM runtime (HTTP ${response.status}).`);
  }
  if (response.headers.get("Content-Type")?.split(";", 1)[0] === "application/wasm") {
    // Some static servers send the asset as WASM with HTTP gzip encoding.
    return WebAssembly.compileStreaming(response);
  }
  const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
  return WebAssembly.compileStreaming(
    new Response(stream, { headers: { "Content-Type": "application/wasm" } }),
  );
}

async function run({ filename, source }) {
  const chunks = [];
  let remaining = outputLimit;
  let truncated = false;
  const append = (stream, text) => {
    if (!text) return;
    const last = chunks.at(-1);
    if (last?.stream === stream) last.text += text;
    else chunks.push({ stream, text });
  };

  const outputs = ["stdout", "stderr"].map((stream) => {
    const decoder = new TextDecoder("utf-8", { ignoreBOM: true });
    return {
      fd: new ConsoleStdout((bytes) => {
        const received = Math.min(bytes.length, remaining);
        if (received) {
          append(stream, decoder.decode(bytes.subarray(0, received), { stream: true }));
          remaining -= received;
        }
        truncated ||= received < bytes.length;
      }),
      flush: () => append(stream, decoder.decode()),
    };
  });

  const input = new OpenFile(new File([]));
  const script = new File(new TextEncoder().encode(source), { readonly: true });
  const directory = new PreopenDirectory("/playground", new Map([[filename, script]]));
  const wasi = new WASI(
    ["php-rs-wasi", "/playground/" + filename],
    [],
    [input, ...outputs.map(({ fd }) => fd), directory],
  );
  const instance = await WebAssembly.instantiate(module, {
    wasi_snapshot_preview1: wasi.wasiImport,
  });
  const start = performance.now();
  const exitCode = wasi.start(instance);
  for (const { flush } of outputs) flush();
  return { chunks, exitCode, truncated, elapsed: Math.round(performance.now() - start) };
}

self.onmessage = async ({ data }) => {
  try {
    if (data.type === "load") {
      module = await loadRuntime();
      self.postMessage({ type: "ready" });
    } else if (data.type === "run") {
      self.postMessage({ type: "result", ...await run(data) });
    }
  } catch (error) {
    self.postMessage({ type: "error", message: error.message });
  }
};
