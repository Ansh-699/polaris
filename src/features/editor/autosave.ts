export function createAutosave(save: (content: string) => void) {
  let timer: ReturnType<typeof setTimeout>;
  let pending: string | undefined;

  function flush() {
    if (pending === undefined) return;
    clearTimeout(timer);
    const content = pending;
    pending = undefined;
    save(content);
  }

  function edit(content: string) {
    clearTimeout(timer);
    pending = content;
    timer = setTimeout(flush, 1500);
  }

  return { edit, flush };
}
