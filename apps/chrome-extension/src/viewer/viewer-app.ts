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
const searchBlockSelector = "p,h1,h2,h3,h4,h5,h6,li,pre,blockquote,td,th,dt,dd";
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

  @state()
  private isTocVisible = true;

  @state()
  private searchQuery = "";

  @state()
  private searchMatchCount = 0;

  @state()
  private activeSearchMatch = 0;

  @property({ type: String, reflect: true, attribute: "theme-mode" })
  private themeMode: ThemeMode = "system";

  private viewportMediaQuery?: MediaQueryList;
  private lastSearchMarkdown?: string;
  private lastSearchQuery?: string;
  private lastActiveSearchMatch?: number;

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
    this.isTocVisible = !this.isNarrowViewport;
    this.viewportMediaQuery.addEventListener("change", this.handleViewportChange);
  }

  disconnectedCallback(): void {
    this.viewportMediaQuery?.removeEventListener("change", this.handleViewportChange);
    this.viewportMediaQuery = undefined;
    chrome.storage.onChanged.removeListener(this.handleThemeStorageChanged);
    super.disconnectedCallback();
  }

  protected updated(): void {
    const markdownChanged = this.markdown !== this.lastSearchMarkdown;

    if (
      markdownChanged
      || this.searchQuery !== this.lastSearchQuery
      || this.activeSearchMatch !== this.lastActiveSearchMatch
    ) {
      this.lastSearchMarkdown = this.markdown;
      this.lastSearchQuery = this.searchQuery;
      this.lastActiveSearchMatch = this.activeSearchMatch;
      void this.updateComplete.then(() => this.updateSearchHighlights());
    }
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

  private handleSearchInput(event: Event): void {
    this.searchQuery = (event.currentTarget as HTMLInputElement).value;
    this.activeSearchMatch = 0;
  }

  private resetDocumentSearch(): void {
    this.searchQuery = "";
    this.searchMatchCount = 0;
    this.activeSearchMatch = 0;
  }

  private handleSearchKeydown(event: KeyboardEvent): void {
    if (event.key === "Escape") {
      event.preventDefault();
      this.searchQuery = "";
      this.activeSearchMatch = 0;
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      this.navigateSearchMatches(event.shiftKey ? -1 : 1);
    }
  }

  private navigateSearchMatches(direction: -1 | 1): void {
    if (this.searchMatchCount === 0) {
      return;
    }

    this.activeSearchMatch = (
      this.activeSearchMatch + direction + this.searchMatchCount
    ) % this.searchMatchCount;
  }

  private clearSearchHighlights(article: HTMLElement): void {
    for (const mark of article.querySelectorAll("mark[data-search-match]")) {
      mark.replaceWith(article.ownerDocument.createTextNode(mark.textContent ?? ""));
    }

    article.normalize();
  }

  private updateSearchHighlights(): void {
    const article = this.renderRoot.querySelector<HTMLElement>(".document-content");

    if (!article) {
      return;
    }

    this.clearSearchHighlights(article);
    const query = this.searchQuery.trim();

    if (!query) {
      this.searchMatchCount = 0;
      this.activeSearchMatch = 0;
      return;
    }

    const segments: Array<{ node: Text; start: number }> = [];
    const walker = article.ownerDocument.createTreeWalker(article, NodeFilter.SHOW_TEXT);
    let textContent = "";
    let previousBlock: Element | null = null;
    let textNode = walker.nextNode();

    while (textNode) {
      const node = textNode as Text;
      const parent = node.parentElement;

      if (parent && node.data) {
        const blockElement: Element = parent.closest(searchBlockSelector) ?? article;

        if (!(blockElement === article && !node.data.trim())) {
          if (previousBlock && blockElement !== previousBlock) {
            textContent += "\n";
          }

          segments.push({ node, start: textContent.length });
          textContent += node.data;
          previousBlock = blockElement;
        }
      }

      textNode = walker.nextNode();
    }

    const escapedQuery = query
      .split(/\s+/u)
      .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("\\s+");
    const matcher = new RegExp(escapedQuery, "giu");
    const matches: Array<{ start: number; end: number }> = [];
    let match = matcher.exec(textContent);

    while (match) {
      matches.push({ start: match.index, end: match.index + match[0].length });
      match = matcher.exec(textContent);
    }

    const pieces: Array<{
      node: Text;
      nodeIndex: number;
      start: number;
      end: number;
      matchIndex: number;
    }> = [];

    const findFirstSegment = (position: number): number => {
      let low = 0;
      let high = segments.length;

      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        const segment = segments[middle];
        const segmentEnd = segment.start + segment.node.data.length;

        if (segmentEnd <= position) {
          low = middle + 1;
        } else {
          high = middle;
        }
      }

      return low;
    };

    for (const [matchIndex, currentMatch] of matches.entries()) {
      for (
        let nodeIndex = findFirstSegment(currentMatch.start);
        nodeIndex < segments.length && segments[nodeIndex].start < currentMatch.end;
        nodeIndex += 1
      ) {
        const segment = segments[nodeIndex];
        const segmentEnd = segment.start + segment.node.data.length;
        const start = Math.max(currentMatch.start, segment.start);
        const end = Math.min(currentMatch.end, segmentEnd);

        if (start < end) {
          pieces.push({
            node: segment.node,
            nodeIndex,
            start: start - segment.start,
            end: end - segment.start,
            matchIndex,
          });
        }
      }
    }

    pieces.sort((left, right) => (
      right.nodeIndex - left.nodeIndex || right.start - left.start
    ));

    for (const piece of pieces) {
      const matchedText = piece.node.splitText(piece.start);
      matchedText.splitText(piece.end - piece.start);

      const mark = article.ownerDocument.createElement("mark");
      mark.className = "search-match";
      mark.dataset.searchMatch = String(piece.matchIndex);
      matchedText.parentNode?.replaceChild(mark, matchedText);
      mark.append(matchedText);
    }

    this.searchMatchCount = matches.length;

    if (matches.length === 0) {
      this.activeSearchMatch = 0;
      return;
    }

    const activeIndex = this.activeSearchMatch % matches.length;
    this.activeSearchMatch = activeIndex;

    const activeMark = article.querySelector<HTMLElement>(
      `mark[data-search-match="${activeIndex}"]`,
    );

    for (const currentMark of article.querySelectorAll("mark[data-search-match]")) {
      currentMark.classList.toggle(
        "search-match-active",
        currentMark.getAttribute("data-search-match") === String(activeIndex),
      );
    }

    activeMark?.scrollIntoView({ behavior: "smooth", block: "center" });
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
        this.resetDocumentSearch();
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
      --viewer-search-match: #5c4300;
      --viewer-search-active: #8a4b08;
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
      --viewer-search-match: #fff2a8;
      --viewer-search-active: #ffca73;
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
        --viewer-search-match: #fff2a8;
        --viewer-search-active: #ffca73;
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
      max-width: none;
      margin: 0 0 0.8rem;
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
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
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
      position: static;
      z-index: 10;
      width: 100%;
      min-width: 0;
      box-sizing: border-box;
      overflow: hidden;
      margin-top: 0.4rem;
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
      display: grid;
      max-width: 1200px;
      grid-template-columns: minmax(12rem, 16rem) minmax(0, 860px);
      justify-content: center;
      align-items: start;
      gap: 2rem;
      margin: 0 auto;
    }

    .navigation-panel {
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

    .document-search {
      margin-bottom: 1rem;
    }

    .search-label,
    .toc-title {
      display: block;
      margin: 0 0 0.5rem;
      color: var(--viewer-heading);
      font-size: 0.95rem;
      font-weight: 600;
    }

    .search-controls {
      display: flex;
      align-items: center;
      gap: 0.35rem;
    }

    .search-input {
      flex: 1 1 auto;
      min-width: 0;
      height: 2.25rem;
      box-sizing: border-box;
      padding: 0 0.55rem;
      border: 1px solid var(--viewer-border);
      border-radius: 6px;
      background: var(--viewer-background);
      color: var(--viewer-foreground);
      font: inherit;
    }

    .search-input:focus-visible,
    .search-button:focus-visible,
    .toc-toggle:focus-visible {
      outline: 2px solid var(--viewer-focus);
      outline-offset: 2px;
    }

    .search-button,
    .toc-toggle {
      display: inline-grid;
      flex: 0 0 auto;
      width: 2.25rem;
      height: 2.25rem;
      place-items: center;
      border: 1px solid var(--viewer-border);
      border-radius: 6px;
      background: var(--viewer-surface);
      color: var(--viewer-foreground);
      cursor: pointer;
    }

    .search-button:hover:not(:disabled),
    .toc-toggle:hover {
      background: var(--viewer-surface-hover);
    }

    .search-button:disabled {
      cursor: not-allowed;
      opacity: 0.55;
    }

    .search-button svg,
    .toc-toggle svg {
      width: 1rem;
      height: 1rem;
      pointer-events: none;
    }

    .search-status {
      min-height: 1.2em;
      margin: 0.4rem 0 0;
      color: var(--viewer-muted);
      font-size: 0.8rem;
    }

    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
    }

    .toc-title {
      color: var(--viewer-heading);
    }

    .toc-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
    }

    .toc-title {
      margin: 0;
    }

    .toc a:focus-visible {
      outline: 2px solid var(--viewer-focus);
      outline-offset: 2px;
    }

    .toc-navigation {
      margin-top: 0.7rem;
      max-height: calc(100vh - 20rem);
      overflow-y: auto;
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

    article .search-match {
      border-radius: 2px;
      background: var(--viewer-search-match);
      color: inherit;
    }

    article .search-match-active {
      outline: 2px solid var(--viewer-focus);
      background: var(--viewer-search-active);
      scroll-margin-block: 4rem;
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

    @media (max-width: 900px) {
      :host {
        padding: 1rem;
      }

      .document-layout {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }

      .navigation-panel {
        position: static;
        width: 100%;
        max-height: none;
        overflow: visible;
      }

      .toc-navigation {
        max-height: 15rem;
        overflow-y: auto;
      }

      .document-layout article {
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

      this.resetDocumentSearch();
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
    this.resetDocumentSearch();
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
      ${this.themeError ? html`<p class="file-error" role="alert">${this.themeError}</p>` : ""}
      ${this.fileError ? html`<p class="file-error" role="alert">${this.fileError}</p>` : ""}
      <div class="document-layout">
        <aside class="navigation-panel" aria-label="Navegación del documento">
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

          <section class="document-search" aria-label="Buscar en el documento">
            <label class="search-label" for="document-search-input">Buscar</label>
            <div class="search-controls">
              <input
                id="document-search-input"
                class="search-input"
                type="search"
                placeholder="Texto del documento"
                .value=${this.searchQuery}
                @input=${this.handleSearchInput}
                @keydown=${this.handleSearchKeydown}
              />
              <button
                class="search-button"
                type="button"
                aria-label="Coincidencia anterior"
                title="Coincidencia anterior (Mayús+Entrar)"
                ?disabled=${this.searchMatchCount === 0}
                @click=${() => this.navigateSearchMatches(-1)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="m6 14 6-6 6 6" />
                </svg>
              </button>
              <button
                class="search-button"
                type="button"
                aria-label="Coincidencia siguiente"
                title="Coincidencia siguiente (Entrar)"
                ?disabled=${this.searchMatchCount === 0}
                @click=${() => this.navigateSearchMatches(1)}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="m6 10 6 6 6-6" />
                </svg>
              </button>
              <button
                class="search-button"
                type="button"
                aria-label="Limpiar búsqueda"
                title="Limpiar búsqueda"
                ?disabled=${!this.searchQuery}
                @click=${() => {
                  this.searchQuery = "";
                  this.activeSearchMatch = 0;
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            <p class="search-status" aria-live="polite" aria-atomic="true">
              ${this.searchQuery.trim()
                ? this.searchMatchCount === 0
                  ? "Sin coincidencias"
                  : `${Math.min(this.activeSearchMatch + 1, this.searchMatchCount)} de ${this.searchMatchCount} coincidencias`
                : "Busca texto en el documento"}
            </p>
          </section>

          ${renderedDocument.headings.length
            ? html`
              <nav class="toc" aria-label="Tabla de contenido">
                <div class="toc-heading">
                  <h2 class="toc-title">Contenido</h2>
                  <button
                    class="toc-toggle"
                    type="button"
                    aria-controls="document-toc-list"
                    aria-expanded=${String(this.isTocVisible)}
                    aria-label=${this.isTocVisible ? "Ocultar tabla de contenido" : "Mostrar tabla de contenido"}
                    title=${this.isTocVisible ? "Ocultar tabla de contenido" : "Mostrar tabla de contenido"}
                    @click=${() => {
                      this.isTocVisible = !this.isTocVisible;
                    }}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      aria-hidden="true"
                    >
                      <path d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                  </button>
                </div>
                <div
                  id="document-toc-list"
                  class="toc-navigation"
                  ?hidden=${!this.isTocVisible}
                >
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
                </div>
              </nav>
            `
            : ""}
        </aside>
        <article class="document-content">${unsafeHTML(renderedDocument.html)}</article>
      </div>
    `;
  }
}
