import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Badge } from "@cloudflare/kumo/components/badge";
import { LinkButton } from "@cloudflare/kumo/components/button";
import { Select } from "@cloudflare/kumo/components/select";
import {
  BookOpenIcon, BracketsCurlyIcon, CodeBlockIcon, CodeIcon, CpuIcon,
  GithubLogoIcon, GlobeIcon, PackageIcon, TreeStructureIcon,
} from "@phosphor-icons/react";
import "@cloudflare/kumo/styles/standalone";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./site.css";
import { defaultExtensions, optionalExtensions } from "./extensions";
import { browserLanguage, languageNames, readLanguagePreference, saveLanguagePreference, translations } from "./i18n";
import { Playground } from "./Playground";
import { releaseVersion } from "./version.js";

const repository = "https://github.com/wudi/php-rs";
const releaseUrl = `${repository}/releases/tag/${releaseVersion}`;
const releaseGuides = `${repository}/blob/${releaseVersion}/docs`;
const analyzerDemoUrl = "https://asciinema.org/a/1275980";

const stageIcons = [BracketsCurlyIcon, TreeStructureIcon, CpuIcon];
const navSections = ["playground", "tooling", "architecture", "extensions", "docs"];
const developerTools = [
  {
    id: "composer", Icon: PackageIcon, guideUrl: `${releaseGuides}/composer.md`,
    commands: "php-rs composer install",
  },
  {
    id: "php-analyzer", Icon: CodeBlockIcon,
    guideUrl: `${repository}/blob/master/docs/php-analyzer.md#vsix-editor-extension`,
  },
];
const languages = Object.entries(languageNames).map(([value, name]) => ({
  value,
  label: <span lang={value}>{name}</span>,
}));

function Brand({ label }) {
  return (
    <a className="brand" href="#" aria-label={label}>
      <span className="brand-mark"><CodeIcon size={20} weight="bold" aria-hidden="true" /></span>
      <span>php<span className="brand-suffix">-rs</span></span>
    </a>
  );
}

function InlineCode({ message, code }) {
  const [before, after] = message.split("{code}");
  return <>{before}<code>{code}</code>{after}</>;
}

