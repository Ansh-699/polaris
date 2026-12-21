export function sandboxDocument(app: string, css: string, lesson = "React", captureConsole = false) {
  const data = JSON.stringify({ app, css, lesson, captureConsole }).replaceAll("<", "\\u003c");
  return `<!doctype html>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'">
<style></style>
<div id="root"></div>
<script type="application/json" id="files">${data}</script>
<script src="/play-runtime.js"></script>`;
}
