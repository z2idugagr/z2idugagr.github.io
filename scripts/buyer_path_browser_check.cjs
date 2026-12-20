/* Regression QA: synthetic data and isolated network only. */
const assert = require("node:assert/strict");
const { chromium } = require(process.env.DOT_QA_PLAYWRIGHT);
const base = "http://127.0.0.1:8147";
(async () => {
 const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true, args: ["--disable-dev-shm-usage", "--disable-external-intent-requests"] });
 try {
  for (const width of [390, 1440]) {
   const context = await browser.newContext({ viewport: { width, height: 900 } });
   await context.route("**/*", route => route.request().url().startsWith(base + "/") ? route.continue() : route.abort());
   await context.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }));
   const page = await context.newPage();
   const inside = async locator => {
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox();
    assert(box && box.width > 0 && box.x >= -1 && box.x + box.width <= width + 1, "control fits viewport");
   };
   for (const [url, button] of [["/pricing/", "Open email with my inquiry"], ["/enterprise-pilot/", "Email this pilot brief"]]) {
    await page.goto(base + url, { waitUntil: "domcontentloaded" });
    const text = "Synthetic QA only: test 繁中 & ampersand?";
    await page.locator("#brief").fill(text);
    if (url.includes("enterprise-pilot")) {
     await page.locator("#words").fill("100");
     await page.locator("#videos").fill("2");
     assert.match(await page.locator("#total").innerText(), /US\$118\.00 to US\$188\.00/);
    }
    assert.equal(await page.locator("#quote-draft").isVisible(), false);
    const submit = page.getByRole("button", { name: button });
    await inside(submit);
    await submit.click();
    await page.locator("#quote-draft").waitFor({ state: "visible" });
    const draft = await page.locator("#quote-draft-copy").inputValue();
    assert(draft.includes("To: hello@hankloc.com") && draft.includes(text));
    assert(decodeURIComponent(await page.locator("#quote-draft-link").getAttribute("href")).includes(text));
    const copy = page.getByRole("button", { name: "Copy email draft" });
    await inside(copy); await copy.click();
    assert.match(await page.locator("#quote-copy-status").innerText(), /Draft selected/);
    assert.equal(await page.locator("#quote-draft-copy").evaluate(e => e.selectionEnd - e.selectionStart), draft.length);
    await page.locator("#brief").fill("New synthetic draft");
    assert.equal(await page.locator("#quote-draft").isVisible(), false);
    console.log("PASS", width, url, "draft, copy fallback, stale-state reset, estimate");
   }
   for (const [url, selector] of [
    ["/en/steam-store-tc-pack/", 'a[href^="mailto:hello@hankloc.com?subject=Steam%20Taiwan%20Traditional%20Chinese%20pack%20inquiry"]'],
    ["/blog/translation-pricing/", 'a[href="/quote/"]'],
    ["/blog/youtube-english-subtitles-guide/", 'a[href="https://hankloc.com/try/#subtitle-check"]']
   ]) {
    await page.goto(base + url, { waitUntil: "domcontentloaded" });
    await inside(page.locator(selector).first());
    if (url.includes("steam-store")) assert.equal(await page.locator('a[href*="tasker.com.tw"]').count(), 0);
    console.log("PASS", width, url, "visible conversion link");
   }
   await page.goto(base + "/enterprise-pilot/", { waitUntil: "domcontentloaded" });
   await inside(page.getByRole("link", { name: "Full trial terms" }));
   assert.match(await page.locator("main").innerText(), /credited in full toward the first formal order/);
   await inside(page.getByRole("link", { name: "Read the sample report" }));
   await inside(page.getByRole("link", { name: "Agency and monthly support" }));
   await page.goto(base + "/white-label/", { waitUntil: "domcontentloaded" });
   await inside(page.getByRole("link", { name: "US$30 paid pilot" }));
   await inside(page.getByRole("link", { name: "US$30 付費試單" }));
   assert.match(await page.locator("body").innerText(), /試剪 1 支（60 秒內/);
   assert.match(await page.locator("body").innerText(), /30 天內下首筆正式訂單/);
   console.log("PASS", width, "published trial credit, sample and agency buyer links");
   await context.close();
  }
 } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
