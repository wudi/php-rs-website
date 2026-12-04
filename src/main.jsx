import React, { useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Badge } from "@cloudflare/kumo/components/badge";
import { LinkButton } from "@cloudflare/kumo/components/button";
import { BracketsCurlyIcon, CodeIcon, CpuIcon, GithubLogoIcon, TerminalWindowIcon, TreeStructureIcon, BookOpenIcon } from "@phosphor-icons/react";
import "@cloudflare/kumo/styles/standalone";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./site.css";
import { defaultExtensions, optionalExtensions } from "./extensions";
import { Terminal } from "./Terminal";

const repository = "https://github.com/wudi/php-rs";

const stages = [
  { Icon: BracketsCurlyIcon, title: "Lexer & parser", detail: "A byte-accurate lexer tokenizes PHP source. The parser uses PHP’s grammar to turn those tokens into a syntax tree." },
  { Icon: TreeStructureIcon, title: "Bytecode compiler", detail: "The compiler turns the syntax tree into bytecode while preserving PHP’s evaluation order." },
  { Icon: CpuIcon, title: "Virtual machine", detail: "The Rust VM executes the opcodes and supplies PHP values, call frames, and built-in functions." },
];

function Brand() {
  return (
    <a className="brand" href="#" aria-label="php-rs home">
      <span className="brand-mark"><CodeIcon size={20} weight="bold" aria-hidden="true" /></span>
      <span>php<span className="brand-suffix">-rs</span></span>
    </a>
  );
}

function App() {
  const inputRef = useRef(null);

  useLayoutEffect(() => {
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <div className="site-width header-inner">
          <Brand />
          <nav aria-label="Main navigation">
            <a href="#playground">Playground</a>
            <a href="#architecture">Architecture</a>
            <a href="#extensions">Extensions</a>
            <a href="#docs">Docs</a>
          </nav>
          <LinkButton className="github-button" variant="secondary" icon={GithubLogoIcon} href={repository} aria-label="php-rs on GitHub">
            <span>GitHub</span>
          </LinkButton>
        </div>
      </header>

      <main id="main">
        <div className="hero">
          <div className="site-width hero-grid">
            <div className="hero-copy">
              <Badge className="hero-badge" variant="outline">PHP 8.5 interpreter</Badge>
              <h1>PHP, powered<br />by <em>Rust.</em></h1>
              <p>php-rs is an experimental PHP interpreter written in Rust. Run PHP code in your browser with WebAssembly.</p>
              <div className="hero-actions">
                <LinkButton className="hero-button" variant="ghost" size="lg" icon={TerminalWindowIcon} href="#playground"
                  onClick={() => inputRef.current.focus({ preventScroll: true })}>Try the terminal</LinkButton>
                <LinkButton variant="secondary" size="lg" icon={BookOpenIcon} href="#docs">Read the docs</LinkButton>
              </div>
            </div>
            <Terminal inputRef={inputRef} />
          </div>
        </div>

        <section className="architecture site-width" id="architecture" aria-labelledby="architecture-title">
          <h2 id="architecture-title">How php-rs runs your code</h2>
          <div className="stage-grid">
            {stages.map(({ Icon, title, detail }) => (
              <article key={title} className="stage">
                <span className="stage-icon"><Icon size={21} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="extensions site-width" id="extensions" aria-labelledby="extensions-title">
          <h2 id="extensions-title">Native extensions</h2>
          <p>The default macOS build on Apple Silicon registers these modules. Linux release packages ship a smaller set. Run <code>php-rs -m</code> to see what your build loads.</p>
          <ul className="extension-grid" role="list">
            {defaultExtensions.map((name) => <li key={name}><code>{name}</code></li>)}
          </ul>
          <h3>Optional modules</h3>
          <dl className="extension-features">
            {optionalExtensions.map(({ name, feature }) => (
              <div key={name}>
                <dt><code>{name}</code></dt>
                <dd>Build with <code>--features {feature}</code></dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="docs site-width" id="docs" aria-labelledby="docs-title">
          <div>
            <h2 id="docs-title">Using the terminal</h2>
            <p>Use <code>php-rs -r</code> with a quoted snippet, or paste PHP directly. Each command starts a fresh VM in your browser.</p>
            <a className="text-link" href={`${repository}#build`}>Native build instructions</a>
          </div>
          <div className="docs-notes">
            <pre><code>{"php-rs -r 'echo PHP_VERSION, PHP_EOL;'"}</code></pre>
            <p>The browser build supports a subset of PHP extensions and standard streams. Networking, native processes, and FFI are unavailable.</p>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-width footer-inner">
          <Brand />
          <div>
            <a href="/runtime/notices/LICENSE">MIT license</a>
            <a href="/runtime/notices/THIRD-PARTY.md">Third-party notices</a>
          </div>
        </div>
      </footer>
    </>
  );
}

const colorPreference = window.matchMedia("(prefers-color-scheme: dark)");
function syncColorMode({ matches }) {
  document.documentElement.dataset.mode = matches ? "dark" : "light";
}
syncColorMode(colorPreference);
colorPreference.addEventListener("change", syncColorMode);

createRoot(document.getElementById("root")).render(<App />);
