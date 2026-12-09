import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";
const OUT = "/Users/norman/development/dzmm/eval/ux-maturity/screenshots/desktop";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on("dialog", (d) => void d.accept());
const L = (s, d) => console.log(`[${s}] ${d ? JSON.stringify(d).slice(0, 200) : ""}`);
try {
  await page.goto("http://127.0.0.1:5182/", { waitUntil: "domcontentloaded" });
  await page.getByText("回到熟悉的世界", { exact: false }).first().waitFor({ state: "visible", timeout: 8000 });
  await page.waitForTimeout(1000);
  // 打开雾港（审计）世界 → 进入最近旅程
  await page.locator(".pressable, article, .world-card").filter({ hasText: "雾港（审计）" }).first().click({ timeout: 5000 }).catch(async () => {
    await page.evaluate(() => {
      const el = [...document.querySelectorAll("*")].find((e) => e.textContent?.trim() === "雾港（审计）" && e.children.length === 0);
      el?.click();
    });
  });
  await page.waitForTimeout(1200);
  L("world-opened", {});
  // 开一条新旅程（旧旅程已被引擎判完成，无选项可流式）
  await page.evaluate(() => {
    const b = [...document.querySelectorAll("button")].find((x) => (x.textContent ?? "").trim() === "开始新旅程");
    b?.click();
  });
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    const b = [...document.querySelectorAll("button")].find((x) => (x.textContent ?? "").includes("进入故事开场"));
    b?.click();
  });
  await page.waitForTimeout(4000);
  const hasChoices = await page.locator('section[aria-label="当前可选行动"]').count();
  L("play-ready", { hasChoices });
  if (!hasChoices) throw new Error("choices deck not visible");
  await page.locator('section[aria-label="当前可选行动"]').getByRole("button").first().click();
  L("choice-clicked", {});
  // 轮询流式块出现（最长 6 分钟）
  let captured = false;
  for (let i = 0; i < 360; i++) {
    const streaming = await page.evaluate(() => {
      const el = document.querySelector(".streaming-story-beat");
      if (!el) return null;
      const txt = el.textContent ?? "";
      return txt.length > 80 ? { len: txt.length, head: txt.slice(0, 60) } : null;
    });
    if (streaming) {
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `${OUT}/11-play-streaming-mid.png` });
      L("streaming-captured", streaming);
      captured = true;
      break;
    }
    const stage = await page.evaluate(() => document.body.innerText.match(/(准备|选择模型|生成叙事|状态写入)/)?.[0] ?? null);
    if (i % 20 === 0) L("poll", { i, stage });
    await page.waitForTimeout(1000);
  }
  if (!captured) L("streaming", "not-observed-in-360s", {});
  // 等回合完成再截一张
  for (let i = 0; i < 360; i++) {
    const done = await page.evaluate(() => !document.querySelector(".streaming-story-beat") && [...document.querySelectorAll("button")].some((b) => b.textContent?.includes("选择")));
    if (done) { await page.waitForTimeout(800); await page.screenshot({ path: `${OUT}/12-play-turn1-done.png` }); L("turn-done-shot", {}); break; }
    await page.waitForTimeout(1000);
  }
} catch (e) {
  L("fatal", String(e).slice(0, 200));
}
await browser.close();
console.log("STREAM_CAPTURE_DONE");
