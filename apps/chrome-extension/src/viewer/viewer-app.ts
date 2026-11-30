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
const wordPattern = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;
type RibbonTab = "file" | "review" | "about";
const ribbonTabs: readonly RibbonTab[] = ["file", "review", "about"];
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

function getUtf8Size(text: string): number {
  return new TextEncoder().encode(text).byteLength;
}

function countWords(text: string): number {
  return text.match(wordPattern)?.length ?? 0;
}

function getDisplayDocumentName(name: string, url: string): string {
  const source = url || name;
  const candidate = source
    .split(/[?#]/u, 1)[0]
    .split(/[\\/]/u)
    .at(-1);

  if (!candidate || !/\.[^.]+$/u.test(candidate)) {
    return name;
  }

  try {
    return decodeURIComponent(candidate);
  } catch {
    return candidate;
  }
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  const units = ["KB", "MB", "GB", "TB"];
  let size = bytes;
  let unitIndex = -1;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  return `${size.toLocaleString("es-CO", { maximumFractionDigits: 1 })} ${units[unitIndex]}`;
}

@customElement("md-viewer")
export class ViewerApp extends LitElement {
  @state()
  private markdown = exampleMarkdown;

  @state()
  private documentName = "Muestra incluida";

  @state()
  private documentUrl = "";

  @state()
  private documentSizeBytes = getUtf8Size(exampleMarkdown);

  @state()
  private documentSizeIsExact = false;

  @state()
  private fileError = "";

  @state()
  private themeError = "";

  @state()
  private isNarrowViewport = false;

  @state()
  private isTocVisible = true;

  @state()
  private isRibbonExpanded = true;

  @state()
  private activeRibbonTab: RibbonTab = "review";

  @state()
  private activeReviewTool: "search" | "properties" | null = null;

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
        documentSizeBytes?: unknown;
        documentSizeIsExact?: unknown;
      } | undefined;

      if (
        typeof document?.markdown !== "string"
        || typeof document.documentName !== "string"
        || (document.documentUrl !== undefined && typeof document.documentUrl !== "string")
        || (
          document.documentSizeBytes !== undefined
          && (
            typeof document.documentSizeBytes !== "number"
            || !Number.isSafeInteger(document.documentSizeBytes)
            || document.documentSizeBytes < 0
          )
        )
        || (
          document.documentSizeIsExact !== undefined
          && typeof document.documentSizeIsExact !== "boolean"
        )
        || (
          document.documentSizeIsExact === true
          && typeof document.documentSizeBytes !== "number"
        )
      ) {
        this.fileError = "No se encontró el documento que se iba a compilar. Vuelve a intentarlo desde el menú.";
      } else {
        this.resetDocumentSearch();
        this.markdown = document.markdown;
        this.documentName = document.documentName;
        this.documentUrl = typeof document.documentUrl === "string" ? document.documentUrl : "";
        this.documentSizeBytes = typeof document.documentSizeBytes === "number"
          ? document.documentSizeBytes
          : getUtf8Size(document.markdown);
        this.documentSizeIsExact = document.documentSizeIsExact === true;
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
      --viewer-ribbon-background: #282d34;
      --viewer-ribbon-header: #303945;
      --viewer-ribbon-border: #46515e;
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
      --viewer-ribbon-background: #eaf1f8;
      --viewer-ribbon-header: #dce8f4;
      --viewer-ribbon-border: #c4d2e0;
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
        --viewer-ribbon-background: #eaf1f8;
        --viewer-ribbon-header: #dce8f4;
        --viewer-ribbon-border: #c4d2e0;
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
      max-width: 1200px;
      margin: 0 auto 1rem;
    }

    .viewer-toolbar {
      box-sizing: border-box;
      border: 1px solid var(--viewer-ribbon-border);
      border-radius: 8px;
      background: var(--viewer-ribbon-background);
      box-shadow: 0 2px 6px var(--viewer-shadow);
    }

    .ribbon-titlebar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      min-height: 2.75rem;
      padding: 0.35rem 0.85rem;
      border-radius: 7px 7px 0 0;
      background: var(--viewer-ribbon-header);
    }

    .ribbon-document {
      min-width: 0;
    }

    .document-name {
      display: block;
      min-width: 0;
      color: var(--viewer-heading);
      font-size: 0.95rem;
      font-weight: 600;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .ribbon-app-name {
      flex: 0 0 auto;
      color: var(--viewer-muted);
      font-size: 0.8rem;
    }

    .ribbon-branding {
      display: flex;
      flex: 0 0 auto;
      align-items: center;
      gap: 0.6rem;
    }

    .ribbon-theme-options {
      gap: 0.25rem;
      padding: 0;
    }

    .ribbon-theme-options .theme-radio {
      width: 1.8rem;
      height: 1.8rem;
    }

    .ribbon-tabs {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      min-height: 2.5rem;
      padding: 0 0.65rem;
      border-top: 1px solid var(--viewer-ribbon-border);
      border-bottom: 1px solid var(--viewer-ribbon-border);
      background: var(--viewer-ribbon-background);
    }

    .ribbon-tabs [role="tablist"] {
      display: flex;
      flex: 1 1 auto;
      align-self: stretch;
    }

    .ribbon-tab {
      align-self: stretch;
      padding: 0 0.85rem;
      border: 0;
      border-bottom: 2px solid transparent;
      background: transparent;
      color: var(--viewer-foreground);
      cursor: pointer;
      font: inherit;
      font-size: 0.85rem;
    }

    .ribbon-tab[aria-selected="true"] {
      border-bottom-color: var(--viewer-focus);
      color: var(--viewer-heading);
      font-weight: 600;
    }

    .ribbon-tab svg {
      width: 1rem;
      height: 1rem;
      margin-right: 0.25rem;
      vertical-align: middle;
    }

    .ribbon-tab.about-tab {
      margin-left: auto;
    }

    .ribbon-tab:focus-visible,
    .ribbon-toggle:focus-visible,
    .review-command:focus-visible {
      outline: 2px solid var(--viewer-focus);
      outline-offset: -2px;
    }

    .ribbon-toggle {
      display: inline-grid;
      width: 2rem;
      height: 2rem;
      margin-left: auto;
      place-items: center;
      border: 0;
      border-radius: 5px;
      background: transparent;
      color: var(--viewer-muted);
      cursor: pointer;
    }

    .ribbon-toggle:hover,
    .review-command:hover,
    .review-command[aria-pressed="true"] {
      background: var(--viewer-surface-hover);
      color: var(--viewer-foreground);
    }

    .ribbon-toggle svg {
      width: 1rem;
      height: 1rem;
    }

    .ribbon-content {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      align-items: stretch;
      gap: 0.4rem 0.75rem;
      min-height: 6rem;
      padding: 0;
      background: var(--viewer-ribbon-background);
    }

    .ribbon-content[hidden] {
      display: none;
    }

    #ribbon-panels[hidden],
    #ribbon-panels [hidden] {
      display: none;
    }

    .file-tab-content,
    .about-tab-content {
      display: flex;
      align-items: flex-start;
      min-height: 6rem;
      padding: 0.55rem 0.7rem;
      background: var(--viewer-ribbon-background);
    }

    .file-open-command,
    .about-index-command {
      position: relative;
      display: grid;
      min-width: 5.2rem;
      min-height: 4.5rem;
      align-content: center;
      justify-items: center;
      gap: 0.4rem;
      padding: 0.45rem;
      border: 1px solid transparent;
      border-radius: 5px;
      background: transparent;
      color: var(--viewer-foreground);
      cursor: pointer;
      font: inherit;
      font-size: 0.75rem;
      text-align: center;
    }

    .file-open-command:hover,
    .about-index-command:hover {
      border-color: var(--viewer-ribbon-border);
      background: var(--viewer-surface-hover);
    }

    .file-open-command:focus-within,
    .about-index-command:focus-visible {
      outline: 2px solid var(--viewer-focus);
      outline-offset: -2px;
    }

    .file-open-command svg,
    .about-index-command svg {
      width: 1.35rem;
      height: 1.35rem;
    }

    .file-open-command input {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      opacity: 0;
      cursor: pointer;
    }

    .review-commands {
      display: flex;
      flex: 0 0 auto;
      grid-column: 1;
      align-items: flex-start;
      gap: 0.25rem;
      padding-right: 0.75rem;
      border-right: 1px solid var(--viewer-border);
    }

    .review-command {
      display: grid;
      min-width: 4.5rem;
      min-height: 4.5rem;
      align-content: center;
      justify-items: center;
      gap: 0.4rem;
      padding: 0.45rem;
      border: 1px solid transparent;
      border-radius: 5px;
      background: transparent;
      color: var(--viewer-foreground);
      cursor: pointer;
      font: inherit;
      font-size: 0.75rem;
    }

    .review-command[aria-pressed="true"] {
      border-color: var(--viewer-border);
    }

    .review-command svg {
      width: 1.35rem;
      height: 1.35rem;
    }

    .review-tool-panel {
      grid-column: 2;
      flex: 1 1 auto;
      min-width: 0;
      padding: 0.1rem 0.5rem;
    }

    .review-tool-panel[hidden] {
      display: none;
    }

    .properties-panel {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
      gap: 0.75rem 1rem;
      align-content: center;
      min-height: 4.5rem;
      margin: 0;
    }

    .property-item {
      min-width: 0;
    }

    .property-item dt {
      margin-bottom: 0.2rem;
      color: var(--viewer-muted);
      font-size: 0.7rem;
    }

    .property-item dd {
      margin: 0;
      color: var(--viewer-foreground);
      font-size: 0.85rem;
      overflow-wrap: anywhere;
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

    .search-label {
      display: block;
      margin: 0 0 0.25rem;
      color: var(--viewer-muted);
      font-size: 0.75rem;
      font-weight: 600;
    }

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

      .ribbon-titlebar {
        gap: 0.35rem;
        padding: 0.35rem 0.55rem;
      }

      .ribbon-app-name {
        font-size: 0.7rem;
      }

      .ribbon-branding {
        gap: 0.25rem;
      }

      .ribbon-theme-options {
        gap: 0.1rem;
      }

      .ribbon-theme-options .theme-radio {
        width: 1.55rem;
        height: 1.55rem;
      }

      .ribbon-content {
        grid-template-columns: minmax(0, 1fr);
        gap: 0.5rem;
      }

      .review-commands {
        grid-column: 1;
        width: 100%;
        padding: 0 0 0.4rem;
        border-right: 0;
        border-bottom: 1px solid var(--viewer-ribbon-border);
      }

      .review-tool-panel {
        grid-column: 1;
        padding: 0;
      }

      .properties-panel {
        grid-template-columns: repeat(2, minmax(0, 1fr));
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
      this.documentSizeBytes = file.size;
      this.documentSizeIsExact = true;
      this.fileError = "";
    } catch {
      this.fileError = `No se pudo leer “${file.name}”.`;
    } finally {
      input.value = "";
    }
  }

  private showExtensionIndex(): void {
    this.resetDocumentSearch();
    this.markdown = exampleMarkdown;
    this.documentName = "Índice de MD Studio";
    this.documentUrl = "";
    this.documentSizeBytes = getUtf8Size(exampleMarkdown);
    this.documentSizeIsExact = false;
    this.fileError = "";
  }

  private handleRibbonTabDoubleClick(tab: RibbonTab): void {
    if (this.activeRibbonTab !== tab) {
      this.activeRibbonTab = tab;
    }

    this.isRibbonExpanded = !this.isRibbonExpanded;
  }

  private handleRibbonTabKeydown(event: KeyboardEvent, tab: RibbonTab): void {
    const currentIndex = ribbonTabs.indexOf(tab);
    let nextIndex: number | undefined;

    switch (event.key) {
      case "ArrowRight":
        nextIndex = (currentIndex + 1) % ribbonTabs.length;
        break;
      case "ArrowLeft":
        nextIndex = (currentIndex - 1 + ribbonTabs.length) % ribbonTabs.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = ribbonTabs.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const nextTab = ribbonTabs[nextIndex];
    this.activeRibbonTab = nextTab;
    this.renderRoot.querySelector<HTMLButtonElement>(`#${nextTab}-tab`)?.focus();
  }

  private renderThemeOptions() {
    return html`
      <div class="theme-options ribbon-theme-options" role="radiogroup" aria-label="Tema de lectura">
        <label class="theme-radio" title="Sistema: seguir la apariencia del sistema operativo">
          <input
            type="radio"
            name="viewer-theme-mode"
            value="system"
            aria-label="Sistema"
            .checked=${this.themeMode === "system"}
            @change=${this.handleThemeChange}
          />
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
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
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l-1.42 1.42m11.3-11.3 1.42-1.42" />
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
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />
          </svg>
        </label>
      </div>
    `;
  }

  private navigateToHeading(event: MouseEvent, headingId: string): void {
    event.preventDefault();
    this.renderRoot
      .querySelector<HTMLElement>(`#${CSS.escape(headingId)}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  render() {
    const renderedDocument = markdownEngine.renderDocument(this.markdown);
    const renderedText = new DOMParser()
      .parseFromString(renderedDocument.html, "text/html")
      .body.textContent ?? "";
    const documentWordCount = countWords(renderedText);
    const documentCharacterCount = Array.from(renderedText).length;
    const displayDocumentName = getDisplayDocumentName(this.documentName, this.documentUrl);

    return html`
      ${this.themeError ? html`<p class="file-error" role="alert">${this.themeError}</p>` : ""}
      ${this.fileError ? html`<p class="file-error" role="alert">${this.fileError}</p>` : ""}
      <div class="viewer-toolbar">
        <div class="ribbon-titlebar">
          <div class="ribbon-document">
            <span class="document-name" title=${displayDocumentName}>${displayDocumentName}</span>
          </div>
          <div class="ribbon-branding">
            <span class="ribbon-app-name">MD Studio</span>
            ${this.renderThemeOptions()}
          </div>
        </div>
        <div class="ribbon-tabs">
          <div role="tablist" aria-label="Pestañas de herramientas" aria-orientation="horizontal">
            <button
              class="ribbon-tab"
              id="file-tab"
              type="button"
              role="tab"
              aria-selected=${String(this.activeRibbonTab === "file")}
              tabindex=${this.activeRibbonTab === "file" ? "0" : "-1"}
              aria-controls="file-ribbon-content"
              title="Doble clic para contraer o expandir la barra"
              @click=${() => {
                this.activeRibbonTab = "file";
              }}
              @dblclick=${() => this.handleRibbonTabDoubleClick("file")}
              @keydown=${(event: KeyboardEvent) => this.handleRibbonTabKeydown(event, "file")}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11l2 2h5.5A1.5 1.5 0 0 1 20 7.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z" />
                <path d="M4 9h16" />
              </svg>
              Archivo
            </button>
            <button
              class="ribbon-tab"
              id="review-tab"
              type="button"
              role="tab"
              aria-selected=${String(this.activeRibbonTab === "review")}
              tabindex=${this.activeRibbonTab === "review" ? "0" : "-1"}
              aria-controls="review-ribbon-content"
              title="Doble clic para contraer o expandir la barra"
              @click=${() => {
                this.activeRibbonTab = "review";
              }}
              @dblclick=${() => this.handleRibbonTabDoubleClick("review")}
              @keydown=${(event: KeyboardEvent) => this.handleRibbonTabKeydown(event, "review")}
            >Revisar</button>
            <button
              class="ribbon-tab about-tab"
              id="about-tab"
              type="button"
              role="tab"
              aria-selected=${String(this.activeRibbonTab === "about")}
              tabindex=${this.activeRibbonTab === "about" ? "0" : "-1"}
              aria-controls="about-ribbon-content"
              title="Doble clic para contraer o expandir la barra"
              @click=${() => {
                this.activeRibbonTab = "about";
              }}
              @dblclick=${() => this.handleRibbonTabDoubleClick("about")}
              @keydown=${(event: KeyboardEvent) => this.handleRibbonTabKeydown(event, "about")}
            >Acerca de</button>
          </div>
          <button
            class="ribbon-toggle"
            type="button"
            aria-controls="ribbon-panels"
            aria-expanded=${String(this.isRibbonExpanded)}
            aria-label=${this.isRibbonExpanded ? "Contraer barra de herramientas" : "Expandir barra de herramientas"}
            title=${this.isRibbonExpanded ? "Contraer barra de herramientas" : "Expandir barra de herramientas"}
            @click=${() => {
              this.isRibbonExpanded = !this.isRibbonExpanded;
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              ${this.isRibbonExpanded
                ? html`<path d="m6 15 6-6 6 6" />`
                : html`<path d="m6 9 6 6 6-6" />`}
            </svg>
          </button>
        </div>
        <div id="ribbon-panels" ?hidden=${!this.isRibbonExpanded}>
          <div
            id="file-ribbon-content"
            class="file-tab-content"
            role="tabpanel"
            aria-labelledby="file-tab"
            ?hidden=${this.activeRibbonTab !== "file"}
          >
            <label class="file-open-command">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11l2 2h5.5A1.5 1.5 0 0 1 20 7.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z" />
                <path d="M12 10v6m-3-3 3-3 3 3" />
              </svg>
              <span>Abrir archivo</span>
              <input
                type="file"
                accept=".md,.MD,.markdown,.MARKDOWN,text/markdown,text/plain"
                aria-label="Abrir archivo Markdown"
                @change=${this.handleFileSelect}
              />
            </label>
          </div>
          <div
            id="review-ribbon-content"
            class="ribbon-content"
            role="tabpanel"
            aria-labelledby="review-tab"
            ?hidden=${this.activeRibbonTab !== "review"}
          >
          <div class="review-commands" aria-label="Herramientas de revisión">
            <button
              class="review-command"
              type="button"
              aria-label="Buscar en el documento"
              aria-controls="review-search-panel"
              aria-pressed=${String(this.activeReviewTool === "search")}
              @click=${() => {
                this.activeReviewTool = this.activeReviewTool === "search" ? null : "search";
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                <circle cx="10.8" cy="10.8" r="6.8" />
                <path d="m16 16 5 5" />
              </svg>
              <span>Buscar</span>
            </button>
            <button
              class="review-command"
              type="button"
              aria-label="Propiedades del documento"
              aria-controls="review-properties-panel"
              aria-pressed=${String(this.activeReviewTool === "properties")}
              @click=${() => {
                this.activeReviewTool = this.activeReviewTool === "properties" ? null : "properties";
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H20v16H5.5A1.5 1.5 0 0 1 4 18.5z" />
                <path d="M4 18.5A1.5 1.5 0 0 1 5.5 17H20M8 8h8M8 11h6" />
              </svg>
              <span>Propiedades</span>
            </button>
          </div>
          <section
            id="review-search-panel"
            class="review-tool-panel"
            aria-label="Buscar en el documento"
            ?hidden=${this.activeReviewTool !== "search"}
          >
            <label class="search-label" for="review-search-input">Buscar</label>
            <div class="search-controls">
              <input
                id="review-search-input"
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
          <dl
            id="review-properties-panel"
            class="review-tool-panel properties-panel"
            aria-label="Propiedades del documento"
            ?hidden=${this.activeReviewTool !== "properties"}
          >
            <div class="property-item">
              <dt>Nombre</dt>
              <dd title=${displayDocumentName}>${displayDocumentName}</dd>
            </div>
            <div class="property-item">
              <dt>Tamaño</dt>
              <dd
                title=${this.documentSizeIsExact
                  ? "Tamaño exacto del archivo"
                  : "Tamaño estimado del texto Markdown disponible"}
              >${formatFileSize(this.documentSizeBytes)}${this.documentSizeIsExact ? "" : " (estimado)"}</dd>
            </div>
            <div class="property-item">
              <dt>Caracteres</dt>
              <dd>${documentCharacterCount.toLocaleString("es-CO")}</dd>
            </div>
            <div class="property-item">
              <dt>Palabras</dt>
              <dd>${documentWordCount.toLocaleString("es-CO")}</dd>
            </div>
          </dl>
          </div>
          <div
            id="about-ribbon-content"
            class="about-tab-content"
            role="tabpanel"
            aria-labelledby="about-tab"
            ?hidden=${this.activeRibbonTab !== "about"}
          >
            <button class="about-index-command" type="button" @click=${this.showExtensionIndex}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M5 3.5A1.5 1.5 0 0 1 6.5 2H19v18H6.5A1.5 1.5 0 0 1 5 18.5z" />
                <path d="M5 18.5A1.5 1.5 0 0 1 6.5 17H19M9 7h6m-6 3h6" />
              </svg>
              <span>Ver índice de la extensión</span>
            </button>
          </div>
        </div>
      </div>

      <div class="document-layout">
        <aside class="navigation-panel" aria-label="Navegación del documento">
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
