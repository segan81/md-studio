import { decodeMarkdownFile, hasUnexpectedControlCharacters } from "../shared/markdown-file";
import { getThemeMode, isThemeMode, saveThemeMode, type ThemeMode } from "../shared/theme";

interface MarkdownDocument {
  markdown: string;
  documentName: string;
  documentUrl?: string;
  documentSizeBytes?: number;
  documentSizeIsExact?: boolean;
}

interface CurrentTabDocument extends MarkdownDocument {
  contentType: string;
  documentUrl: string;
}

const status = document.querySelector<HTMLParagraphElement>("#status");
const actions = document.querySelector<HTMLDivElement>("#actions");
const buttons = [...document.querySelectorAll<HTMLButtonElement>("button")];
const fileInput = document.querySelector<HTMLInputElement>("#file-input");
const themeRadios = [...document.querySelectorAll<HTMLInputElement>('input[name="theme-mode"]')];
let selectedThemeMode: ThemeMode = "system";

function showError(message: string): void {
  if (status) {
    status.textContent = message;
    status.dataset.state = "error";
    status.hidden = false;
  }
}

async function showActions(message?: string): Promise<void> {
  if (actions) {
    actions.hidden = false;
  }

  if (message) {
    showError(message);
  } else if (status) {
    status.hidden = true;
    delete status.dataset.state;
  }

  try {
    selectedThemeMode = await getThemeMode();
    for (const radio of themeRadios) {
      radio.checked = radio.value === selectedThemeMode;
    }
    document.documentElement.dataset.theme = selectedThemeMode;
  } catch (error) {
    console.error("[MD Studio] No se pudo cargar la preferencia del tema.", error);
    showError("No se pudo cargar la preferencia del tema.");
  }
}

function setBusy(isBusy: boolean): void {
  for (const button of buttons) {
    button.disabled = isBusy;
  }
  for (const radio of themeRadios) {
    radio.disabled = isBusy;
  }
}

async function openViewer(document?: MarkdownDocument): Promise<void> {
  const key = crypto.randomUUID();
  const url = new URL(chrome.runtime.getURL("viewer.html"));

  if (document) {
    await chrome.storage.session.set({ [key]: document });
    url.searchParams.set("document", key);
  } else {
    url.searchParams.set("mode", "index");
  }

  try {
    await chrome.tabs.create({ url: url.toString() });
  } catch (error) {
    if (document) {
      await chrome.storage.session.remove(key);
    }
    throw error;
  }
}

async function readCurrentTab(): Promise<CurrentTabDocument | null> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (tab?.id === undefined) {
    throw new Error("No se encontró una pestaña activa.");
  }

  if (tab.url?.startsWith(chrome.runtime.getURL("viewer.html"))) {
    return null;
  }

  const [result] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const markdown = document.body?.innerText ?? document.documentElement.innerText;

      return {
        markdown,
        documentName: document.title || location.href,
        documentUrl: location.href,
        documentSizeBytes: new TextEncoder().encode(markdown).byteLength,
        documentSizeIsExact: false,
        contentType: document.contentType,
      };
    },
  });
  const page = result?.result;

  if (!page) {
    throw new Error("No se pudo leer el contenido de la pestaña actual.");
  }

  return page;
}

function isMarkdownDocument(page: CurrentTabDocument): boolean {
  return /^text\/(plain|markdown|x-markdown)(?:;|$)/i.test(page.contentType)
    && Boolean(page.markdown.trim());
}

async function compileCurrentTab(): Promise<void> {
  const page = await readCurrentTab();

  if (!page) {
    throw new Error("El documento ya está abierto en el Viewer de MD Studio.");
  }

  if (!/^text\/(plain|markdown|x-markdown)(?:;|$)/i.test(page.contentType)) {
    throw new Error("La pestaña actual no está mostrando un archivo Markdown como texto.");
  }

  if (!page.markdown.trim()) {
    throw new Error("La pestaña actual no contiene texto Markdown para compilar.");
  }

  await openViewer(page);
}

async function initializePopup(): Promise<void> {
  let page: CurrentTabDocument | null;

  try {
    page = await readCurrentTab();
  } catch (error) {
    console.info("[MD Studio] Se muestran las opciones; no se pudo leer la pestaña automáticamente.", error);
    await showActions("No se pudo leer automáticamente esta pestaña. Puedes seleccionar un archivo Markdown.");
    return;
  }

  if (!page) {
    await showActions();
    return;
  }

  if (!isMarkdownDocument(page)) {
    await showActions();
    return;
  }

  setBusy(true);
  try {
    await openViewer(page);
  } catch (error) {
    console.error("[MD Studio] No se pudo compilar la pestaña automáticamente.", error);
    await showActions("No se pudo abrir el Viewer con el Markdown de esta pestaña.");
  } finally {
    setBusy(false);
  }
}

document.querySelector("#open-index")?.addEventListener("click", async () => {
  setBusy(true);
  try {
    await openViewer();
  } catch (error) {
    console.error("[MD Studio] No se pudo abrir el índice.", error);
    showError("No se pudo abrir el índice de la extensión.");
  } finally {
    setBusy(false);
  }
});

document.querySelector("#compile-current")?.addEventListener("click", async () => {
  setBusy(true);
  try {
    await compileCurrentTab();
  } catch (error) {
    console.error("[MD Studio] No se pudo compilar la pestaña actual.", error);
    showError(error instanceof Error ? error.message : "No se pudo leer la pestaña actual.");
  } finally {
    setBusy(false);
  }
});

document.querySelector("#open-file")?.addEventListener("click", () => {
  fileInput?.click();
});

fileInput?.addEventListener("change", async () => {
  const file = fileInput.files?.[0];

  if (!file) {
    return;
  }

  setBusy(true);
  try {
    const markdown = decodeMarkdownFile(await file.arrayBuffer());

    if (hasUnexpectedControlCharacters(markdown)) {
      throw new Error(`El archivo “${file.name}” contiene caracteres de control y parece dañado.`);
    }

    await openViewer({
      markdown,
      documentName: file.name,
      documentSizeBytes: file.size,
      documentSizeIsExact: true,
    });
  } catch (error) {
    console.error("[MD Studio] No se pudo abrir el archivo Markdown.", error);
    showError(error instanceof Error ? error.message : `No se pudo leer “${file.name}”.`);
  } finally {
    fileInput.value = "";
    setBusy(false);
  }
});

for (const radio of themeRadios) {
  radio.addEventListener("change", async () => {
    if (!radio.checked) {
      return;
    }

    const mode = radio.value;
    if (!isThemeMode(mode)) {
      showError("Selecciona un tema válido.");
      radio.checked = false;
      const selectedRadio = themeRadios.find((item) => item.value === selectedThemeMode);
      if (selectedRadio) {
        selectedRadio.checked = true;
      }
      return;
    }

    for (const item of themeRadios) {
      item.disabled = true;
    }
    try {
      await saveThemeMode(mode);
      selectedThemeMode = mode;
      document.documentElement.dataset.theme = mode;
      if (status) {
        status.hidden = true;
        delete status.dataset.state;
      }
    } catch (error) {
      console.error("[MD Studio] No se pudo guardar la preferencia del tema.", error);
      radio.checked = false;
      const selectedRadio = themeRadios.find((item) => item.value === selectedThemeMode);
      if (selectedRadio) {
        selectedRadio.checked = true;
      }
      showError("No se pudo guardar la preferencia del tema.");
    } finally {
      for (const item of themeRadios) {
        item.disabled = false;
      }
    }
  });
}

void initializePopup();
