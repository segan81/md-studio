export const themeStorageKey = "themeMode";

export type ThemeMode = "light" | "dark" | "system";

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === "light" || value === "dark" || value === "system";
}

export async function getThemeMode(): Promise<ThemeMode> {
  const stored = await chrome.storage.local.get(themeStorageKey);
  const value: unknown = stored[themeStorageKey];

  if (value === undefined) {
    return "system";
  }

  if (!isThemeMode(value)) {
    console.warn("[MD Studio] Preferencia de tema inválida; se usará el tema del sistema.");
    return "system";
  }

  return value;
}

export async function saveThemeMode(mode: ThemeMode): Promise<void> {
  await chrome.storage.local.set({ [themeStorageKey]: mode });
}
