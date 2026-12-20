export type PlayDraft = { key: string; app: string; css: string; typescript?: boolean };

export const guestKey = "polaris.play.guest";

export function readPlayDraft(storageKey: string) {
  try {
    const value = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
    if (typeof value?.app === "string" && typeof value.css === "string" &&
        typeof value.key === "string" && /^[a-f0-9-]{36}$/.test(value.key)) {
      return { key: value.key, app: value.app, css: value.css, typescript: value.typescript === true } as PlayDraft;
    }
  } catch { /* The playground still works if storage is disabled. */ }
}

export function rememberPlayDraft(storageKey: string, value: PlayDraft) {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(value));
    return true;
  } catch { return false; }
}

export function clearPlayDraft(storageKey: string, key: string) {
  // A save can finish after another edit. Never remove the newer revision.
  if (readPlayDraft(storageKey)?.key === key) sessionStorage.removeItem(storageKey);
}
