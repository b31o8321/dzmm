import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";

const OUT = "/Users/norman/development/dzmm/eval/ux-maturity/screenshots/desktop";
mkdirSync(OUT, { recursive: true });
const log = [];
const L = (step, status, detail) => {
  log.push({ step, status, detail, t: new Date().toISOString() });
  console.log(`[${status}] ${step} ${detail ? JSON.stringify(detail).slice(0, 300) : ""}`);
};

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on("dialog", (d) => void d.accept());

async function shot(name, fullPage = false) {
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage });
  L("shot", "ok", { name, fullPage });
}

async function measureScroll(tag) {
  const data = await page.evaluate(() => {
    const scrollables = [];
    const hOverflows = [];
    for (const el of document.querySelectorAll("*")) {
      const cs = getComputedStyle(el);
      const oy = cs.overflowY, ox = cs.overflowX;
      const canScrollY = (oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 2;
      const canScrollX = (ox === "auto" || ox === "scroll") && el.scrollWidth > el.clientWidth + 2;
      if (canScrollY || canScrollX) {
        scrollables.push({
          tag: el.tagName, cls: String(el.className).slice(0, 50),
          clientH: el.clientHeight, scrollH: el.scrollHeight,
          clientW: el.clientWidth, scrollW: el.scrollWidth, axis: canScrollX ? "x+y" : "y",
        });
      }
      if (el.scrollWidth > el.clientWidth + 4 && el.clientWidth > 50 && !canScrollX) {
        hOverflows.push({ tag: el.tagName, cls: String(el.className).slice(0, 50), clientW: el.clientWidth, scrollW: el.scrollWidth });
      }
    }
    return {
      docScrollH: document.documentElement.scrollHeight,
      winH: window.innerHeight,
      pageScrolls: document.documentElement.scrollHeight > window.innerHeight + 2,
      scrollables: scrollables.slice(0, 15),
      hOverflows: hOverflows.slice(0, 10),
    };
  });
  log.push({ step: `measure:${tag}`, status: "ok", detail: data });
  console.log(`[measure] ${tag} page=${data.pageScrolls} scrollables=${data.scrollables.length} hOverflow=${data.hOverflows.length}`);
  return data;
}

async function waitByText(text, timeoutMs = 10000) {
  await page.getByText(text, { exact: false }).first().waitFor({ state: "visible", timeout: timeoutMs });
}

async function clickButton(name, timeoutMs = 5000) {
  try {
    await page.getByRole("button", { name, exact: false }).first().click({ timeout: timeoutMs });
  } catch {
    await page.evaluate((label) => {
      const btn = [...document.querySelectorAll("button")].find((b) => (b.textContent ?? "").includes(label));
      btn?.click();
    }, name);
  }
}

async function navClick(label) {
  await page.evaluate((text) => {
    const navs = [...document.querySelectorAll("nav button")];
    const target = navs.find((b) => (b.textContent ?? "").trim().startsWith(text));
    target?.click();
  }, label);
}

async function ensureGoodProfile() {
  const hasGood = await page.locator("article").filter({ hasText: "审计·qwen3.5·9b" }).count();
  if (hasGood) return "existing";
  await clickButton("添加模型档案");
  await page.locator('input[name$="-name"]').first().fill("审计·qwen3.5·9b");
  await page.locator('input[name$="-base-url"]').first().fill("http://127.0.0.1:11434");
  await page.locator('input[name$="-model-name"]').first().fill("qwen3.5-9b-no-think:latest");
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll("button")].find((b) => /保存并选择|保存模型档案|保存/.test(b.textContent ?? ""));
    btn?.click();
  });
  await page.waitForTimeout(900);
  return "created";
}

