import { createAutosave } from "./autosave";

export type Revision = { content: string; revision: number };
export type SaveState = "Saved" | "Unsaved" | "Saving" | "Recovered draft" | "Save failed" | "Conflict";

export function createDraft(
  initial: Revision, key: string,
  save: (content: string, revision: number) => Promise<number>,
  replace: (content: string) => void, status: (value: SaveState) => void,
) {
  let current = initial;
  let pending: string | undefined;
  let saving = false;
  let blocked = false;
  let server = initial;
  const timer = createAutosave(() => { void flush(); });

  function remember(value: string) {
    try {
      localStorage.setItem(key, JSON.stringify({ content: value, revision: current.revision }));
    } catch { /* The editor can still send the change to Convex. */ }
  }

  function clear(value: string) {
    try {
      if (JSON.parse(localStorage.getItem(key) ?? "null")?.content === value) localStorage.removeItem(key);
    } catch { /* Private browsing may disable storage. */ }
  }

  function update(next: Revision) {
    if (next.revision >= server.revision) server = next;
    if (saving || server.revision <= current.revision) return;
    if (pending !== undefined && server.content !== pending) {
      blocked = true;
      status("Conflict");
      return;
    }
    if (pending !== undefined) clear(pending);
    pending = undefined;
    current = server;
    blocked = false;
    replace(current.content);
    status("Saved");
  }

  async function flush() {
    if (saving || pending === undefined || blocked) return;
    const content = pending;
    saving = true;
    status("Saving");
    try {
      const revision = await save(content, current.revision);
      current = { revision, content };
      if (pending === content) {
        clear(content);
        pending = undefined;
        status("Saved");
      }
    } catch {
      blocked = true;
      status("Save failed");
    } finally {
      saving = false;
      update(server);
      if (pending !== undefined && !blocked) void flush();
    }
  }

  try {
    const draft = JSON.parse(localStorage.getItem(key) ?? "null");
    if (typeof draft?.content === "string" && draft.content !== current.content) {
      pending = draft.content;
      blocked = true;
      replace(draft.content);
      status(draft.revision === initial.revision ? "Recovered draft" : "Conflict");
    } else if (draft?.content === initial.content) clear(initial.content);
  } catch { /* Leave invalid or inaccessible storage alone. */ }

  return {
    update,
    edit(value: string) {
      pending = value;
      remember(value);
      if (blocked) return;
      status(saving ? "Saving" : "Unsaved");
      timer.edit(value);
    },
    flush,
    useLocal() {
      if (!blocked || saving) return;
      current = server;
      blocked = false;
      void flush();
    },
    useRemote() {
      if (!blocked || saving) return;
      if (pending !== undefined) clear(pending);
      pending = undefined;
      current = server;
      blocked = false;
      replace(current.content);
      status("Saved");
    },
    close() { timer.flush(); },
  };
}
