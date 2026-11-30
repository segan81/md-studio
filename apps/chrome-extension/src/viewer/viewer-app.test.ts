import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ViewerApp } from "./viewer-app";

const markdown = `# Search fixture

First **Alpha** Beta.

alpha beta.

Literal a+b.

Needle needle.`;

const fixtureDocuments: Record<string, {
  markdown: string;
  documentName: string;
}> = {
  fixture: {
    markdown,
    documentName: "fixture.md",
  },
};

function getViewer(): ViewerApp {
  const viewer = document.createElement("md-viewer") as ViewerApp;
  document.body.append(viewer);
  return viewer;
}

function requireElement<T extends Element>(
  root: ParentNode,
  selector: string,
): T {
  const element = root.querySelector<T>(selector);

  if (!element) {
    throw new Error(`Expected element matching selector: ${selector}`);
  }

  return element;
}

function getShadowRoot(viewer: ViewerApp): ShadowRoot {
  if (!viewer.shadowRoot) {
    throw new Error("Expected the Viewer to have a shadow root");
  }

  return viewer.shadowRoot;
}

async function settle(viewer: ViewerApp): Promise<void> {
  for (let i = 0; i < 5; i += 1) {
    await Promise.resolve();
    await viewer.updateComplete;
  }
}

async function openSearch(viewer: ViewerApp): Promise<HTMLInputElement> {
  requireElement<HTMLButtonElement>(
    getShadowRoot(viewer),
    'button[aria-label="Buscar en el documento"]',
  ).click();
  await settle(viewer);
  return requireElement<HTMLInputElement>(getShadowRoot(viewer), "#review-search-input");
}

async function enterSearch(viewer: ViewerApp, query: string): Promise<HTMLInputElement> {
  const input = requireElement<HTMLInputElement>(getShadowRoot(viewer), "#review-search-input");
  input.value = query;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await settle(viewer);
  return input;
}

function getSearchStatus(viewer: ViewerApp): string {
  return requireElement<HTMLElement>(getShadowRoot(viewer), ".search-status").textContent?.trim() ?? "";
}

