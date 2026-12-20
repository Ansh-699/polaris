import { reactStarter } from "./reactStarter";

const manifest = JSON.parse(reactStarter["package.json"]);
function packageJson(name: string, extra = {}) {
  return JSON.stringify({
    ...manifest, name, devDependencies: { ...manifest.devDependencies, ...extra },
  }, null, 2) + "\n";
}
const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>First light</title>
    <link href="/styles.css" rel="stylesheet">
  </head>
  <body>
    <main>
      <h1>First light</h1>
      <p>Edit index.html to change this page.</p>
      <button>Change the sky</button>
    </main>
    <script type="module" src="/main.js"></script>
  </body>
</html>
`;

export const templates = {
  react: reactStarter,
  typescript: {
    "index.html": reactStarter["index.html"].replace("main.jsx", "main.tsx"),
    "main.tsx": reactStarter["main.jsx"].replace("./App.jsx", "./App").replace('("root")', '("root")!'),
    "App.tsx": reactStarter["App.jsx"].replace("App.jsx", "App.tsx").replace("useState(0)", "useState<number>(0)"),
    "styles.css": reactStarter["styles.css"],
    "package.json": packageJson("polaris-ts", { typescript: "^5.9.3", "@types/react": "^19", "@types/react-dom": "^19" }),
    "tsconfig.json": JSON.stringify({ compilerOptions: {
      target: "ES2022", module: "ESNext", moduleResolution: "bundler", jsx: "react-jsx", strict: true, noEmit: true
    } }, null, 2),
  },
  tailwind: {
    ...reactStarter,
    "package.json": packageJson("polaris-tailwind", { tailwindcss: "3.4.17", postcss: "^8.5.6" }),
    "postcss.config.js": 'export default { plugins: { tailwindcss: { content: ["./*.{html,jsx}"] } } };\n',
    "styles.css": "@tailwind base;\n@tailwind components;\n@tailwind utilities;\n",
    "App.jsx": reactStarter["App.jsx"]
      .replace("<main>", '<main className="min-h-screen grid place-content-center gap-4 bg-slate-950 text-center text-sky-50">')
      .replace('className="star"', 'className="text-sky-300 text-6xl"')
      .replace("<h1>", '<h1 className="text-5xl font-semibold">')
      .replace("<button ", '<button className="rounded-lg bg-sky-200 p-3 text-slate-950 hover:bg-white" '),
  },
  html: {
    "index.html": html,
    "styles.css": reactStarter["styles.css"],
    "main.js": `document.querySelector("button").onclick = () => {
  document.body.style.background = "hsl(" + Math.random() * 360 + " 55% 20%)";
};\n`,
    "package.json": JSON.stringify({ name: "first-light", private: true, scripts: manifest.scripts, devDependencies: manifest.devDependencies }, null, 2),
  },
  node: {
    "package.json": JSON.stringify({ name: "polaris-node", private: true, type: "module", scripts: { dev: "node server.js" } }, null, 2),
    "server.js": `import { createServer } from "node:http";

createServer((request, response) => {
  response.setHeader("Content-Type", "application/json");
  response.end(JSON.stringify({ message: "Hello from Polaris", path: request.url }));
}).listen(3000, "0.0.0.0");
`,
  },
} satisfies Record<string, Record<string, string>>;
