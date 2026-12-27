// Design-revamp screenshot harness (read-only: it only navigates and captures).
//
// Usage (from a folder where `playwright-core` is installed):
//   node shoot.mjs <baseUrl> <outDir> <routes.json> [onlyName,onlyName2]
//
// routes.json entries:
//   { "name": "discover", "path": "/discover", "auth": null }
//   { "name": "booking-detail", "from": "/bookings", "linkPrefix": "/bookings/", "auth": "customer" }
// `auth` is null (signed out), "customer" or "owner" (the seeded accounts).
// `from` + `linkPrefix` resolves a dynamic route: open `from`, take the first link whose href
// starts with `linkPrefix` (and is not `from` itself), and shoot that.
// Writes <name>-<width>.jpg at 1440, 768 and 390, full page, reduced motion.
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const [base, outDir, routesFile, only] = process.argv.slice(2);
const pick = only ? new Set(only.split(",")) : null;
const routes = JSON.parse(fs.readFileSync(routesFile, "utf8")).filter(
  (r) => !pick || pick.has(r.name),
);
const WIDTHS = [1440, 768, 390];
const ACCOUNTS = {
  customer: "customer@bhutansalons.test",
  owner: "owner@bhutansalons.test",
};
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
const contexts = {};
async function contextFor(role) {
  const key = role ?? "anon";
  if (contexts[key]) return contexts[key];
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  if (role) {
    const page = await ctx.newPage();
    await page.goto(`${base}/sign-in`, { waitUntil: "networkidle" });
    await page.getByLabel("Email").fill(ACCOUNTS[role]);
    await page.getByLabel("Password", { exact: true }).fill("Password123!");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL((u) => !u.pathname.startsWith("/sign-in"), { timeout: 30000 });
    await page.close();
  }
  contexts[key] = ctx;
  return ctx;
}

async function resolvePath(page, r) {
  if (r.path) return r.path;
  await page.goto(`${base}${r.from}`, { waitUntil: "networkidle", timeout: 60000 });
  const hrefs = await page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href")));
  const hit = hrefs.find((h) => h && h.startsWith(r.linkPrefix) && h !== r.from);
  if (!hit) throw new Error(`${r.name}: no link starting ${r.linkPrefix} on ${r.from}`);
  return hit.split("#")[0];
}

const failures = [];
for (const r of routes) {
  const ctx = await contextFor(r.auth);
  const page = await ctx.newPage();
  try {
    const target = await resolvePath(page, r);
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: w === 390 ? 844 : 900 });
      const res = await page.goto(`${base}${target}`, { waitUntil: "networkidle", timeout: 60000 });
      // Walk the page so whileInView / IntersectionObserver content renders before capture.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 400) {
          window.scrollTo(0, y);
          await new Promise((done) => setTimeout(done, 120));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(800);
      const file = path.join(outDir, `${r.name}-${w}.jpg`);
      await page.screenshot({ path: file, fullPage: true, type: "jpeg", quality: 60 });
      console.log(res?.status(), target, file);
    }
  } catch (err) {
    failures.push(`${r.name}: ${err.message}`);
    console.log("FAILED", r.name, err.message);
  }
  await page.close();
}
await browser.close();
if (failures.length) {
  console.log(`\n${failures.length} route(s) not captured:\n${failures.join("\n")}`);
  process.exitCode = 1;
}