beforeEach(() => {
  vi.stubGlobal("chrome", {
    storage: {
      onChanged: {
        addListener: vi.fn(),
        removeListener: vi.fn(),
      },
      local: {
        get: vi.fn().mockResolvedValue({}),
        set: vi.fn().mockResolvedValue(undefined),
      },
      session: {
        get: vi.fn(async (key: string) => ({ [key]: fixtureDocuments[key] })),
        remove: vi.fn().mockResolvedValue(undefined),
      },
    },
  });

  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn(() => ({
      matches: false,
      media: "(max-width: 900px)",
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn(),
  });
  window.history.replaceState({}, "", "/?document=fixture");
});

afterEach(() => {
  document.body.replaceChildren();
  window.history.replaceState({}, "", "/");
  vi.unstubAllGlobals();
});

describe("Viewer document search", () => {
  it("matches case-insensitively with normalized spaces across formatted text", async () => {
    const viewer = getViewer();
    await settle(viewer);
    const input = await openSearch(viewer);
    await enterSearch(viewer, " alpha   beta ");

    expect(input.value).toBe(" alpha   beta ");
    const status = requireElement<HTMLElement>(getShadowRoot(viewer), ".search-status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.getAttribute("aria-atomic")).toBe("true");
    expect(getSearchStatus(viewer)).toBe("1 de 2 coincidencias");
    expect(getShadowRoot(viewer).querySelectorAll('mark[data-search-match="0"]')).toHaveLength(2);
    expect(getShadowRoot(viewer).querySelectorAll('mark[data-search-match="1"]')).toHaveLength(1);
  });

  it("treats regular-expression characters as literal search text", async () => {
    const viewer = getViewer();
    await settle(viewer);
    await openSearch(viewer);
    await enterSearch(viewer, "a+b");

    expect(getSearchStatus(viewer)).toBe("1 de 1 coincidencias");
  });

  it("wraps previous and next navigation and announces the active match", async () => {
    const viewer = getViewer();
    await settle(viewer);
    const input = await openSearch(viewer);
    await enterSearch(viewer, "needle");

    requireElement<HTMLButtonElement>(
      getShadowRoot(viewer),
      'button[aria-label="Coincidencia anterior"]',
    ).click();
    await settle(viewer);

    expect(getSearchStatus(viewer)).toBe("2 de 2 coincidencias");
    expect(getShadowRoot(viewer).querySelector('mark[data-search-match="1"]')?.classList
      .contains("search-match-active")).toBe(true);

    requireElement<HTMLButtonElement>(
      getShadowRoot(viewer),
      'button[aria-label="Coincidencia siguiente"]',
    ).click();
    await settle(viewer);

    expect(getSearchStatus(viewer)).toBe("1 de 2 coincidencias");

    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await settle(viewer);
    expect(getSearchStatus(viewer)).toBe("2 de 2 coincidencias");

    input.dispatchEvent(new KeyboardEvent("keydown", {
      key: "Enter",
      shiftKey: true,
      bubbles: true,
    }));
    await settle(viewer);
    expect(getSearchStatus(viewer)).toBe("1 de 2 coincidencias");
  });

  it("reports no results and clears query and highlights on Escape", async () => {
    const viewer = getViewer();
    await settle(viewer);
    const input = await openSearch(viewer);
    await enterSearch(viewer, "not present");

    expect(getSearchStatus(viewer)).toBe("Sin coincidencias");
    expect(getShadowRoot(viewer).querySelectorAll("mark[data-search-match]")).toHaveLength(0);

    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle(viewer);

    expect(input.value).toBe("");
    expect(getShadowRoot(viewer).querySelectorAll("mark[data-search-match]")).toHaveLength(0);
    expect(getSearchStatus(viewer)).toBe("Busca texto en el documento");
  });

  it("clears the query and highlights with the clear button", async () => {
    const viewer = getViewer();
    await settle(viewer);
    const input = await openSearch(viewer);
    await enterSearch(viewer, "needle");

    requireElement<HTMLButtonElement>(
    getShadowRoot(viewer),
    'button[aria-label="Limpiar búsqueda"]',
    ).click();
    await settle(viewer);

    expect(input.value).toBe("");
    expect(getShadowRoot(viewer).querySelectorAll("mark[data-search-match]")).toHaveLength(0);
    expect(getSearchStatus(viewer)).toBe("Busca texto en el documento");
  });

  it("resets search when a different local Markdown file is opened", async () => {
    const viewer = getViewer();
    await settle(viewer);
    const searchInput = await openSearch(viewer);
    await enterSearch(viewer, "alpha");

    requireElement<HTMLButtonElement>(getShadowRoot(viewer), "#file-tab").click();
    await settle(viewer);
    const fileInput = requireElement<HTMLInputElement>(
      getShadowRoot(viewer),
      'input[aria-label="Abrir archivo Markdown"]',
    );
    const nextDocument = "# New document\n\nFresh content.";
    const file = new File([], "new.md", { type: "text/markdown" });
    Object.defineProperty(file, "arrayBuffer", {
      value: async () => new TextEncoder().encode(nextDocument).buffer,
    });
    Object.defineProperty(fileInput, "files", { configurable: true, value: [file] });
    fileInput.dispatchEvent(new Event("change", { bubbles: true }));
    await settle(viewer);

    requireElement<HTMLButtonElement>(getShadowRoot(viewer), "#review-tab").click();
    await settle(viewer);

    expect(searchInput.value).toBe("");
    expect(getShadowRoot(viewer).querySelectorAll("mark[data-search-match]")).toHaveLength(0);
    expect(getSearchStatus(viewer)).toBe("Busca texto en el documento");
    expect(requireElement<HTMLButtonElement>(
      getShadowRoot(viewer),
      'button[aria-label="Coincidencia anterior"]',
    ).disabled).toBe(true);
    expect(requireElement<HTMLElement>(getShadowRoot(viewer), ".document-content").textContent)
      .toContain("Fresh content.");
  });
});

describe("Viewer ribbon keyboard access", () => {
  it("uses arrow keys, Home and End with a single tab stop", async () => {
    const viewer = getViewer();
    await settle(viewer);
    const reviewTab = requireElement<HTMLButtonElement>(getShadowRoot(viewer), "#review-tab");
    expect(reviewTab.getAttribute("aria-controls")).toBe("review-ribbon-content");
    reviewTab.focus();
    reviewTab.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await settle(viewer);

    const aboutTab = requireElement<HTMLButtonElement>(getShadowRoot(viewer), "#about-tab");
    expect(aboutTab.getAttribute("aria-selected")).toBe("true");
    expect(aboutTab.tabIndex).toBe(0);
    expect(reviewTab.tabIndex).toBe(-1);
    expect(getShadowRoot(viewer).activeElement).toBe(aboutTab);

    aboutTab.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
    await settle(viewer);
    const fileTab = requireElement<HTMLButtonElement>(getShadowRoot(viewer), "#file-tab");
    expect(fileTab.getAttribute("aria-selected")).toBe("true");
    expect(getShadowRoot(viewer).activeElement).toBe(fileTab);

    fileTab.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true }));
    await settle(viewer);
    expect(aboutTab.getAttribute("aria-selected")).toBe("true");
    expect(getShadowRoot(viewer).querySelectorAll('[role="tab"][tabindex="0"]')).toHaveLength(1);

    aboutTab.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    await settle(viewer);
    expect(fileTab.getAttribute("aria-selected")).toBe("true");
    fileTab.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
    await settle(viewer);
    expect(aboutTab.getAttribute("aria-selected")).toBe("true");
  });
});
