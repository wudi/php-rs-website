import React, { useEffect, useRef, useState } from "react";
import { Button } from "@cloudflare/kumo/components/button";
import { BroomIcon, PlayIcon, SquareIcon, TerminalWindowIcon } from "@phosphor-icons/react";
import { exampleCommand, examples, help, parseCommand } from "./commands";

const demo = exampleCommand(examples[0]);
const statusLabels = {
  loading: "Loading WASM",
  ready: "WASM ready",
  running: "Running",
  error: "WASM unavailable",
};

export function Terminal({ inputRef }) {
  const [status, setStatus] = useState("loading");
  const [entries, setEntries] = useState([{ command: demo }]);
  const [value, setValue] = useState("");
  const [elapsed, setElapsed] = useState(null);
  const workerRef = useRef(null);
  const busy = useRef(true);
  const pending = useRef(parseCommand(demo));
  const timer = useRef(null);
  const transcript = useRef(null);
  const history = useRef([demo]);
  const historyIndex = useRef(1);
  const draft = useRef("");

  function finish(result) {
    busy.current = false;
    pending.current = null;
    setEntries((lines) => lines.map((line, index) => index === lines.length - 1 ? { ...line, ...result } : line));
  }

  function closeWorker() {
    clearTimeout(timer.current);
    workerRef.current?.terminate();
    workerRef.current = null;
  }

  function abort(message) {
    closeWorker();
    finish({ message });
    boot();
  }

  function run(command) {
    setStatus("running");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => abort("Execution stopped after 8 seconds."), 8_000);
    workerRef.current.postMessage({ type: "run", command });
  }

  function boot() {
    setStatus("loading");
    const onFailure = (message) => {
      closeWorker();
      if (pending.current) finish({ message });
      else setEntries((lines) => [...lines.slice(-39), { message }]);
      setStatus("error");
    };

    try {
      const worker = new Worker(new URL("./php.worker.js", import.meta.url), { type: "module" });
      workerRef.current = worker;
      let ready = false;
      worker.onmessage = ({ data }) => {
        clearTimeout(timer.current);
        if (data.type === "ready") {
          ready = true;
          if (pending.current) run(pending.current);
          else setStatus("ready");
        } else if (data.type === "result") {
          setElapsed(data.elapsed);
          finish(data);
          setStatus("ready");
        } else if (ready) {
          finish({ message: data.message });
          setStatus("ready");
        } else {
          onFailure(data.message || "Could not load the WASM runtime.");
        }
      };
      worker.onerror = (event) => onFailure(event.message || "Could not start the Web Worker.");
      timer.current = setTimeout(() => onFailure("The runtime download timed out."), 30_000);
      worker.postMessage({ type: "load" });
    } catch (error) {
      onFailure(error.message);
    }
  }

  useEffect(() => {
    boot();
    return closeWorker;
  }, []);

  useEffect(() => {
    transcript.current.scrollTop = transcript.current.scrollHeight;
  }, [entries]);

  function clear() {
    setEntries([]);
    setElapsed(null);
  }

  function submit(line) {
    const command = line.trim();
    if (!command || busy.current || status !== "ready") return;
    if (history.current.at(-1) !== command) history.current.push(command);
    history.current = history.current.slice(-100);
    historyIndex.current = history.current.length;
    draft.current = "";
    setValue("");
    setElapsed(null);

    if (command === "clear") {
      clear();
    } else if (command === "help") {
      setEntries((lines) => [...lines.slice(-39), { command, chunks: [{ stream: "stdout", text: help }] }]);
    } else {
      try {
        const parsed = parseCommand(line);
        busy.current = true;
        pending.current = parsed;
        setEntries((lines) => [...lines.slice(-39), { command }]);
        run(parsed);
      } catch (error) {
        setEntries((lines) => [...lines.slice(-39), { command, message: error.message }]);
      }
    }
    inputRef.current.focus();
  }

  function handleKey(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit(value);
    } else if (event.ctrlKey && event.key.toLowerCase() === "c"
      && status === "running" && inputRef.current.selectionStart === inputRef.current.selectionEnd
      && !window.getSelection()?.toString()) {
      event.preventDefault();
      abort("Execution stopped.");
    } else if (["ArrowUp", "ArrowDown"].includes(event.key)
      && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const { selectionStart, selectionEnd } = inputRef.current;
      if (selectionStart !== selectionEnd) return;
      const up = event.key === "ArrowUp";
      if (up ? value.slice(0, selectionStart).includes("\n") : value.slice(selectionEnd).includes("\n")) return;
      event.preventDefault();
      if (historyIndex.current === history.current.length) draft.current = value;
      historyIndex.current = Math.max(0, Math.min(history.current.length, historyIndex.current + (up ? -1 : 1)));
      setValue(history.current[historyIndex.current] ?? draft.current);
    }
  }

  return (
    <section className="playground" id="playground" aria-labelledby="terminal-title">
      <div className="terminal" data-mode="dark">
        <div className="terminal-head">
          <h2 id="terminal-title">
            <TerminalWindowIcon size={18} aria-hidden="true" />
            Terminal
          </h2>
          <div className="terminal-tools">
            <span className="runtime-status" data-status={status} role="status">
              <span aria-hidden="true" />{statusLabels[status]}
            </span>
            <Button variant="ghost" size="sm" shape="square" icon={BroomIcon} type="button"
              title="Clear terminal" aria-label="Clear terminal" onClick={clear} disabled={status === "running" || pending.current !== null} />
          </div>
        </div>
        <div className="terminal-body">
          <div className="transcript" ref={transcript} role="log" aria-label="Terminal output" tabIndex={0}>
            <p className="terminal-comment">{"// php-rs · browser playground"}<br />{"// Type help for available commands"}</p>
            {entries.map(({ command, chunks, exitCode, truncated, message }, index) => (
              <div className="entry" key={index}>
                {command && <div className="command-line"><span className="prompt" aria-hidden="true">$</span><span>{command}</span></div>}
                {chunks?.length > 0 && <pre className="command-output">{chunks.map(({ stream, text }, i) => (
                  <span key={i} className={stream}>{text}</span>
                ))}</pre>}
                {truncated && <p className="terminal-comment">Output truncated at 32 KiB.</p>}
                {message && <p className="terminal-error">{message}</p>}
                {exitCode > 0 && <p className="terminal-error">Exited with status {exitCode}.</p>}
              </div>
            ))}
          </div>
          <form className="terminal-form" onSubmit={(event) => { event.preventDefault(); submit(value); }}>
            <label className="prompt" htmlFor="terminal-input" aria-hidden="true">$</label>
            <textarea
              ref={inputRef}
              id="terminal-input"
              aria-label="PHP command"
              rows={2}
              maxLength={16384}
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              placeholder="Enter a PHP command"
              value={value}
              onChange={(event) => { setValue(event.target.value); historyIndex.current = history.current.length; }}
              onKeyDown={handleKey}
            />
            {status === "running" ? (
              <Button type="button" variant="secondary" size="sm" icon={SquareIcon} onClick={() => abort("Execution stopped.")}>Stop</Button>
            ) : status === "error" ? (
              <Button type="button" variant="secondary" size="sm" onClick={boot}>Retry</Button>
            ) : (
              <Button className="run-button" type="submit" size="sm" variant="ghost" icon={PlayIcon} disabled={status !== "ready"}>Run</Button>
            )}
          </form>
        </div>
        <div className="terminal-foot">
          <span><kbd>Enter</kbd> to run</span>
          <span>{elapsed === null ? "WASI Preview 1" : `${elapsed} ms`}</span>
        </div>
      </div>
      <div className="examples">
        <span>Try an example</span>
        {examples.map((example) => (
          <Button key={example.label} variant="secondary" size="sm" type="button"
            disabled={status !== "ready"} onClick={() => submit(exampleCommand(example))}>
            {example.label}
          </Button>
        ))}
      </div>
    </section>
  );
}
