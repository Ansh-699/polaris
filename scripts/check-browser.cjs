const root = "http://localhost:3410";
const auth = process.env.BROWSER_AUTH === "1";
const button = (page, name) => page.getByRole("button", { name, exact: true });
const tab = (page, name) => page.getByRole("tab", { name, exact: true });
const edit = (page, name) => page.getByLabel("Edit " + name, { exact: true });

async function exercise(page) {
  const assert = await import("node:assert/strict");
  if (!auth) await page.addLocatorHandler(button(page, "Open guest playground"), el => el.click());
  await page.goto(root + "/play", { waitUntil: "domcontentloaded" });
  const preview = page.frameLocator('iframe[title="React preview"]');
  const collect = preview.getByRole("button", { name: /Collect a star/ });
  await collect.click();
  await button(page, "Viewport: Responsive").click();
  await page.getByLabel("Width (px)").fill("375");
  await page.getByLabel("Height (px)").fill("812");
  await button(page, "Apply").click();
  const size = () => collect.evaluate(() => [innerWidth, innerHeight]);
  assert.deepEqual(await size(), [375, 812]);
  await button(page, "Viewport: 375 × 812").click();
  await button(page, "Rotate").click();
  assert.deepEqual(await size(), [812, 375]);
  assert.match(await collect.textContent(), /1$/);
  console.log("Passed custom sizing and rotation without losing React state.");
  const source = edit(page, "App.jsx");
  await source.click();
  await page.keyboard.press("Control+a");
  await page.keyboard.insertText(`import React from "react";
console.log("Ready", { steps: 3 });
export default function App() {
  return <main><h1>Orion</h1><button onClick={() => console.warn("Check output")}>Test log</button></main>;
}`);
  await tab(page, "styles.css").click();
  await edit(page, "styles.css").click();
  await page.keyboard.press("Control+End");
  await page.keyboard.insertText("\nh1 { color: coral; }");
  const path = page.getByLabel("Learning path");
  await path.selectOption("TypeScript");
  await edit(page, "App.tsx").waitFor();
  const download = page.waitForEvent("download");
  await button(page, "Download ZIP").click();
  const zip = await download;
  assert.equal(zip.suggestedFilename(), "polaris-typescript.zip");
  assert.equal(await zip.failure(), null);
  await path.selectOption("React");
  await page.reload({ waitUntil: "domcontentloaded" });
  await source.click();
  await preview.getByRole("heading", { name: "Orion" }).waitFor();
  await button(page, "Console").click();
  const logs = page.getByRole("log", { name: "Console output" });
  await logs.getByText('Ready {"steps":3}').waitFor();
  await button(preview, "Test log").click();
  await logs.getByText("Check output").waitFor();
  await button(page, "Clear console").click();
  await logs.getByText(/Try/).waitFor();
  await button(page, "Check code").click();
  await page.getByText(/1 of 3 complete/).waitFor();
  assert.equal(await logs.getByRole("listitem").count(), 0);
  await tab(page, "styles.css").click();
  await edit(page, "styles.css").filter({ hasText: "coral" }).waitFor();
  console.log("Passed ZIP download, playground edits, lesson switch, reload, console and challenges.");
}

async function workspace(browser, owner) {
  if (!process.env.CLERK_SECRET_KEY?.startsWith("sk_test_") ||
      !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith("pk_test_")) {
    throw new Error("Authenticated checks require a Clerk development instance.");
  }
  const { createClerkClient } = await import("@clerk/backend");
  const { clerk, clerkSetup } = await import("@clerk/testing/playwright");
  const client = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
  await clerkSetup({ publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY });
  const users = [];
  async function signIn(page) {
    if (new URL(page.url()).origin !== root) throw new Error("Expected a local test page.");
    const emailAddress = "qa-" + crypto.randomUUID() + "+clerk_test@example.com";
    const user = await client.users.createUser({
      emailAddress: [emailAddress], skipPasswordRequirement: true, skipLegalChecks: true,
    });
    users.push(user.id);
    await clerk.signIn({ page, emailAddress });
  }
  try {
    await button(owner, "Sign in to save").click();
    await owner.waitForURL("**/play/save/*");
    await signIn(owner);
    await owner.locator("pre").filter({ hasText: "Orion" }).waitFor();
    await button(owner, "Save as project").click();
    await owner.waitForURL("**/projects/*");
    const app = edit(owner, "App.jsx");
    await app.filter({ hasText: "Orion" }).waitFor();
    await button(owner, "Run preview").waitFor();
    if (await owner.locator("iframe[title='Starter preview']").count()) throw new Error("Skipped preview consent");
    await button(owner, "Run preview").click();
    await owner.frameLocator("iframe[title='Starter preview'], iframe[title='Preview']").getByRole("heading", {name:"Orion"}).waitFor();
    console.log("Passed guest transfer and explicit preview consent.");

    await owner.keyboard.press("F1");
    await owner.getByPlaceholder("Find a command…").fill("History");
    await owner.getByRole("option", { name: "History and checkpoints" }).click();
    await owner.getByText(/^Project checkpoints/).click();
    await owner.getByLabel("Checkpoint name").fill("Before changes");
    await button(owner, "Save checkpoint").click();
    await button(owner, "Restore as copy").waitFor();

    await tab(owner, "Search").click();
    const query = owner.getByPlaceholder("Search file paths and code…");
    await query.fill("coral");
    await owner.getByRole("option").filter({ hasText: "coral" }).click();
    await edit(owner, "styles.css").filter({ hasText: "coral" }).waitFor();
    await owner.reload({ waitUntil: "domcontentloaded" });
    await edit(owner, "styles.css").waitFor();
    await owner.keyboard.press("Control+Shift+f");
    await query.fill("Orion");
    await button(owner, "Replace").click();
    await owner.getByLabel("Replace with").fill("Sirius");
    await button(owner, "Preview changes").click();
    await button(owner, "Apply to 1 file").click();
    await query.waitFor();
    console.log("Passed commands, search, tab recovery and replacement preview.");

    await tab(owner, "Access").click();
    await button(owner, "Create invitation").click();
    const invite = new URL(await owner.getByLabel("Editor invitation").inputValue());
    if (invite.origin !== root || !invite.pathname.startsWith("/join/")) throw new Error("Invalid invite address.");
    const peer = await browser.newPage();
    await peer.goto(invite.href, { waitUntil: "domcontentloaded" });
    await signIn(peer);
    await button(peer, "Accept invitation").click();
    await edit(peer, "App.jsx").filter({ hasText: "Sirius" }).waitFor();
    await button(peer, "Run preview").waitFor();
    owner.once("dialog", d => d.accept());
    await button(owner, "Revoke").click();
    await peer.getByText("Project unavailable").waitFor();
    await tab(owner, "History").click();
    await owner.getByText(/^Project checkpoints/).click();
    const original = owner.url();
    await button(owner, "Restore as copy").click();
    await owner.waitForURL(url => url.href !== original && url.pathname.startsWith("/projects/"));
    await app.filter({ hasText: "Orion" }).waitFor();
    console.log("Passed invite acceptance, revocation and checkpoint recovery in a new project.");
  } finally {
    await Promise.all(users.map(id => client.users.deleteUser(id)));
  }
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
  const line = error.stack?.match(/check-browser\.cjs:\d+/)?.[0];
  console.error("Browser check failed.", line, error.name, error.message.split("\n")[0].replace(/https?:\/\/\S+/g, "[URL]"));
  process.exitCode = 1;
});
