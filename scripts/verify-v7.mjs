// Run against local production builds: V7_URL=... V6_URL=... node --experimental-strip-types scripts/verify-v7.mjs
// Optional test browser dependencies (do not add to the game bundle): playwright-core, @sparticuz/chromium.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import chrome from "@sparticuz/chromium";
import { fresh } from "../src/engine/world.ts";
import { activity } from "../src/engine/growth.ts";
const browser = await chromium.launch({ executablePath: await chrome.executablePath(), args: ["--no-sandbox","--disable-dev-shm-usage","--no-proxy-server"] });
const next = process.env.V7_URL ?? "http://127.0.0.1:4191";
const previous = process.env.V6_URL;
async function open(url, viewport, seed, reducedMotion) {
  const ctx = await browser.newContext({ viewport, hasTouch:true, isMobile:true, reducedMotion });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type()==="error") errors.push(m.text()); });
  page.on("requestfailed", r => errors.push(r.url()+": "+r.failure()?.errorText));
  await page.addInitScript(s => {
    if (!localStorage.getItem("epoch-forge-v2")) localStorage.setItem("epoch-forge-v2",JSON.stringify({...s,saved:Date.now(),mute:true}));
  },seed);
  await page.goto(url);
  await page.waitForTimeout(450);
  if (!await page.getByRole("button",{name:"원정",exact:true}).count()) console.log(url,await page.locator("body").innerText(),errors);
  page.setDefaultTimeout(5500);
  await page.getByRole("button", {name:"원정",exact:true}).tap();
  return { page,ctx,errors };
}

try {
  if (previous) {
    const {page,ctx,errors} = await open(previous,{width:390,height:844},fresh());
    assert.equal(await page.getByRole("button",{name:"입장 · 열쇠 3/3",exact:true}).count(),3);
    await page.getByRole("button",{name:"입장 · 열쇠 3/3",exact:true}).first().tap();
    await page.getByText("골드 러시 진행 중").waitFor();
    assert.deepEqual(errors,[]);
    await ctx.close();
    console.log("V6 baseline: three identically named entry buttons, generic active card");
  }
  for (const [width,height] of [[320,640],[390,844],[844,390]]) {
    const seed = fresh();
    const {page,ctx,errors} = await open(next,{width,height},seed,width===320 ? "reduce":"no-preference");
    await page.getByText("모든 던전 열쇠 충전 완료").waitFor();
    await page.locator(".expGateCard img").last().waitFor();
    assert.equal(await page.locator(".expGateCard img").evaluateAll(els=>els.filter(x=>x.complete&&x.naturalWidth>0).length),3);
    const room = page.locator(".workspace main");
    assert.ok(await room.evaluate(x=>x.scrollWidth <= x.clientWidth + 1));
    for (const box of await page.locator(".expGateCard button,.expeditionGate .segments button").all()) {
      const b = await box.boundingBox();
      assert.ok(b && b.height >= 44 && b.width >= 44);
    }
    await page.getByRole("button",{name:"골드 러시 입장, 열쇠 1개",exact:true}).tap();
    await page.getByLabel("남은 원정 시간").waitFor();
    await page.getByText("현재 예상 보상",{exact:true}).waitFor();
    await page.getByRole("button",{name:"대장간",exact:true}).tap();
    assert.match(await page.locator(".expNavBadge").innerText(),/초/);
    await page.getByRole("button",{name:"원정",exact:true}).tap();
    await page.getByText("현재 예상 보상",{exact:true}).waitFor();
    const active = await page.evaluate(()=>JSON.parse(localStorage.getItem("epoch-forge-v2")));
    assert.deepEqual(active.dungeonKeys,[2,3,3]);
    await page.getByRole("button",{name:"리그",exact:true}).tap();
    assert.ok(await page.getByRole("button",{name:"Vesper AI와 결투"}).isDisabled());
    await page.getByRole("button",{name:"디딤돌",exact:true}).tap();
    await page.getByRole("button",{name:"무료 티켓으로 입장"}).tap();
    await page.getByRole("button",{name:"정산하고 종료 · 10젬"}).tap();
    await page.getByRole("button",{name:"10젬으로 입장",exact:true}).waitFor();
    assert.deepEqual(errors,[]);
    if(width===390 && process.env.SHOTS) await page.screenshot({path:"/tmp/forge-v7-active.png"});
    await ctx.close();
    console.log(`V7 ${width}×${height}: assets, no horizontal overflow, 44px hitboxes, entry/timer, navigation, duplicate guard, board`);
  }
  for (const won of [true,false]) {
    const seed=fresh();
    activity(seed,2);
    seed.activity.time=won?1:29.9;
    seed.activity.enemy=won?1:100000;
    seed.activity.hp=won?5000:50000;
    const {page,ctx,errors}=await open(next,{width:390,height:844},seed,"reduce");
    const report=page.getByRole("article",{name:"최근 원정 결과"});
    await report.waitFor();
    assert.equal(await report.evaluate(x=>getComputedStyle(x).animationName),"none");
    if(won){
      await report.getByText("알",{exact:true}).waitFor();
      await report.getByText("강화석",{exact:true}).waitFor();
      await page.reload();
      await page.getByRole("button",{name:"원정",exact:true}).tap();
      await report.getByText("알",{exact:true}).waitFor();
      const saved = await page.evaluate(()=>JSON.parse(localStorage.getItem("epoch-forge-v2")));
      assert.equal(saved.eggs,seed.eggs+1);
      await report.getByRole("button",{name:"알 부화하러 가기"}).tap();
      await page.locator("#crew-hatchery").getByRole("button",{name:/알 부화 \(60초\)/}).tap();
      await page.getByRole("button",{name:/부화 중/}).waitFor();
    } else {
      await report.getByText("시간 초과",{exact:true}).waitFor();
      await report.getByText("획득 보상 없음",{exact:true}).waitFor();
      await report.getByRole("button",{name:"다시 입장 · 열쇠 1개"}).tap();
      assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem("epoch-forge-v2")).dungeonKeys),[3,3,1]);
      assert.equal(await report.count(),0);
    }
    assert.deepEqual(errors,[]);
    await ctx.close();
    console.log(won ? "Guardian success persists after reload, direct hatch works" : "Guardian timeout, no reward, paid retry charges exactly one key");
  }
} finally {
  await browser.close();
}
