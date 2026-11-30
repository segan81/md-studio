import { MarkdownEngine } from "@md-studio/md-engine";
import { LitElement, css, html } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import { decodeMarkdownFile, hasUnexpectedControlCharacters } from "../shared/markdown-file";
import {
  getThemeMode,
  isThemeMode,
  saveThemeMode,
  themeStorageKey,
  type ThemeMode,
} from "../shared/theme";

const markdownEngine = new MarkdownEngine();
const exampleMarkdown = `# MD Studio

Este documento Markdown está siendo procesado por **@md-studio/md-engine** y mostrado en el Viewer.

## Características

- Encabezados y párrafos
- **Énfasis** y código inline como \`MarkdownEngine.render()\`
- Listas y enlaces: [CommonMark](https://commonmark.org)

> El primer flujo Markdown de MD Studio ya conecta el motor con Lit.

\`\`\`ts
const html = engine.render("# Hola");
\`\`\`
`;

@customElement("md-viewer")
export class ViewerApp extends LitElement {
  @state()
  private markdown = exampleMarkdown;

  @state()
  private documentName = "Muestra incluida";

  @state()
  private documentUrl = "";

  @state()
  private fileError = "";

  @state()
  private themeError = "";

  @state()
  private isNarrowViewport = false;

  @property({ type: String, reflect: true, attribute: "theme-mode" })
  private themeMode: ThemeMode = "system";

  private viewportMediaQuery?: MediaQueryList;

  private readonly handleViewportChange = (event: MediaQueryListEvent): void => {
    this.isNarrowViewport = event.matches;
  };

  private readonly handleThemeStorageChanged = (
    changes: { [key: string]: chrome.storage.StorageChange },
    areaName: string,
  ): void => {
    if (areaName !== "local" || !(themeStorageKey in changes)) {
      return;
    }

    const newValue: unknown = changes[themeStorageKey]?.newValue;

    if (newValue === undefined || isThemeMode(newValue)) {
      this.themeMode = newValue ?? "system";
      this.themeError = "";
      return;
    }

    console.warn("[MD Studio] Preferencia de tema inválida; se usará el tema del sistema.");
    this.themeMode = "system";
    this.themeError = "La preferencia de tema no es válida; se usará el tema del sistema.";
  };

  connectedCallback(): void {
    super.connectedCallback();
    chrome.storage.onChanged.addListener(this.handleThemeStorageChanged);
    this.viewportMediaQuery = window.matchMedia("(max-width: 900px)");
    this.isNarrowViewport = this.viewportMediaQuery.matches;
    this.viewportMediaQuery.addEventListener("change", this.handleViewportChange);
  }

  disconnectedCallback(): void {
    this.viewportMediaQuery?.removeEventListener("change", this.handleViewportChange);
    this.viewportMediaQuery = undefined;
    chrome.storage.onChanged.removeListener(this.handleThemeStorageChanged);
    super.disconnectedCallback();
  }

  protected firstUpdated(): void {
    const params = new URLSearchParams(window.location.search);
    const documentKey = params.get("document");

    void this.loadThemeMode();

    if (params.get("mode") === "index") {
      this.documentName = "Índice de MD Studio";
    }

    if (documentKey) {
      void this.loadStoredDocument(documentKey);
    }
  }

  private async loadThemeMode(): Promise<void> {
    try {
      this.themeMode = await getThemeMode();
    } catch (error) {
      console.error("[MD Studio] No se pudo cargar la preferencia del tema.", error);
      this.themeError = "No se pudo cargar la preferencia del tema.";
    }
  }

  private async handleThemeChange(event: Event): Promise<void> {
    const radio = event.currentTarget as HTMLInputElement;

    if (!radio.checked) {
      return;
    }

    const mode = radio.value;

    if (!isThemeMode(mode)) {
      this.themeError = "Selecciona un tema válido.";
      return;
    }

    const previousMode = this.themeMode;
    this.themeMode = mode;

    try {
      await saveThemeMode(mode);
      this.themeError = "";
    } catch (error) {
      console.error("[MD Studio] No se pudo guardar la preferencia del tema.", error);
      this.themeMode = previousMode;
      this.themeError = "No se pudo guardar la preferencia del tema.";
    }
  }

