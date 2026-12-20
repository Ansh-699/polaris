export function diagnosticLinks(output: string, paths: Set<string>, workdir: string) {
  // Strip terminal formatting before matching file:line:column and TypeScript file(line,column).
  const text = output.replaceAll(/\u001b\[[0-9;?]*[a-zA-Z]/g, "").replaceAll(/\r\n?/g, "\n");
  const pattern = /(?<![\w./:-])(?:file:\/\/)?([\w@.$+/-]{1,500})(?::([1-9]\d{0,6})(?::([1-9]\d{0,6}))?|\(([1-9]\d{0,6}),(\d{1,7})\))(?!\d)/g;
  const links = [];
  for (const match of text.matchAll(pattern)) {
    const raw = match[1];
    const path = workdir && raw.startsWith(workdir + "/") ? raw.slice(workdir.length + 1) : raw.replace(/^\.\//, "");
    if (!paths.has(path)) continue;
    const line = Number(match[2] ?? match[4]);
    const column = Number(match[3] ?? match[5]) || 1;
    links.push({ path, line, column, index: match.index, label: match[0] });
  }
  return { text, links };
}
