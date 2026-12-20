import { reactStarter } from "../../../convex/reactStarter";

const css = reactStarter["styles.css"];
export const lessons = {
  React: {
    app: reactStarter["App.jsx"],
    css,
    challenges: [
      ["Make it yours", "Replace “Hello, React!” with your own heading in App.jsx.", "Change the text between <h1> and </h1>."],
      ["Double the stars", "Make each click add two stars to the counter.", "Change setStars(stars + 1) to setStars(stars + 2)."],
      ["Start over", "Add a Reset button that brings the count back to zero.", "After </button>, add <button onClick={() => setStars(0)}>Reset</button>."],
    ],
  },
  JavaScript: {
    app: `import React from "react";

const stars = ["vega", "sun", "polaris", "rigel"];
const visible = stars;

export default function App() {
  return (
    <main>
      <h1>Star chart</h1>
      <ol>
        {visible.map(star => <li key={star}>{star}</li>)}
      </ol>
    </main>
  );
}
`,
    css: css + "\nli { padding: 8px; text-align: left; }\n",
    challenges: [
      ["Filter a list", "Filter out names with fewer than four letters.", "Start with stars.filter(star => star.length >= 4)"],
      ["Transform each name", "Display every remaining name in uppercase.", "Chain .map(star => star.toUpperCase()) after filter."],
      ["Sort the chart", "Sort the remaining stars alphabetically.", "Finish the chain with .sort()"],
    ],
  },
  TypeScript: {
    app: `import React from "react";

type Flight = { distance: number; speed: number };

const trip: Flight = { distance: 1200, speed: 300 };

function hours(flight: Flight) {
  return 0;
}

export default function App() {
  return (
    <main>
      <h1>Flight time</h1>
      <p><output>{hours(trip)}</output> hours</p>
    </main>
  );
}
`,
    css,
    challenges: [
      ["Type the result", "Give hours an explicit numeric return type. The preview strips types without type-checking.", "function hours(flight: Flight): number {"],
      ["Read typed fields", "Return travel time using distance divided by speed.", "return flight.distance / flight.speed;"],
      ["Add a delay", "Add a numeric delay to Flight. Set it to 2 on trip and include it in the result.", "Add delay: number to the type, delay: 2 to trip and + flight.delay to the return expression."],
    ],
  },
  Tailwind: {
    app: `import React from "react";

// The lesson utilities are included in styles.css.
export default function App() {
  return (
    <main>
      <article className="">
        <h1>Vega</h1>
        <span>25 light years away</span>
      </article>
    </main>
  );
}
`,
    css: css + `
/* Offline lesson utilities compiled with Tailwind CSS v4.1.18 | MIT License | https://tailwindcss.com */
.grid { display: grid; }
.gap-4 { gap: calc(0.25rem * 4); }
.rounded-lg { border-radius: 0.5rem; }
.bg-sky-200 { background-color: oklch(90.1% 0.058 230.902); }
.p-4 { padding: calc(0.25rem * 4); }
.text-slate-950 { color: oklch(12.9% 0.042 264.695); }
`,
    challenges: [
      ["Set the layout", "Use the included Tailwind utilities to stack the article content with a gap.", 'Set className="grid gap-4" on the article.'],
      ["Make space", "Give the article a padded interior and rounded corners.", "Add p-4 rounded-lg to the same className."],
      ["Add contrast", "Give the article a sky background and dark text.", "Add bg-sky-200 text-slate-950 to the same className."],
    ],
  },
} as const;

export type Lesson = keyof typeof lessons;
export const paths = Object.keys(lessons) as Lesson[];
