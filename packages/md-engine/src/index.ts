import DOMPurify from "dompurify";
import hljs from "highlight.js/lib/common";
import MarkdownIt from "markdown-it";

export interface RenderOptions {
  sanitize?: boolean;
}

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface DocumentHeading {
  id: string;
  level: HeadingLevel;
  text: string;
}

export interface RenderedDocument {
  html: string;
  headings: DocumentHeading[];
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

const headingLevels: Record<string, HeadingLevel> = {
  h1: 1,
  h2: 2,
  h3: 3,
  h4: 4,
  h5: 5,
  h6: 6,
};

function createHeadingSlug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")
    || "heading";
}

export class MarkdownEngine {
  render(markdown: string, options: RenderOptions = {}): string {
    return this.renderDocument(markdown, options).html;
  }

  renderDocument(markdown: string, options: RenderOptions = {}): RenderedDocument {
    const tokens = parser.parse(markdown, {});
    const headings: DocumentHeading[] = [];
    const usedIds = new Set<string>();

    for (let index = 0; index < tokens.length; index += 1) {
      const headingToken = tokens[index];
      const inlineToken = tokens[index + 1];

      if (headingToken.type !== "heading_open" || inlineToken?.type !== "inline") {
        continue;
      }

      const level = headingLevels[headingToken.tag];

      if (!level) {
        continue;
      }

      const text = (inlineToken.children ?? [])
        .map((child) => {
          if (child.type === "text" || child.type === "code_inline" || child.type === "html_inline") {
            return child.content;
          }

          if (child.type === "image") {
            const imageText = (child.children ?? [])
              .map((imageChild) => imageChild.content)
              .join("");

            return imageText || child.attrGet("alt") || "";
          }

          if (child.type === "softbreak" || child.type === "hardbreak") {
            return " ";
          }

          return "";
        })
        .join("")
        .replace(/\s+/gu, " ")
        .trim();

      if (!text) {
        continue;
      }

      const baseId = createHeadingSlug(text);
      let id = baseId;
      let suffix = 1;

      while (usedIds.has(id)) {
        id = `${baseId}-${suffix}`;
        suffix += 1;
      }

      usedIds.add(id);
      headingToken.attrSet("id", id);
      headings.push({ id, level, text });
    }

    const renderedHtml = parser.renderer.render(tokens, parser.options, {});
    const html = options.sanitize === false
      ? renderedHtml
      : DOMPurify.sanitize(renderedHtml);

    return { html, headings };
  }
}