  private async loadStoredDocument(key: string): Promise<void> {
    try {
      const stored = await chrome.storage.session.get(key);
      const document = stored[key] as {
        markdown?: unknown;
        documentName?: unknown;
        documentUrl?: unknown;
      } | undefined;

      if (
        typeof document?.markdown !== "string"
        || typeof document.documentName !== "string"
        || (document.documentUrl !== undefined && typeof document.documentUrl !== "string")
      ) {
        this.fileError = "No se encontró el documento que se iba a compilar. Vuelve a intentarlo desde el menú.";
      } else {
        this.markdown = document.markdown;
        this.documentName = document.documentName;
        this.documentUrl = typeof document.documentUrl === "string" ? document.documentUrl : "";
        this.fileError = "";
      }
    } catch (error) {
      console.error("[MD Studio] No se pudo cargar el documento.", error);
      this.fileError = "No se pudo cargar el documento. Vuelve a intentarlo desde el menú.";
    }

    try {
      await chrome.storage.session.remove(key);
    } catch (error) {
      console.error("[MD Studio] No se pudo limpiar el documento temporal.", error);
      this.fileError = "El documento se abrió, pero no se pudo limpiar su copia temporal.";
    }
  }

  static styles = css`
    :host {
      color-scheme: dark;
      --viewer-background: #202124;
      --viewer-foreground: #e8eaed;
      --viewer-muted: #bdc1c6;
      --viewer-surface: #303134;
      --viewer-surface-hover: #3c4043;
      --viewer-border: #5f6368;
      --viewer-focus: #8ab4f8;
      --viewer-link: #8ab4f8;
      --viewer-error: #ff8a80;
      --viewer-heading: #fff;
      --viewer-quote: #bdc1c6;
      --viewer-shadow: rgb(0 0 0 / 35%);
      --hljs-comment: #8b949e;
      --hljs-keyword: #ff7b72;
      --hljs-string: #a5d6ff;
      --hljs-number: #79c0ff;
      --hljs-title: #d2a8ff;
      display: block;
      min-height: 100vh;
      box-sizing: border-box;
      padding: 2rem;
      background: var(--viewer-background);
      color: var(--viewer-foreground);
      font-family: Inter, "Segoe UI", Roboto, sans-serif;
    }

    :host([theme-mode="light"]) {
      color-scheme: light;
      --viewer-background: #f6f8fa;
      --viewer-foreground: #1f2328;
      --viewer-muted: #57606a;
      --viewer-surface: #fff;
      --viewer-surface-hover: #eaeef2;
      --viewer-border: #d0d7de;
      --viewer-focus: #0969da;
      --viewer-link: #0969da;
      --viewer-error: #cf222e;
      --viewer-heading: #1f2328;
      --viewer-quote: #57606a;
      --viewer-shadow: rgb(31 35 40 / 15%);
      --hljs-comment: #57606a;
      --hljs-keyword: #cf222e;
      --hljs-string: #0a3069;
      --hljs-number: #0550ae;
      --hljs-title: #8250df;
    }

    :host([theme-mode="dark"]) {
      color-scheme: dark;
    }

    @media (prefers-color-scheme: light) {
      :host([theme-mode="system"]) {
        color-scheme: light;
        --viewer-background: #f6f8fa;
        --viewer-foreground: #1f2328;
        --viewer-muted: #57606a;
        --viewer-surface: #fff;
        --viewer-surface-hover: #eaeef2;
        --viewer-border: #d0d7de;
        --viewer-focus: #0969da;
        --viewer-link: #0969da;
        --viewer-error: #cf222e;
        --viewer-heading: #1f2328;
        --viewer-quote: #57606a;
        --viewer-shadow: rgb(31 35 40 / 15%);
        --hljs-comment: #57606a;
        --hljs-keyword: #cf222e;
        --hljs-string: #0a3069;
        --hljs-number: #0550ae;
        --hljs-title: #8250df;
      }
    }

    .viewer-toolbar,
    .file-error {
      max-width: 860px;
      margin: 0 auto 1rem;
    }

    .viewer-toolbar {
      display: flex;
      flex-direction: column;
      gap: 0.7rem;
      box-sizing: border-box;
      padding: 0.8rem;
      border: 1px solid var(--viewer-border);
      border-radius: 8px;
      background: var(--viewer-surface);
    }

    .viewer-toolbar-controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }

    .document-name {
      min-width: 0;
      color: var(--viewer-muted);
      font-size: 0.8rem;
      overflow-wrap: anywhere;
    }

    .viewer-menu {
      position: relative;
      flex: 0 0 auto;
    }

    .viewer-menu summary {
      display: inline-flex;
      align-items: center;
      min-height: 2.5rem;
      box-sizing: border-box;
      padding: 0 0.9rem;
      border: 1px solid var(--viewer-border);
      border-radius: 6px;
      background: var(--viewer-surface);
      color: var(--viewer-foreground);
      cursor: pointer;
      list-style: none;
    }

    .viewer-menu summary::-webkit-details-marker {
      display: none;
    }

    .viewer-menu summary:hover,
    .viewer-menu[open] summary {
      background: var(--viewer-surface-hover);
    }

    .viewer-menu summary:focus-visible,
    .menu-option:focus-visible,
    .menu-option:focus-within,
    .theme-radio:focus-within {
      outline: 2px solid var(--viewer-focus);
      outline-offset: 2px;
    }

    .menu-options {
      position: absolute;
      top: calc(100% + 0.4rem);
      right: 0;
      z-index: 10;
      min-width: 220px;
      overflow: hidden;
      padding: 0.25rem;
      border: 1px solid var(--viewer-border);
      border-radius: 8px;
      background: var(--viewer-surface);
      box-shadow: 0 4px 16px var(--viewer-shadow);
    }

    .menu-option {
      position: relative;
      display: block;
      width: 100%;
      box-sizing: border-box;
      padding: 0.7rem 0.8rem;
      border: 0;
      background: transparent;
      color: var(--viewer-foreground);
      cursor: pointer;
      font: inherit;
      text-align: left;
    }

    .menu-option:hover {
      background: var(--viewer-surface-hover);
    }

    .menu-option input {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      opacity: 0;
      cursor: pointer;
    }

    .file-error {
      color: var(--viewer-error);
    }

    .theme-options {
      display: flex;
      justify-content: center;
      gap: 0.4rem;
      padding: 0.55rem 0.4rem 0.4rem;
    }

    .theme-radio {
      position: relative;
      display: grid;
      width: 2.25rem;
      height: 2.1rem;
      place-items: center;
      border: 1px solid var(--viewer-border);
      border-radius: 6px;
      color: var(--viewer-foreground);
      cursor: pointer;
    }

    .theme-radio:hover,
    .theme-radio:has(input:checked) {
      background: var(--viewer-surface-hover);
    }

    .theme-radio:has(input:checked) {
      border-color: var(--viewer-focus);
    }

    .theme-radio input {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      margin: 0;
      opacity: 0;
      cursor: pointer;
    }

    .theme-radio svg {
      width: 1.1rem;
      height: 1.1rem;
      pointer-events: none;
    }

    .document-layout {
      max-width: 860px;
      margin: 0 auto;
    }

    .document-layout.has-toc {
      display: grid;
      max-width: 1200px;
      grid-template-columns: minmax(12rem, 16rem) minmax(0, 860px);
      justify-content: center;
      gap: 2rem;
      align-items: start;
    }

    .toc {
      position: sticky;
      top: 1rem;
      max-height: calc(100vh - 2rem);
      overflow-y: auto;
      box-sizing: border-box;
      padding: 0.9rem;
      border: 1px solid var(--viewer-border);
      border-radius: 8px;
      background: var(--viewer-surface);
    }

    .toc summary {
      color: var(--viewer-heading);
      cursor: pointer;
      font-weight: 600;
    }

    .toc summary:focus-visible,
    .toc a:focus-visible {
      outline: 2px solid var(--viewer-focus);
      outline-offset: 2px;
    }

    .toc-navigation {
      margin-top: 0.7rem;
    }

    .toc ol {
      display: grid;
      gap: 0.25rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .toc li a {
      display: block;
      color: var(--viewer-muted);
      line-height: 1.4;
      overflow-wrap: anywhere;
      text-decoration: none;
    }

    .toc li a:hover {
      color: var(--viewer-link);
      text-decoration: underline;
    }

    .toc-level-2 {
      padding-left: 0.65rem;
    }

    .toc-level-3 {
      padding-left: 1.3rem;
    }

    .toc-level-4 {
      padding-left: 1.95rem;
    }

    .toc-level-5 {
      padding-left: 2.6rem;
    }

    .toc-level-6 {
      padding-left: 3.25rem;
    }

    article {
      max-width: 860px;
      margin: 0 auto;
      line-height: 1.65;
    }

    article h1,
    article h2,
    article h3,
    article h4,
    article h5,
    article h6 {
      color: var(--viewer-heading);
      line-height: 1.25;
      scroll-margin-top: 1rem;
    }

    article a {
      color: var(--viewer-link);
    }

    article code {
      padding: 0.15rem 0.35rem;
      border-radius: 4px;
      background: var(--viewer-surface);
      font-family: Consolas, monospace;
    }

    article pre {
      overflow-x: auto;
      padding: 1rem;
      border-radius: 8px;
      background: var(--viewer-surface);
    }

    article pre code {
      padding: 0;
      background: transparent;
    }


    article .hljs-comment,
    article .hljs-quote {
      color: var(--hljs-comment);
      font-style: italic;
    }

    article .hljs-keyword,
    article .hljs-selector-tag,
    article .hljs-literal {
      color: var(--hljs-keyword);
    }

    article .hljs-string,
    article .hljs-doctag,
    article .hljs-regexp {
      color: var(--hljs-string);
    }

    article .hljs-number,
    article .hljs-attr,
    article .hljs-attribute,
    article .hljs-variable {
      color: var(--hljs-number);
    }

    article .hljs-title,
    article .hljs-title.function_,
    article .hljs-built_in,
    article .hljs-type {
      color: var(--hljs-title);
    }
    article blockquote {
      margin-left: 0;
      padding-left: 1rem;
      border-left: 3px solid var(--viewer-focus);
      color: var(--viewer-quote);
    }

    @media (min-width: 901px) {
      .toc summary {
        display: none;
      }

      .toc-navigation {
        margin-top: 0;
      }
    }

    @media (max-width: 900px) {
      :host {
        padding: 1rem;
      }

      .document-layout.has-toc {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }

      .toc {
        position: static;
        width: 100%;
        max-height: none;
      }

      .toc[open] .toc-navigation {
        max-height: 15rem;
        overflow-y: auto;
      }

      .document-layout.has-toc article {
        width: 100%;
      }
    }
  `;

