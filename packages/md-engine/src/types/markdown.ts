export type MarkdownNode =
  | MarkdownHeading
  | MarkdownParagraph
  | MarkdownList
  | MarkdownListItem
  | MarkdownCodeBlock
  | MarkdownBlockquote;

export interface MarkdownDocument {
  children: MarkdownNode[];
}

export interface MarkdownHeading {
  type: "heading";
  level: 1 | 2 | 3;
  content: string;
}

export interface MarkdownParagraph {
  type: "paragraph";
  content: string;
}

export interface MarkdownList {
  type: "list";
  ordered: boolean;
  items: MarkdownListItem[];
}

export interface MarkdownListItem {
  type: "list-item";
  content: string;
}

export interface MarkdownCodeBlock {
  type: "code-block";
  language?: string;
  content: string;
}

export interface MarkdownBlockquote {
  type: "blockquote";
  content: string;
}