function App() {
  const inputRef = useRef(null);
  const [preference, setPreference] = useState(readLanguagePreference);
  const [detected, setDetected] = useState(browserLanguage);
  const locale = preference === "auto" ? detected : preference;
  const { site, playground } = translations[locale];

  useLayoutEffect(() => {
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);

  useLayoutEffect(() => {
    document.documentElement.lang = locale;
    document.title = site.title;
    document.querySelector('meta[name="description"]').content = site.description;
  }, [locale, site]);

  useEffect(() => {
    const update = () => setDetected(browserLanguage());
    window.addEventListener("languagechange", update);
    return () => window.removeEventListener("languagechange", update);
  }, []);

  function changeLanguage(next) {
    if (next === null) return;
    setPreference(next);
    saveLanguagePreference(next);
  }

  return (
    <>
      <a className="skip-link" href="#main">{site.skip}</a>
      <header className="site-header">
        <div className="site-width header-inner">
          <Brand label={site.home} />
          <nav aria-label={site.navigation}>
            {navSections.map((section, index) => <a key={section} href={`#${section}`}>{site.nav[index]}</a>)}
          </nav>
          <div className="header-actions">
            <Select
              aria-label={site.language}
              value={preference}
              onValueChange={changeLanguage}
              items={[{ value: "auto", label: site.automatic }, ...languages]}
              align="end"
              alignItemWithTrigger={false}
              renderValue={() => (
                <span className="language-value">
                  <GlobeIcon size={16} aria-hidden="true" />
                  <span lang={locale}>{languageNames[locale]}</span>
                </span>
              )}
            />
            <LinkButton className="github-button" variant="secondary" icon={GithubLogoIcon} href={repository} aria-label={site.github}>
              <span>GitHub</span>
            </LinkButton>
          </div>
        </div>
      </header>

      <main id="main">
        <div className="hero">
          <div className="site-width hero-grid">
            <div className="hero-copy">
              <Badge className="hero-badge" variant="outline">{site.badge}</Badge>
              <h1>{site.heading[0]}<br />{site.heading[1]}<em>Rust</em>{site.heading[2]}</h1>
              <p>{site.intro}</p>
              <div className="hero-actions">
                <LinkButton className="hero-button" variant="ghost" size="lg" icon={CodeIcon} href="#playground"
                  onClick={() => inputRef.current?.focus()}>{site.tryPlayground}</LinkButton>
                <LinkButton variant="secondary" size="lg" icon={BookOpenIcon} href="#docs">{site.readDocs}</LinkButton>
              </div>
            </div>
            <Playground inputRef={inputRef} locale={locale} copy={playground} />
          </div>
        </div>

        <section className="release site-width" id="release" aria-labelledby="release-title">
          <div>
            <h2 id="release-title">{site.releaseTitle.replace("{version}", releaseVersion)}</h2>
            <p>{site.releaseHighlights}</p>
            <p>{site.releasePackages}</p>
          </div>
          <div className="release-links">
            <LinkButton variant="secondary" icon={GithubLogoIcon} href={releaseUrl}>{site.releaseDownloads}</LinkButton>
            <a className="text-link" href={`${releaseGuides}/releases.md`}>{site.releaseInstall}</a>
            <a className="text-link" href={`${releaseGuides}/wasi.md#run-php-in-a-browser`}>{site.browserApi}</a>
          </div>
        </section>

        <section className="tooling site-width" id="tooling" aria-labelledby="tooling-title">
          <h2 id="tooling-title">{site.tooling}</h2>
          <div className="tool-grid">
            {developerTools.map(({ id, Icon, commands, guideUrl }) => {
              const { title, description, guide } = site.tools[id];
              return (
                <article key={id} className="stage tool-card">
                  <span className="stage-icon"><Icon size={21} aria-hidden="true" /></span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                  {commands && <pre><code>{commands}</code></pre>}
                  <a className="text-link" href={guideUrl}>{guide}</a>
                </article>
              );
            })}
          </div>
          <section className="analyzer-demo" id="php-analyzer-demo" aria-labelledby="analyzer-demo-title">
            <div className="analyzer-demo-header">
              <h3 id="analyzer-demo-title">{site.tools["php-analyzer"].demoTitle}</h3>
              <a className="text-link" href={analyzerDemoUrl}>{site.tools["php-analyzer"].demoLink}</a>
            </div>
            <iframe
              src={`${analyzerDemoUrl}/iframe?fit=both`}
              title={site.tools["php-analyzer"].demoTitle}
              loading="lazy"
              allowFullScreen
            />
          </section>
        </section>

        <section className="architecture site-width" id="architecture" aria-labelledby="architecture-title">
          <h2 id="architecture-title">{site.architecture}</h2>
          <div className="stage-grid">
            {stageIcons.map((Icon, index) => {
              const [title, detail] = site.stages[index];
              return (
                <article key={index} className="stage">
                  <span className="stage-icon"><Icon size={21} aria-hidden="true" /></span>
                  <h3>{title}</h3>
                  <p>{detail}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="extensions site-width" id="extensions" aria-labelledby="extensions-title">
          <h2 id="extensions-title">{site.extensions}</h2>
          <p><InlineCode message={site.extensionsText} code="php-rs -m" /></p>
          <ul className="extension-grid" role="list">
            {defaultExtensions.map((name) => <li key={name}><code>{name}</code></li>)}
          </ul>
          <h3>{site.optional}</h3>
          <dl className="extension-features">
            {optionalExtensions.map(({ name, feature }) => (
              <div key={name}>
                <dt><code>{name}</code></dt>
                <dd><InlineCode message={site.buildWith} code={`--features ${feature}`} /></dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="docs site-width" id="docs" aria-labelledby="docs-title">
          <div>
            <h2 id="docs-title">{site.docs}</h2>
            <p>{site.docsText}</p>
            <a className="text-link" href={`${releaseGuides}/build.md`}>{site.nativeBuild}</a>
          </div>
          <div className="docs-notes">
            <pre><code>php-rs hello.php</code></pre>
            <p>{site.browserLimits}</p>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-width footer-inner">
          <Brand label={site.home} />
          <div>
            <a href="/runtime/notices/LICENSE">{site.license}</a>
            <a href="/runtime/notices/THIRD-PARTY.md">{site.notices}</a>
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
