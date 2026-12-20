const root = "http://localhost:3410";
const auth = process.env.BROWSER_AUTH === "1";
const button = (page, name) => page.getByRole("button", { name, exact: true });
const tab = (page, name) => page.getByRole("tab", { name, exact: true });
const edit = (page, name) => page.getByLabel("Edit " + name, { exact: true });

async function exercise(page) {
  await page.goto(root + "/play", { waitUntil: "domcontentloaded" });
  const source = edit(page, "App.jsx");
  await source.click();
  await page.keyboard.press("Control+a");
  await page.keyboard.insertText('import React from "react";\nexport default function App() { return <h1>Orion</h1>; }');
  await tab(page, "styles.css").click();
  await edit(page, "styles.css").click();
  await page.keyboard.press("Control+End");
  await page.keyboard.insertText("\nh1 { color: coral; }");
  const path = page.getByLabel("Learning path");
  await path.selectOption("TypeScript");
  await edit(page, "App.tsx").waitFor();
  await path.selectOption("React");
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.frameLocator('iframe[title="React preview"]').getByRole("heading", { name: "Orion" }).waitFor();
  await button(page, "Check code").click();
  await page.getByText(/1 of 3 complete/).waitFor();
  await tab(page, "styles.css").click();
  await edit(page, "styles.css").filter({ hasText: "coral" }).waitFor();
  console.log("Passed playground edits, lesson switch, reload and challenge checks.");
}

async function main() {
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch(process.env.CHROME_BIN
    ? { executablePath: process.env.CHROME_BIN }
    : { channel: "chrome" });
  try {
    const page = await browser.newPage({ viewport: { width: 1380, height: 860 } });
    await exercise(page);
    if (auth) await workspace(browser, page);
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error("Browser check failed.", error.name, error.message.split("\n")[0].replace(/https?:\/\/\S+/g, "[URL]"));
  process.exitCode = 1;
});
