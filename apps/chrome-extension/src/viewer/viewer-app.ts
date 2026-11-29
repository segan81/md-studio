import { MarkdownEngine } from "@md-studio/md-engine";
import { LitElement, css, html } from "lit";
import { customElement, state } from "lit/decorators.js";
import { unsafeHTML } from "lit/directives/unsafe-html.js";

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

const unexpectedControlCharacters = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/;

function decodeMarkdownFile(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);

  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder("utf-16le").decode(bytes.subarray(2));
  }

  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder("utf-16be").decode(bytes.subarray(2));
  }

  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

@customElement("md-viewer")
export class ViewerApp extends LitElement {
  @state()
  private markdown = exampleMarkdown;

  @state()
  private documentName = "Muestra incluida";

  @state()
  private fileError = "";

  static styles = css`
    :host {
      display: block;
      min-height: 100vh;
      box-sizing: border-box;
      padding: 2rem;
      background: #202124;
      color: #e8eaed;
      font-family: Inter, "Segoe UI", Roboto, sans-serif;
    }

    .viewer-toolbar,
    .file-error {
      max-width: 860px;
      margin: 0 auto 1rem;
    }

    .viewer-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }

    .document-name {
      overflow: hidden;
      color: #bdc1c6;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .open-file-button {
      position: relative;
      display: inline-flex;
      flex: 0 0 auto;
      align-items: center;
      min-height: 2.5rem;
      box-sizing: border-box;
      padding: 0 0.9rem;
      border: 1px solid #5f6368;
      border-radius: 6px;
      background: #303134;
      color: #e8eaed;
      cursor: pointer;
      font: inherit;
    }

    .open-file-button:hover {
      background: #3c4043;
    }

    .open-file-button:focus-within {
      outline: 2px solid #8ab4f8;
      outline-offset: 2px;
    }

    .open-file-button input {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      opacity: 0;
      cursor: pointer;
    }

    .file-error {
      color: #ff8a80;
    }

    article {
      max-width: 860px;
      margin: 0 auto;
      line-height: 1.65;
    }

    article h1,
    article h2,
    article h3 {
      color: #fff;
      line-height: 1.25;
    }

    article a {
      color: #8ab4f8;
    }

    article code {
      padding: 0.15rem 0.35rem;
      border-radius: 4px;
      background: #303134;
      font-family: Consolas, monospace;
    }

    article pre {
      overflow-x: auto;
      padding: 1rem;
      border-radius: 8px;
      background: #303134;
    }

    article pre code {
      padding: 0;
      background: transparent;
    }


    article .hljs-comment,
    article .hljs-quote {
      color: #8b949e;
      font-style: italic;
    }

    article .hljs-keyword,
    article .hljs-selector-tag,
    article .hljs-literal {
      color: #ff7b72;
    }

    article .hljs-string,
    article .hljs-doctag,
    article .hljs-regexp {
      color: #a5d6ff;
    }

    article .hljs-number,
    article .hljs-attr,
    article .hljs-attribute,
    article .hljs-variable {
      color: #79c0ff;
    }

    article .hljs-title,
    article .hljs-title.function_,
    article .hljs-built_in,
    article .hljs-type {
      color: #d2a8ff;
    }
    article blockquote {
      margin-left: 0;
      padding-left: 1rem;
      border-left: 3px solid #8ab4f8;
      color: #bdc1c6;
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

      if (unexpectedControlCharacters.test(markdown)) {
        this.fileError = `No se pudo abrir “${file.name}”: el archivo contiene caracteres de control y parece dañado.`;
        return;
      }

      this.markdown = markdown;
      this.documentName = file.name;
      this.fileError = "";
    } catch {
      this.fileError = `No se pudo leer “${file.name}”.`;
    } finally {
      input.value = "";
    }
  }

  render() {
    const renderedMarkdown = markdownEngine.render(this.markdown);

    return html`
      <div class="viewer-toolbar">
        <span class="document-name" title=${this.documentName}>${this.documentName}</span>
        <label class="open-file-button">
          Abrir archivo Markdown
          <input
            type="file"
            accept=".md,.MD,.markdown,.MARKDOWN,text/markdown,text/plain"
            aria-label="Abrir documento Markdown"
            @change=${this.handleFileSelect}
          />
        </label>
      </div>
      ${this.fileError ? html`<p class="file-error" role="alert">${this.fileError}</p>` : ""}
      <article>${unsafeHTML(renderedMarkdown)}</article>
    `;
  }
}
