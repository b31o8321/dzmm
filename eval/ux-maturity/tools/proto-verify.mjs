import { chromium } from "playwright-core";
const errors = [];
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on("pageerror", (e) => errors.push("pageerror: " + String(e).slice(0, 120)));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 120)); });
await page.goto("file:///Users/norman/development/dzmm/docs/plans/v120-ux-prototype.html", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(800);
const steps = [];
// 1. 底部导航切换
await page.evaluate(() => goTab("worlds")); steps.push("tab-worlds");
// 2. 世界卡进游玩页
await page.evaluate(() => enterPlay()); await page.waitForTimeout(900);
steps.push("enter-play: settle-bar=" + await page.evaluate(() => getComputedStyle(document.getElementById("settle-bar")).display));
// 3. 选项 → 等待态
await page.evaluate(() => document.querySelectorAll("#play-choices .choice")[0].click());
await page.waitForTimeout(500);
steps.push("wait-card=" + await page.evaluate(() => document.getElementById("wait-card").style.display));
await page.waitForTimeout(3500);
steps.push("settle=" + await page.evaluate(() => ({ bar: document.getElementById("settle-bar").style.display, dialogue: document.getElementById("play-dialogue").style.display, feedback: document.getElementById("play-feedback").style.display })));
// 4. 抽屉
await page.evaluate(() => openDrawer()); await page.waitForTimeout(300);
steps.push("drawer=" + await page.evaluate(() => document.getElementById("drawer").classList.contains("open")));
await page.evaluate(() => closeDrawer());
// 5. 创作页：摇一摇 + 生成 + 草案
await page.evaluate(() => goCreate()); await page.evaluate(() => demoIdea());
await page.evaluate(() => startCreateDemo()); await page.waitForTimeout(3500);
steps.push("draft-review=" + await page.evaluate(() => document.getElementById("draft-review").style.display));
await page.evaluate(() => confirmCreate()); await page.waitForTimeout(300);
steps.push("dialog=" + await page.evaluate(() => document.getElementById("confirm-dialog").classList.contains("open")));
await page.evaluate(() => closeConfirm());
// 6. 设置页 + 主题切换
await page.evaluate(() => goTab("settings"));
await page.evaluate(() => setTheme("paper", document.querySelectorAll("#theme-seg span")[1]));
steps.push("theme=" + await page.evaluate(() => document.documentElement.dataset.theme));
// 7. 桌面导航
await page.evaluate(() => dGo("play", document.querySelectorAll(".d-sidenav .item")[1]));
steps.push("d-play=" + await page.evaluate(() => document.getElementById("dv-play").classList.contains("active")));
// 截图关键状态
await page.screenshot({ path: "/Users/norman/development/dzmm/eval/ux-maturity/screenshots/prototype/proto-overview.png", fullPage: false });
await page.evaluate(() => { goTab("play"); openDrawer(); });
await page.waitForTimeout(400);
await page.screenshot({ path: "/Users/norman/development/dzmm/eval/ux-maturity/screenshots/prototype/proto-play-drawer.png" });
console.log(JSON.stringify({ steps, errors }, null, 1));
await browser.close();
