import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@cloudflare/kumo/components/button";
import { CaretDownIcon, CodeIcon, FileCodeIcon, PlayIcon, SquareIcon } from "@phosphor-icons/react";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { php } from "@codemirror/lang-php";
import { bracketMatching, HighlightStyle, indentOnInput, syntaxHighlighting } from "@codemirror/language";
import { Compartment, EditorState } from "@codemirror/state";
import { drawSelection, EditorView, highlightActiveLineGutter, highlightSpecialChars, keymap, lineNumbers } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { examples } from "./examples";

const phpHighlighting = syntaxHighlighting(HighlightStyle.define([
  { tag: [tags.keyword, tags.modifier, tags.bool, tags.null], color: "var(--syntax-keyword)" },
  { tag: [tags.string, tags.special(tags.string)], color: "var(--syntax-string)" },
  { tag: [tags.number, tags.constant(tags.name)], color: "var(--syntax-number)" },
  { tag: [tags.variableName, tags.special(tags.variableName)], color: "var(--syntax-variable)" },
  { tag: [tags.typeName, tags.className, tags.function(tags.variableName), tags.function(tags.propertyName)], color: "var(--syntax-function)" },
  { tag: [tags.comment, tags.meta, tags.processingInstruction], color: "var(--syntax-muted)" },
]));

const editorLabel = new Compartment();
const editorAttributes = (label) => EditorView.contentAttributes.of({
  "aria-label": label,
  autocapitalize: "off",
  autocorrect: "off",
  spellcheck: "false",
});

function exampleSource({ code }) {
  return "<?php\n\n" + code + "\n";
}