  private async handleFileSelect(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    try {
      const markdown = decodeMarkdownFile(await file.arrayBuffer());

      if (hasUnexpectedControlCharacters(markdown)) {
        this.fileError = `No se pudo abrir “${file.name}”: el archivo contiene caracteres de control y parece dañado.`;
        return;
      }

      this.markdown = markdown;
      this.documentName = file.name;
      this.documentUrl = "";
      this.fileError = "";
    } catch {
      this.fileError = `No se pudo leer “${file.name}”.`;
    } finally {
      input.value = "";
      input.closest("details")?.removeAttribute("open");
    }
  }

  private showExtensionIndex(): void {
    this.markdown = exampleMarkdown;
    this.documentName = "Índice de MD Studio";
    this.documentUrl = "";
    this.fileError = "";
    this.renderRoot.querySelector("details")?.removeAttribute("open");
  }

  private navigateToHeading(event: MouseEvent, headingId: string): void {
    event.preventDefault();
    this.renderRoot
      .querySelector<HTMLElement>(`#${CSS.escape(headingId)}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  render() {
    const renderedDocument = markdownEngine.renderDocument(this.markdown);
    const documentLocation = this.documentUrl || this.documentName;

    return html`
      <div class="viewer-toolbar">
        <div class="viewer-toolbar-controls">
          <span class="document-name" title=${documentLocation}>${documentLocation}</span>
          <details class="viewer-menu">
            <summary>Menú</summary>
            <div class="menu-options">
              <label class="menu-option">
                Abrir archivo
                <input
                  type="file"
                  accept=".md,.MD,.markdown,.MARKDOWN,text/markdown,text/plain"
                  aria-label="Abrir archivo Markdown"
                  @change=${this.handleFileSelect}
                />
              </label>
              <button class="menu-option" type="button" @click=${this.showExtensionIndex}>
                Ver índice de la extensión
              </button>
              <div class="theme-options" role="radiogroup" aria-label="Tema de lectura">
                <label class="theme-radio" title="Sistema: seguir la apariencia del sistema operativo">
                  <input
                    type="radio"
                    name="viewer-theme-mode"
                    value="system"
                    aria-label="Sistema"
                    .checked=${this.themeMode === "system"}
                    @change=${this.handleThemeChange}
                  />
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="4" width="18" height="13" rx="2" />
                    <path d="M8 21h8M12 17v4" />
                  </svg>
                </label>
                <label class="theme-radio" title="Claro: usar una apariencia clara">
                  <input
                    type="radio"
                    name="viewer-theme-mode"
                    value="light"
                    aria-label="Claro"
                    .checked=${this.themeMode === "light"}
                    @change=${this.handleThemeChange}
                  />
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
                  </svg>
                </label>
                <label class="theme-radio" title="Oscuro: usar una apariencia oscura">
                  <input
                    type="radio"
                    name="viewer-theme-mode"
                    value="dark"
                    aria-label="Oscuro"
                    .checked=${this.themeMode === "dark"}
                    @change=${this.handleThemeChange}
                  />
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />
                  </svg>
                </label>
              </div>
            </div>
          </details>
        </div>
      </div>
      ${this.themeError ? html`<p class="file-error" role="alert">${this.themeError}</p>` : ""}
      ${this.fileError ? html`<p class="file-error" role="alert">${this.fileError}</p>` : ""}
      <div class=${renderedDocument.headings.length ? "document-layout has-toc" : "document-layout"}>
        ${renderedDocument.headings.length
          ? html`
            <details class="toc" ?open=${!this.isNarrowViewport}>
              <summary>Contenido</summary>
              <nav class="toc-navigation" aria-label="Tabla de contenido">
                <ol>
                  ${renderedDocument.headings.map((heading) => html`
                    <li class="toc-level-${heading.level}">
                      <a
                        href=${`#${heading.id}`}
                        @click=${(event: MouseEvent) => this.navigateToHeading(event, heading.id)}
                      >${heading.text}</a>
                    </li>
                  `)}
                </ol>
              </nav>
            </details>
          `
          : ""}
        <article>${unsafeHTML(renderedDocument.html)}</article>
      </div>
    `;
  }
}