try {
  // ── 1. 首启 ──
  await page.goto("http://127.0.0.1:5182/", { waitUntil: "domcontentloaded" });
  try {
    await waitByText("回到熟悉的世界", 4000);
    L("first-launch", "lands-worlds", {});
  } catch {
    L("first-launch", "lands-settings (no profiles)", {});
    await navClick("世界");
    await waitByText("回到熟悉的世界", 6000);
  }
  await page.waitForTimeout(1200);
  await shot("01-first-launch-desktop");
  await shot("02-worlds-empty");
  await measureScroll("worlds-empty");

  // ── 2. 设置 → 模型：建好档案 + 真实测试连接 ──
  await navClick("设置");
  await waitByText("本机服务已固定运行", 8000);
  await shot("03a-settings-general");
  await page.evaluate(() => {
    const b = [...document.querySelectorAll("nav button")].find((x) => (x.textContent ?? "").includes("模型"));
    b?.click();
  });
  await waitByText("一个模型档案", 8000);
  await shot("03-models-list");

  const how = await ensureGoodProfile();
  L("good-profile", how, {});
  await shot("03b-models-with-profile");
  await page.locator("article").filter({ hasText: "审计·qwen3.5·9b" }).getByRole("button", { name: "测试连接" }).click();
  let testOk = false;
  try {
    await page.locator("article").filter({ hasText: "审计·qwen3.5·9b" }).getByText(/可用|成功|失败|无法|超时/).first().waitFor({ state: "visible", timeout: 60000 });
    testOk = true;
  } catch { L("test-conn", "timeout", {}); }
  await shot("04-model-test-ok");
  L("test-conn", testOk ? "done" : "no-result", {});

  // ── 3. 错误地址档案 + 失败路径 ──
  await clickButton("添加模型档案");
  await page.locator('input[name$="-name"]').first().fill("错误地址演示");
  await page.locator('input[name$="-base-url"]').first().fill("http://127.0.0.1:9");
  await page.locator('input[name$="-model-name"]').first().fill("none");
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll("button")].find((b) => /保存并选择|保存模型档案|保存/.test(b.textContent ?? ""));
    btn?.click();
  });
  await page.waitForTimeout(700);
  const badCard = page.locator("article").filter({ hasText: "错误地址演示" }).first();
  await badCard.getByRole("button", { name: "测试连接" }).click();
  let errCaptured = false;
  try {
    await page.locator("article").filter({ hasText: "错误地址演示" }).getByText(/失败|无法|错误|拒绝|超时/).first().waitFor({ state: "visible", timeout: 45000 });
    errCaptured = true;
  } catch { L("test-conn-err", "timeout", {}); }
  await page.waitForTimeout(400);
  await shot("05-model-test-error");
  L("test-conn-err", errCaptured ? "done" : "no-result", {});
  // （错误演示档案保留在沙箱中，不执行删除）

  // ── 4. AI 创作页（取证：随机脑洞缺失 + 表单形态）──
  await navClick("世界");
  await waitByText("回到熟悉的世界", 5000);
  await clickButton("让 AI 起草世界");
  await waitByText("先让灵感成形", 5000);
  await shot("06-create-page");
  await measureScroll("create-page");
  // 不执行真实 AI 起草：qwen3.5-9b 桌面起草实测 >300s 后端超时（502），证据见 audit.md §3
  // AI 起草等待态截图已在 run9 取得（07-create-generating.png）

  // ── 5. 模板创建雾港 → 装订 → 进入开场 ──
  await navClick("世界");
  await waitByText("回到熟悉的世界", 5000);
  await clickButton("手动新建");
  await waitByText("这次想怎样玩", 5000);
  await page.getByLabel("世界名称").fill("雾港（审计）");
  await page.getByLabel("主角名称").fill("米拉");
  await page.waitForTimeout(400);
  await shot("06b-create-manual-fogharbor");
  await clickButton("确认并创建世界");
  try {
    await waitByText("世界已装订", 120000);
    L("compose", "done", {});
  } catch { L("compose", "timeout-120s", {}); }
  await page.waitForTimeout(800);
  await shot("09-creating-world");
  await clickButton("进入故事开场");
  try {
    await Promise.race([
      waitByText("此刻可做的选择", 120000),
      page.locator('input[name="player-action"]').waitFor({ state: "visible", timeout: 120000 }),
    ]);
    L("enter-run", "done", {});
  } catch { L("enter-run", "timeout", {}); }
  await page.waitForTimeout(1000);
  await shot("10-play-first-turn");
  await measureScroll("play-first");

  // ── 6. 回合 1：流式中间态取证 ──
  const choiceDeck = page.locator('section[aria-label="当前可选行动"]');
  const firstChoice = choiceDeck.getByRole("button").first();
  if (await firstChoice.count()) {
    await firstChoice.click();
    await page.waitForTimeout(4000);
    await shot("11-play-streaming-mid");
    L("stream", "captured", {});
    await page
      .waitForFunction(
        () => !document.querySelector(".streaming-story-beat") &&
          [...document.querySelectorAll("button")].some((b) => b.textContent?.includes("执行回合") && !b.disabled),
        { timeout: 240000 },
      )
      .catch(() => L("turn1", "timeout", {}));
    await page.waitForTimeout(800);
    await shot("12-play-turn1-done");
  } else { L("turn1", "no-choices", {}); }

  // ── 7. 回合 2-10：混合选项与自由输入 ──
  for (let t = 2; t <= 10; t++) {
    try {
      const busyBtn = page.getByRole("button", { name: /正在结算回合/ });
      if (await busyBtn.count()) await busyBtn.waitFor({ state: "hidden", timeout: 240000 }).catch(() => {});
      const choice = choiceDeck.getByRole("button").first();
      if (await choice.count()) {
        await choice.click();
      } else {
        const input = page.locator('input[name="player-action"]');
        await input.fill("我仔细打量四周，留意任何与名字有关的异样。");
        await clickButton("执行回合");
      }
      L(`turn${t}`, "submitted", {});
      await page
        .waitForFunction(
          () => !document.querySelector(".streaming-story-beat") &&
            [...document.querySelectorAll("button")].some((b) => (b.textContent?.includes("执行回合") || b.textContent?.includes("选择")) && !b.disabled),
          { timeout: 240000 },
        )
        .catch(() => L(`turn${t}`, "settle-timeout", {}));
      if (t === 5 || t === 10) {
        await page.waitForTimeout(800);
        await shot(`13-play-turn${t}`);
        await measureScroll(`turn${t}`);
      }
    } catch (e) {
      L(`turn${t}`, "error", { msg: String(e).slice(0, 150) });
      break;
    }
  }

  // ── 8. 战斗/任务/技能物品入口取证 ──
  const entries = await page.evaluate(() => ({
    combat: Boolean(document.querySelector('[aria-label="战斗行动"]')),
    combatButtons: [...document.querySelectorAll("button")].filter((b) => b.textContent?.includes("攻击")).length,
    questPanel: [...document.querySelectorAll("*")].filter((el) => el.textContent?.trim() === "任务").length,
    skillPanel: [...document.querySelectorAll("*")].filter((el) => /技能/.test(el.textContent ?? "") && el.children.length === 0).length,
  }));
  L("desktop-entries", "done", entries);
  await shot("14-play-final-state");

  // ── 9. 画面主题 ──
  await navClick("设置");
  await waitByText("在这里管理本机服务", 4000);
  await page.evaluate(() => {
    const b = [...document.querySelectorAll("nav button")].find((x) => (x.textContent ?? "").includes("画面"));
    b?.click();
  });
  await page.waitForTimeout(600);
  await shot("15-themes");
} catch (e) {
  L("journey", "fatal", { msg: String(e).slice(0, 300) });
  await page.screenshot({ path: `${OUT}/99-fatal.png` }).catch(() => {});
}

writeFileSync("/tmp/dzmm-ux-harness/desktop-log.json", JSON.stringify(log, null, 2));
await browser.close();
console.log("DESKTOP_JOURNEY_DONE");
