import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";

const base = process.env.QA_BASE_URL || "http://127.0.0.1:5218";
const output = join(tmpdir(), "hly-nutrition-label-qa");
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
const errors = [], results = [];

try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 } });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base + "/");
    await page.locator("main h1").waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.locator(".heading button").first().click();
    await page.getByTestId("label-calories").waitFor();
    assert.ok(await page.locator(".hly-claim-list").count());
    await page.locator(".hly-mode-tabs .hly-mode-tab").nth(2).click();
    assert.ok(await page.locator(".nf-label-tabular").count());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    results.push({ width, passed: true });
    await context.close();
  }
  assert.deepEqual(errors, []);
  await writeFile(join(output, "result.json"), JSON.stringify({ base, results, errors }, null, 2));
  console.log(JSON.stringify({ passed: results.length, output }));
} finally {
  await browser.close();
}
