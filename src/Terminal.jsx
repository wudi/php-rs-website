import React, { useEffect, useRef, useState } from "react";
import { Button } from "@cloudflare/kumo/components/button";
import { BroomIcon, PlayIcon, SquareIcon, TerminalWindowIcon } from "@phosphor-icons/react";
import { commandUsage, exampleCommand, examples, formatHelp, parseCommand } from "./commands";

const demo = exampleCommand(examples[0]);

export function Terminal({ inputRef, locale, copy }) {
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
  const [runHintBefore, runHintAfter] = copy.enter.split("{key}");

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

  function abort(messageKey) {
    closeWorker();
    finish({ messageKey });
    boot();
  }

  function run(command) {
    setStatus("running");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => abort("timeout"), 8_000);
    workerRef.current.postMessage({ type: "run", command });
  }

  function boot() {
    setStatus("loading");
    const onFailure = (messageKey, message) => {
      closeWorker();
      if (pending.current) finish({ messageKey, message });
      else setEntries((lines) => [...lines.slice(-39), { messageKey, message }]);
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
          onFailure("loadFailed", data.message);
        }
      };
      worker.onerror = (event) => onFailure("workerFailed", event.message);
      timer.current = setTimeout(() => onFailure("downloadTimeout"), 30_000);
      worker.postMessage({ type: "load" });
    } catch (error) {
      onFailure("workerFailed", error.message);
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
      setEntries((lines) => [...lines.slice(-39), { command, showHelp: true }]);
    } else {
      try {
        const parsed = parseCommand(line);
        busy.current = true;
        pending.current = parsed;
        setEntries((lines) => [...lines.slice(-39), { command }]);
        run(parsed);
      } catch (error) {
        const errorEntry = error.cause ? { messageKey: error.cause } : { message: error.message };
        setEntries((lines) => [...lines.slice(-39), { command, ...errorEntry }]);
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
      abort("stopped");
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
      <div className="terminal">
        <div className="terminal-head">
          <h2 id="terminal-title">
            <TerminalWindowIcon size={18} aria-hidden="true" />
            {copy.title}
          </h2>
          <div className="terminal-tools">
            <span className="runtime-status" data-status={status} role="status">
              <span aria-hidden="true" />{copy.status[status]}
            </span>
            <Button variant="ghost" size="sm" shape="square" icon={BroomIcon} type="button"
              title={copy.clear} aria-label={copy.clear} onClick={clear} disabled={status === "running" || pending.current !== null} />
          </div>
        </div>
        <div className="terminal-body">
          <div className="transcript" ref={transcript} role="log" aria-label={copy.output} tabIndex={0}>
            <p className="terminal-comment">{"// "}{copy.playground}<br />{"// "}{copy.helpHint}</p>
            {entries.map(({ command, chunks, exitCode, truncated, messageKey, message, showHelp }, index) => (
              <div className="entry" key={index}>
                {command && <div className="command-line"><span className="prompt" aria-hidden="true">$</span><span>{command}</span></div>}
                {chunks?.length > 0 && <pre className="command-output">{chunks.map(({ stream, text }, i) => (
                  <span key={i} className={stream}>{text}</span>
                ))}</pre>}
                {showHelp && <pre className="command-output">{formatHelp(copy.help)}</pre>}
                {truncated && <p className="terminal-comment">{copy.truncated}</p>}
                {messageKey && <p className="terminal-error">{copy[messageKey].replace("{command}", commandUsage)}</p>}
                {message && <p className="terminal-error">{message}</p>}
                {exitCode > 0 && <p className="terminal-error">{copy.exit.replace("{code}", exitCode)}</p>}
              </div>
            ))}
          </div>
          <form className="terminal-form" onSubmit={(event) => { event.preventDefault(); submit(value); }}>
            <label className="prompt" htmlFor="terminal-input" aria-hidden="true">$</label>
            <textarea
              ref={inputRef}
              id="terminal-input"
              aria-label={copy.input}
              rows={2}
              maxLength={16384}
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              placeholder={copy.placeholder}
              value={value}
              onChange={(event) => { setValue(event.target.value); historyIndex.current = history.current.length; }}
              onKeyDown={handleKey}
            />
            {status === "running" ? (
              <Button type="button" variant="secondary" size="sm" icon={SquareIcon} onClick={() => abort("stopped")}>{copy.stop}</Button>
            ) : status === "error" ? (
              <Button type="button" variant="secondary" size="sm" onClick={boot}>{copy.retry}</Button>
            ) : (
              <Button className="run-button" type="submit" size="sm" variant="ghost" icon={PlayIcon} disabled={status !== "ready"}>{copy.run}</Button>
            )}
          </form>
        </div>
        <div className="terminal-foot">
          <span>{runHintBefore}<kbd>Enter</kbd>{runHintAfter}</span>
          <span>{elapsed === null ? "WASI Preview 1" : new Intl.NumberFormat(locale, { style: "unit", unit: "millisecond" }).format(elapsed)}</span>
        </div>
      </div>
      <div className="examples">
        <span>{copy.examples}</span>
        {examples.map((example) => (
          <Button key={example.id} variant="secondary" size="sm" type="button"
            disabled={status !== "ready"} onClick={() => submit(exampleCommand(example))}>
            {copy.exampleLabels[example.id]}
          </Button>
        ))}
      </div>
    </section>
  );
}