export function Playground({ inputRef, locale, copy }) {
  const [filename, setFilename] = useState(examples[0].filename);
  const [status, setStatus] = useState("loading");
  const [result, setResult] = useState(null);
  const editorHost = useRef(null);
  const runButton = useRef(null);
  const runtime = useRef(null);
  const savedEditors = useRef(new Map());
  const output = useRef(null);

  function createEditorState(example) {
    return EditorState.create({
      doc: exampleSource(example),
      extensions: [
        keymap.of([
          { key: "Mod-Enter", run: () => { runButton.current?.click(); return true; } },
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        history(),
        drawSelection(),
        highlightSpecialChars(),
        lineNumbers(),
        highlightActiveLineGutter(),
        EditorView.lineWrapping,
        EditorState.tabSize.of(4),
        indentOnInput(),
        bracketMatching(),
        php(),
        phpHighlighting,
        editorLabel.of([]),
      ],
    });
  }

  useLayoutEffect(() => {
    const editor = new EditorView({ parent: editorHost.current, state: createEditorState(examples[0]) });
    inputRef.current = editor;
    return () => {
      editor.destroy();
      inputRef.current = null;
    };
  }, [inputRef]);

  useLayoutEffect(() => {
    inputRef.current.dispatch({ effects: editorLabel.reconfigure(editorAttributes(copy.input + " — " + filename)) });
  }, [inputRef, copy.input, filename]);

  function selectExample(nextFilename) {
    const editor = inputRef.current;
    savedEditors.current.set(filename, editor.state);
    const next = examples.find((example) => example.filename === nextFilename);
    editor.setState(savedEditors.current.get(nextFilename) ?? createEditorState(next));
    editor.scrollDOM.scrollTop = 0;
    setFilename(nextFilename);
    if (status !== "error") setResult(null);
  }

  function closeWorker() {
    const session = runtime.current;
    runtime.current = null;
    if (!session) return;
    clearTimeout(session.timer);
    session.worker.terminate();
  }

  function boot() {
    setStatus("loading");
    const fail = (messageKey, message) => {
      closeWorker();
      setResult({ messageKey, message });
      setStatus("error");
    };

    try {
      const worker = new Worker(new URL("./php.worker.js", import.meta.url), { type: "module" });
      const session = { worker, phase: "loading", timer: null };
      runtime.current = session;
      worker.onmessage = ({ data }) => {
        if (runtime.current !== session) return;
        clearTimeout(session.timer);
        if (session.phase === "loading" && data.type === "error") {
          fail("loadFailed", data.message);
          return;
        }
        if (data.type !== "ready") setResult(data);
        session.phase = "ready";
        setStatus("ready");
      };
      worker.onerror = (event) => {
        if (runtime.current === session) fail("workerFailed", event.message);
      };
      session.timer = setTimeout(() => fail("downloadTimeout"), 120_000);
      worker.postMessage({ type: "load" });
    } catch (error) {
      fail("workerFailed", error.message);
    }
  }

  function abort(messageKey) {
    closeWorker();
    setResult({ messageKey });
    boot();
  }

  useEffect(() => {
    boot();
    return closeWorker;
  }, []);

  useLayoutEffect(() => {
    output.current.scrollTop = 0;
  }, [result]);

  function run() {
    const session = runtime.current;
    if (session?.phase !== "ready") return;
    session.phase = "running";
    setStatus("running");
    setResult(null);
    session.timer = setTimeout(() => abort("timeout"), 8_000);
    session.worker.postMessage({ type: "run", filename, source: inputRef.current.state.doc.toString() });
  }

  const [hintBefore, hintAfter] = copy.shortcut.split("{key}");
  const elapsed = result?.elapsed === undefined ? null :
    new Intl.NumberFormat(locale, { style: "unit", unit: "millisecond" }).format(result.elapsed);

  return (
    <section className="playground" id="playground" aria-labelledby="playground-title">
      <header className="playground-head">
        <h2 id="playground-title"><CodeIcon size={18} aria-hidden="true" />{copy.title}</h2>
        <span className="runtime-status" data-status={status} role="status">
          <span aria-hidden="true" />{copy.status[status]}
        </span>
      </header>
      <div className="editor-toolbar">
        <div className="example-picker">
          <FileCodeIcon className="file-icon" size={17} aria-hidden="true" />
          <select aria-label={copy.examples} value={filename} disabled={status === "running"}
            onChange={(event) => selectExample(event.target.value)}>
            <optgroup label={copy.examples}>
              {examples.map(({ filename }) => <option key={filename} value={filename}>{filename}</option>)}
            </optgroup>
          </select>
          <CaretDownIcon className="picker-caret" size={14} aria-hidden="true" />
        </div>
        <div className="editor-actions">
          {status === "running" ? (
            <Button type="button" variant="secondary" size="sm" icon={SquareIcon} onClick={() => abort("stopped")}>{copy.stop}</Button>
          ) : status === "error" ? (
            <Button type="button" variant="secondary" size="sm" onClick={() => { setResult(null); boot(); }}>{copy.retry}</Button>
          ) : (
            <Button ref={runButton} className="run-button" type="button" size="sm" variant="ghost" icon={PlayIcon}
              aria-keyshortcuts="Control+Enter Meta+Enter" disabled={status !== "ready"} onClick={run}>{copy.run}</Button>
          )}
        </div>
      </div>
      <div className="source-editor" ref={editorHost} />
      <div className="output-panel">
        <div className="output-head">
          <h3 id="output-title">{copy.output}</h3>
          {elapsed !== null && <span>{elapsed}</span>}
        </div>
        <div className="program-output" ref={output} role="log" aria-labelledby="output-title" tabIndex={0}>
          {result?.chunks?.length > 0 && <pre>{result.chunks.map(({ stream, text }, index) => (
            <span key={index} className={stream}>{text}</span>
          ))}</pre>}
          {result?.truncated && <p>{copy.truncated}</p>}
          {result?.messageKey && <p className="stderr">{copy[result.messageKey]}</p>}
          {result?.message && <p className="stderr">{result.message}</p>}
          {result?.exitCode > 0 && <p className="stderr">{copy.exit.replace("{code}", result.exitCode)}</p>}
          {!result && <p>{status === "running" ? copy.status.running : copy.outputHint}</p>}
          {result?.exitCode === 0 && result.chunks.length === 0 && <p>{copy.noOutput}</p>}
        </div>
      </div>
      <div className="playground-foot">
        <span>{hintBefore}<kbd>Ctrl/⌘ + Enter</kbd>{hintAfter}</span>
        <span>WASI Preview 1</span>
      </div>
    </section>
  );
}
