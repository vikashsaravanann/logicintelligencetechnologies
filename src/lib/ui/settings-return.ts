const KEY = "lit:settings-return";

/** Remembers the page from which the settings were opened, so that closing them leads back to it. */
export function rememberSettingsReturn() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(KEY, window.location.pathname + window.location.search);
  } catch {
    // Without storage the settings close to the page before, as usual.
  }
}

export const SETTINGS_RETURN_KEY = KEY;
