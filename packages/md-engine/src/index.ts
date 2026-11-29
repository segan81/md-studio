import DOMPurify from "dompurify";
import MarkdownIt from "markdown-it";

export interface RenderOptions {
  sanitize?: boolean;
}

const parser = new MarkdownIt({
  html: false,
});

export class MarkdownEngine {
  render(markdown: string, options: RenderOptions = {}): string {
    const html = parser.render(markdown);

    return options.sanitize === false ? html : DOMPurify.sanitize(html);
  }
}
