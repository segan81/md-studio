import { MarkdownEngine } from "@md-studio/md-engine";
import { LitElement, css, html } from "lit";
import { customElement } from "lit/decorators.js";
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

@customElement("md-viewer")
export class ViewerApp extends LitElement {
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

  render() {
    const renderedMarkdown = markdownEngine.render(exampleMarkdown);

    return html`<article>${unsafeHTML(renderedMarkdown)}</article>`;
  }
}
