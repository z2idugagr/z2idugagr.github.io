/* Isolated browser regression: local homepage, synthetic text, no real API request. */
const assert = require("node:assert/strict");
const { chromium } = require(process.env.DOT_QA_PLAYWRIGHT);
const base = "http://127.0.0.1:8147";
(async () => {
 const browser = await chromium.launch({executablePath: process.env.CHROME_PATH,headless:true,args:["--disable-dev-shm-usage"]});
 try {
  const context=await browser.newContext({viewport:{width:390,height:844}});
  await context.route("**/*",route=>route.request().url().startsWith(base+"/")?route.continue():route.abort());
  await context.addInitScript(()=>{
   const original=window.fetch;
   window.__localExampleQA={calls:0,fail:false};
   window.fetch=(input,init)=>{
    const url=typeof input==="string"?input:input && input.url;
    if(typeof url==="string"&&url.endsWith("/v1/check")){
     window.__localExampleQA.calls++;
     if(window.__localExampleQA.fail)return Promise.reject(new Error("synthetic API failure"));
     return Promise.resolve(new Response(JSON.stringify({hits:[{found:"搜索",suggest:"搜尋",severity:"S2",category:"Synthetic",note:"Simulated live response"}],corrected_text:"搜尋",summary:{score:96,severity_counts:{S1:0,S2:1,S3:0},category_counts:{Synthetic:1}}}),{status:200,headers:{"Content-Type":"application/json"}}));
    }
    return original.call(window,input,init);
   };
  });
  const page=await context.newPage();
  await page.goto(base+"/",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelector("#checkStatus").textContent.startsWith("Local example"));
  assert.equal(await page.evaluate(()=>window.__localExampleQA.calls),0,"Initial example must not call API");
  const initial=await page.locator("#hitList").innerText();
  assert.match(initial,/Local example, no API request made/);
  assert.doesNotMatch(initial,/API unreachable/);
  const input="測試：請搜索使用者，並發送短信。";
  await page.locator("#txt").fill(input);
  await page.locator("#run").click();
  await page.waitForFunction(()=>document.querySelector("#checkStatus").textContent.startsWith("Live API"));
  assert.equal(await page.evaluate(()=>window.__localExampleQA.calls),1);
  assert.match(await page.locator("#hitList").innerText(),/Simulated live response/);
  await page.evaluate(()=>{window.__localExampleQA.fail=true});
  await page.locator("#run").click();
  await page.waitForFunction(()=>document.querySelector("#checkStatus").textContent.startsWith("Local sample fallback"));
  assert.equal(await page.evaluate(()=>window.__localExampleQA.calls),2);
  assert.match(await page.locator("#hitList").innerText(),/API unreachable, local sample only/);
  console.log("PASS initial local example neutral, mocked live response, mocked API failure retains fallback warning; no external API request");
  await context.close();
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});