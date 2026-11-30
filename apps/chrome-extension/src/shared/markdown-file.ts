const unexpectedControlCharacters = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/;

export function decodeMarkdownFile(buffer: ArrayBuffer): string {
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

export function hasUnexpectedControlCharacters(markdown: string): boolean {
  return unexpectedControlCharacters.test(markdown);
}
