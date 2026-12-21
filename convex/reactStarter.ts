export const reactStarter = {
  "package.json": JSON.stringify({
    name: "polaris-react",
    private: true,
    type: "module",
    scripts: { dev: "vite --host 0.0.0.0", build: "vite build" },
    dependencies: { react: "19.3.1", "react-dom": "19.3.1" },
    devDependencies: { vite: "6.4.6" },
  }, null, 2) + "\n",
  "index.html": `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>React on Polaris</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/main.jsx"></script>
  </body>
</html>
`,
  "main.jsx": `import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

createRoot(document.getElementById("root")).render(<App />);
`,
  "App.jsx": `import React, { useState } from "react";

export default function App() {
  const [stars, setStars] = useState(0);

  return (
    <main>
      <span className="star" aria-hidden="true">✦</span>
      <h1>Hello, React!</h1>
      <p>Edit <code>App.jsx</code> to change this page.</p>
      <button onClick={() => setStars(stars + 1)}>
        Collect a star · {stars}
      </button>
    </main>
  );
}
`,
  "styles.css": `body {
  margin: 0;
  display: grid;
  place-items: center;
  min-height: 100dvh;
  text-align: center;
  color: #f6f9ff;
  background: radial-gradient(ellipse at top, #173979, #070e20 72%);
  font-family: system-ui, sans-serif;
}

main { padding: 24px; }
.star { font-size: 4rem; text-shadow: 0 0 36px #6ddcff; }
h1 { margin: 0; letter-spacing: -0.05em; font-size: clamp(2rem, 7vw, 4rem); }
p { color: #b8c9e3; }
code { color: #83deff; }

button {
  margin-top: 16px;
  padding: 12px 22px;
  border: 0;
  border-radius: 10px;
  background: #b7ddff;
  color: #0a2148;
  font: 600 1rem system-ui;
  cursor: pointer;
}

button:hover { background: white; }
`,
};

export function playgroundFiles(app: string, css: string, typescript = false) {
  const source: Record<string, string> = { ...reactStarter, "App.jsx": app, "styles.css": css };
  if (typescript) {
    source["App.tsx"] = app;
    delete source["App.jsx"];
    source["main.jsx"] = source["main.jsx"].replace("./App.jsx", "./App.tsx");
  }
  return source;
}
