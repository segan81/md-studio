import DOMPurify from "dompurify";
import hljs from "highlight.js/lib/common";
import MarkdownIt from "markdown-it";

export interface RenderOptions {
  sanitize?: boolean;
}

const parser = new MarkdownIt({
  html: false,
  highlight(code, language) {
    if (!language || !hljs.getLanguage(language)) {
      return "";
    }

    try {
      return hljs.highlight(code, {
        language,
        ignoreIllegals: true,
      }).value;
    } catch {
      return "";
    }
  },
});

export class MarkdownEngine {
  render(markdown: string, options: RenderOptions = {}): string {
    const html = parser.render(markdown);

    return options.sanitize === false ? html : DOMPurify.sanitize(html);
  }
}
