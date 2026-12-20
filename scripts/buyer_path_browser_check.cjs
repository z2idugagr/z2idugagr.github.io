/* Regression QA: synthetic data and isolated network only. */
const assert = require("node:assert/strict");
const { chromium } = require(process.env.DOT_QA_PLAYWRIGHT);
const base = "http://127.0.0.1:8147";
(async () => {
 const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true, args: ["--disable-dev-shm-usage", "--disable-external-intent-requests"] });
 try {
  for (const width of [390, 768, 1440]) {
   const context = await browser.newContext({ viewport: { width, height: 900 } });
   await context.route("**/*", route => route.request().url().startsWith(base + "/") ? route.continue() : route.abort());
   await context.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }));
   const page = await context.newPage();
   const inside = async locator => {
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox();
    assert(box && box.width > 0 && box.x >= -1 && box.x + box.width <= width + 1, "control fits viewport");
   };
   await page.goto(base + "/b2b/");
   const volume = page.locator("#d-vol");
   const estimate = page.getByRole("button", { name: "Match and estimate" });
   for (const value of ["0", "-1", ""]) {
    await volume.fill(value);
    await estimate.click();
    assert.equal(await page.locator("#d-result").innerText(), "");
   }
   await volume.fill("5");
   await page.selectOption("#d-cat", "subtitles");
   await estimate.click();
   assert.match(await page.locator("#d-result").innerText(), /US\$30 to US\$30/);
   assert.equal(await page.locator("#d-result a").getAttribute("target"), "_blank");
   console.log("PASS B2B", width);
   for (const [url, button] of [["/pricing/", "Prepare inquiry draft"], ["/enterprise-pilot/", "Prepare pilot draft"]]) {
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
    assert.equal(page.url(), base + url);
    assert.equal(await page.locator("#quote-draft-link").getAttribute("target"), "_blank");
    assert.equal(await page.evaluate(() => document.activeElement.id), "quote-draft-link");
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
   await page.goto(base + "/portfolio/short-video/", { waitUntil: "domcontentloaded" });
   await page.getByRole("link", { name: "Video inquiry", exact: true }).click();
   assert.equal(new URL(page.url()).hash, "#video-inquiry");
   assert.equal(await page.locator("video").count(), 5);
   for (const id of ["beauty-reel","wedding-editing","real-estate","demo-reel","technology-product"]) {
    assert.equal(await page.locator("#" + id + " video").count(), 1);
   }
   assert.equal(await page.locator("#technology-product video source").getAttribute("src"), "media/technology-sound-in-motion.mp4");
   assert.equal(await page.locator("video[autoplay]").count(), 0);
   const synthetic = "Synthetic video project: test 繁中 & scope?";
   await page.locator("#video-platform").fill("Instagram 9:16");
   await page.locator("#video-deadline").fill("2027-01-15");
   await page.locator("#video-details").fill(synthetic);
   const prepare = page.getByRole("button", { name: "Prepare email draft" });
   await inside(prepare); await prepare.click();
   assert.equal(await page.locator("#video-draft").isVisible(), true);
   const brief = await page.locator("#video-draft-copy").inputValue();
   assert(brief.includes("To: hello@hankloc.com") && brief.includes(synthetic) && brief.includes("US$30 paid trial"));
   assert(decodeURIComponent(await page.locator("#video-draft-link").getAttribute("href")).includes(synthetic));
   const copyBrief = page.getByRole("button", {name:"Copy email draft"});
   await inside(copyBrief); await copyBrief.click();
   assert.match(await page.locator("#video-copy-status").innerText(), /Draft selected/);
   assert.equal(await page.locator("#video-draft-copy").evaluate(e => e.selectionEnd-e.selectionStart), brief.length);
   await page.locator("#video-details").fill("New scope");
   assert.equal(await page.locator("#video-draft").isVisible(), false);
   console.log("PASS", width, "video portfolio: five native videos including technology sample, inquiry navigation, draft, copy fallback and reset");
   await context.close();
  }
 } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
