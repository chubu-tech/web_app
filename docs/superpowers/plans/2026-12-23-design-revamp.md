# Design revamp, pass 1 — implementation plan

Spec: `docs/superpowers/specs/2026-12-23-design-revamp.md` (read it first; this plan does not
repeat its reasoning). Branch: `design/revamp` in the worktree
`/Users/chojaywangchuk/Documents/chubu/web_app-worktrees/design-revamp`. Never touch
`/Users/chojaywangchuk/Documents/chubu/web_app` or `/Users/chojaywangchuk/Documents/chubu-tech-web`.

## Read before any task

1. `AGENTS.md` (sections Design, The UI kit, The nav collapses, Verify), `docs/design.md`,
   `MARKETING.md`, and for Next-specific APIs `node_modules/next/dist/docs/`. This Next (16.2.12)
   has breaking changes; check the docs before using `next/font`, `next/script` or metadata.
2. **Tailwind scans every non-ignored file, Markdown and comments included.** Never write a
   utility prefix immediately followed by an opening square bracket in a comment, a doc or this
   repo's Markdown (it has taken the dev server down twice). Arbitrary values in real class strings
   are fine.
3. **Never run a bare `npx next …`.** When `node_modules` is missing or mid-install, npx fetches the
   newest Next, which rewrites `AGENTS.md` and pins `package.json`. Use `npm run dev`,
   `npm run build`, `npm run start`.
4. `npm ci` fails on this lockfile (`@emnapi/*` missing). Install with `npm install --no-audit
   --no-fund`, then `git checkout -- package-lock.json` so lockfile churn is never committed.
5. Code comments in this repo are long-form essays. When you change behaviour a comment describes,
   rewrite that comment so it stays true; keep new comments short.
6. Every task: no change to routes, data fetching, server actions, Supabase calls, RPC arguments or
   `lib/api/*`. No new dependencies. Copy changes only where the task names them.
7. Commit only the files your task lists (`git add <paths>`, never `git add -A`). Message style is
   the repo's (`feat(scope): …`, `refactor(scope): …`, `docs(scope): …`), imperative, and the body
   ends with the line `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Do not push.
8. Baseline measured 2026-12-23 on 71e1ad5: `npm test` **1272 tests in 57 files**, `npm run lint`
   **0 errors, 3 warnings** (the three `no-img-element` disables named in `AGENTS.md`). Every task
   ends with lint at 0 errors and tests green.

## Running it locally (every task that looks at pages)

```bash
cd /Users/chojaywangchuk/Documents/chubu/web_app-worktrees/design-revamp
npm install --no-audit --no-fund && git checkout -- package-lock.json
# .env.local is git-ignored. URL and publishable key are public, copied from the Flutter config:
CFG=/Users/chojaywangchuk/Documents/chubu-tech/app/lib/config.dart
URL=$(grep -o "supabaseUrl = '[^']*'" $CFG | cut -d"'" -f2)
KEY=$(grep -o "supabaseAnonKey = '[^']*'" $CFG | cut -d"'" -f2)
printf 'NEXT_PUBLIC_SUPABASE_URL=%s\nNEXT_PUBLIC_SUPABASE_ANON_KEY=%s\nNEXT_PUBLIC_SITE_URL=http://localhost:3100\n' "$URL" "$KEY" > .env.local
npm run build && npm run start -- -p 3100     # production server: fast, no dev badge
# or, while editing: npm run dev -- -p 3100
```

It talks to the hosted `bsalons` project; no local backend. Seeded accounts (password
`Password123!`): `customer@bhutansalons.test`, `owner@bhutansalons.test`. **Demo salons are the
ones whose id starts `0b000000-`** (Norzin Salon & Spa `…000000000001`, Zhiwa Ling, Druk Barber
House, Lotus Spa, Paro Glow, Menjong Gents, Kira Nails, Serenity Day Spa, Clock Tower Cuts, Druk
Beauty Lounge `…00000000ff01`). Every other salon is a real business: never use its photographs or
name in marketing, and never write to it. Stop any server you started, by its own PID, when the
task ends.

### The screenshot harness

Install once, outside the repo (it uses the system Chrome; no browser download):

```bash
mkdir -p /tmp/tho-shoot && cd /tmp/tho-shoot && npm init -y >/dev/null && npm i playwright-core --no-audit --no-fund
cp /Users/chojaywangchuk/Documents/chubu/web_app-worktrees/design-revamp/docs/design-revamp/shoot.mjs .
node shoot.mjs http://localhost:3100 <outDir> <repo>/docs/design-revamp/routes.json [name,name]
```

`shoot.mjs` and `routes.json` are created by Task 0 with the exact content below. Both were run
against this branch on 2026-12-23: all routes answered 200 and the sign-in step works for both roles.
The harness signs in through `/sign-in`, walks each page top to bottom so scroll-triggered content
renders, and writes `<name>-<width>.jpg` (full page, 1440/768/390, reduced motion).

## Task order and parallel groups

Parallel tasks share no files. Run parallel tasks either one after another, or each in its own git
worktree branched from the current `design/revamp` head, then cherry-pick their commits back in
task-number order. Never run two agents in one working tree at once.

| Group | Tasks | Needs |
|---|---|---|
| G0 | 0 | — |
| G1 | 1 | G0 |
| G2 (parallel) | 2.1, 2.2, 2.3, 4.1 | G1 |
| G3 (parallel) | 3.1 – 3.12, 4.2 | G2 |
| G4 | 4.3, then 4.4 ∥ 4.5, then 4.6 | G3 |
| G5 | 5 (parallel with G4) | G3 |
| G6 | 6.1, then 6.2 | G4, G5 |

26 tasks. Each task is one agent and one commit (Task 4.6 may add one fix commit per gate round).

---

## Task 0 — Baseline and BEFORE screenshots

**Goal.** Record the starting state so every later task and the reviewer can compare.

**Files (create).** `docs/design-revamp/shoot.mjs`, `docs/design-revamp/routes.json`,
`docs/design-revamp/screens/before/*.jpg`, `docs/design-revamp/baseline.md` (five lines: commit,
test count, lint result, route count, date).

**Steps.**
1. Install and write `.env.local` as above. `npm test` and `npm run lint`: record. `npm run build`:
   record the route count with
   `npm run build | sed -n '/^Route (app)/,/(Dynamic)/p' | grep -c "^[├└]"`.
2. Create `docs/design-revamp/shoot.mjs` with exactly:

```js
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
```

3. Create `docs/design-revamp/routes.json` with exactly (prefix `m-` marketing, `a-` auth, `c-`
   customer, `o-` owner):

```json
[
 {"name":"m-home","path":"/","auth":null},
 {"name":"m-for-salons","path":"/for-salons","auth":null},
 {"name":"m-app","path":"/app","auth":null},
 {"name":"m-waitlist","path":"/waitlist","auth":null},
 {"name":"m-help","path":"/help","auth":null},
 {"name":"m-privacy","path":"/privacy","auth":null},
 {"name":"a-sign-in","path":"/sign-in","auth":null},
 {"name":"a-sign-up","path":"/sign-up","auth":null},
 {"name":"c-discover","path":"/discover","auth":null},
 {"name":"c-discover-products","path":"/discover?tab=products","auth":null},
 {"name":"c-salons","path":"/salons","auth":null},
 {"name":"c-salons-place","path":"/salons/thimphu","auth":null},
 {"name":"c-top-rated","path":"/top-rated","auth":null},
 {"name":"c-recommended","path":"/recommended","auth":null},
 {"name":"c-map","path":"/map","auth":null},
 {"name":"c-salon","path":"/salon/norzin-salon-and-spa-0b000000-0000-4000-8000-000000000001","auth":null},
 {"name":"c-stylist","from":"/salon/norzin-salon-and-spa-0b000000-0000-4000-8000-000000000001","linkPrefix":"/stylist/","auth":null},
 {"name":"c-queue-join","path":"/q/norzin-salon-and-spa-0b000000-0000-4000-8000-000000000001","auth":null},
 {"name":"c-scan","path":"/scan","auth":null},
 {"name":"c-book","path":"/salon/norzin-salon-and-spa-0b000000-0000-4000-8000-000000000001/book","auth":"customer"},
 {"name":"c-bookings","path":"/bookings","auth":"customer"},
 {"name":"c-booking-detail","from":"/bookings","linkPrefix":"/bookings/","auth":"customer"},
 {"name":"c-cart","path":"/cart","auth":"customer"},
 {"name":"c-orders","path":"/orders","auth":"customer"},
 {"name":"c-order-detail","from":"/orders","linkPrefix":"/orders/","auth":"customer"},
 {"name":"c-rewards","path":"/rewards","auth":"customer"},
 {"name":"c-rewards-salon","path":"/rewards/salon/0b000000-0000-4000-8000-000000000001","auth":"customer"},
 {"name":"c-saved","path":"/saved","auth":"customer"},
 {"name":"c-messages","path":"/messages","auth":"customer"},
 {"name":"c-thread","from":"/messages","linkPrefix":"/messages/","auth":"customer"},
 {"name":"c-notifications","path":"/notifications","auth":"customer"},
 {"name":"c-profile","path":"/profile","auth":"customer"},
 {"name":"c-profile-blocked","path":"/profile/blocked","auth":"customer"},
 {"name":"o-calendar","path":"/business","auth":"owner"},
 {"name":"o-queue","path":"/business/queue","auth":"owner"},
 {"name":"o-insights","path":"/business/insights","auth":"owner"},
 {"name":"o-settings","path":"/business/settings","auth":"owner"},
 {"name":"o-services","path":"/business/services","auth":"owner"},
 {"name":"o-walk-in","path":"/business/walk-in","auth":"owner"},
 {"name":"o-clients","path":"/business/clients","auth":"owner"}
]
```

4. `npm run start -- -p 3100`, run the harness into `docs/design-revamp/screens/before/`. A route
   that fails is written into `baseline.md` with its error; do not invent a replacement.

**Must not change.** Any file outside `docs/design-revamp/`.

**Acceptance.** 40 routes × 3 widths of JPEG (or each gap listed in `baseline.md`); no file in
`app/`, `components/`, `lib/` changed; `git status` clean after commit except ignored files.

**Tests.** None new. **Commit.** `docs(design): BEFORE screenshots, harness and baseline for the revamp`

---

## Task 1 — Tokens, fonts and base components

**Goal.** The system the rest builds on: Bricolage Grotesque for headings, the control colour and
radius, the 12px button and field.

**Files.** `docs/DESIGN.md` (new, copied), `app/layout.tsx`, `app/globals.css`,
`app/marketing-tokens.css` (comments only), `components/ui/button.tsx`, `components/ui/field.tsx`,
`components/ui/bhutan-phone-field.tsx`, `components/customer/filter-panel.tsx` (two call sites
only), `lib/utils.ts` and `lib/utils.test.ts` (only if step 6 needs them), `docs/design.md`,
`MARKETING.md` (the "One typeface" rule only).

**Steps.**
1. Copy `/Users/chojaywangchuk/Documents/chubu-tech-worktrees/design-revamp/DESIGN.md` to
   `docs/DESIGN.md`. Read it. If it has been rewritten (it no longer opens with
   `name: Airbnb-design-analysis`), reconcile: use its token names and values wherever they agree
   with the spec's decisions; where it contradicts a decision, the decision wins — list each
   disagreement in the commit body. If it is still the old Airbnb analysis, copy it anyway, add
   nothing, and say in the commit body that reconciliation is still owed.
2. `app/layout.tsx`: replace the `Fraunces` import and loader with
   `Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], display: "swap", axes: ["opsz"] })`
   and put `bricolage.variable` on `<html>` where `fraunces.variable` was. Rewrite the Fraunces doc
   comment in a few lines: one heading face across product and marketing (decision of
   2026-12-23), the variable must stay on `<html>` for the same reason as Inter's, optical size is
   left to `font-optical-sizing: auto`.
3. `app/globals.css`:
   - `--font-display: var(--font-bricolage), ui-sans-serif, system-ui, sans-serif;` and rewrite its
     comment (the display face now carries every h1/h2, product included).
   - Add in `@theme`: `--color-control: #949494;` (comment: 3.03:1 on white, WCAG 1.4.11, control
     edges only) and `--radius-control: 12px;` (comment: buttons, fields, selects, segmented
     controls, select tiles).
   - In `@layer base`, after the heading `text-wrap` rule: `:where(h1, h2) { font-family: var(--font-display); }`
     with a two-line comment saying why `:where` (zero specificity, an explicit `font-sans` wins).
   - Below the existing `@source not "../.claude";` add `@source not "../public/assets";` with one
     comment line (the taste-skill kit copied there in Task 4.1 must never be scanned).
4. `components/ui/button.tsx`: base radius `rounded-control` instead of `rounded-sm`; `outlined`
   border `border-control` instead of `border-hairline` (disabled keeps `border-hairline-soft`);
   delete the `pill` and `pillQuiet` variants from the `Variant` union and the map. In
   `components/customer/filter-panel.tsx` (around lines 147 and 154) change `variant="pillQuiet"`
   to `variant="outlined"` and `variant="pill"` to `variant="filled"`. Check with
   `grep -rn 'variant="pill' app components` that nothing else used them (owner files included).
5. `components/ui/field.tsx` (`Field`, `SelectField`) and `components/ui/bhutan-phone-field.tsx`:
   `rounded-control` and `border-control` in place of `rounded-sm` and `border-hairline` on the
   control box. Focus (2px ink) and error (`border-error-text`) unchanged.
6. tailwind-merge: add cases to `lib/utils.test.ts` asserting
   `cn("rounded-sm", "rounded-control") === "rounded-control"` and
   `cn("border-hairline", "border-control") === "border-control"`. If either fails, extend the
   `extendTailwindMerge` config in `lib/utils.ts` so they pass (theme `radius` key `control`; the
   colour is then recognised by name). Do not touch `FONT_SIZE_TOKENS` (no size tokens change).
7. `docs/design.md`: add a short section at the top, "Design revamp, 2026-12-23", stating the
   heading face, the control colour and radius, and that the Bricolage/Fraunces history paragraphs
   below are superseded; edit the sentence "Bricolage Grotesque and Instrument Serif went with the
   rewrite" so it no longer contradicts the code. `MARKETING.md`: rewrite the "One typeface: Inter"
   bullet to "Two faces: Inter for text, Bricolage Grotesque for headings (product and marketing);
   a serif anywhere is the bug". `app/marketing-tokens.css`: fix the comments that say Fraunces.

**Must not change.** Any size token, colour value other than the added one, spacing, breakpoints,
the `[data-shell="marketing"]` block, the poster fonts (`lib/poster-fonts.ts`), any `font-display`
call site.

**Acceptance.**
- `npm run dev -- -p 3100`, then in a browser console on `/discover` and on `/business` (owner):
  `getComputedStyle(document.querySelector('h1')).fontFamily` starts with the Bricolage family
  name that `next/font` generates, and `getComputedStyle(document.documentElement).fontFamily`
  still starts with Inter's. On `/` the hero h1 is Bricolage, not a serif.
- A button and a text field on `/sign-in` measure `border-radius: 12px`; the field's
  `border-color` is `rgb(148, 148, 148)`.
- `grep -rn "Fraunces\|font-fraunces" app components lib` returns nothing.
- `npm run lint` 0 errors, `npm test` green (baseline + the new cases), `npm run build` passes.

**Tests.** `lib/utils.test.ts` (new cases above). **Commit.**
`feat(ui): Bricolage headings, 12px controls and 3:1 control edges`

---

## Task 2.1 — App chrome: solid header, nav, footer, error and loading shells

**Goal.** The glass pill header becomes a solid white bar with a hairline; the nav and footer
lose pills and eyebrows; the collapse menu stops staggering.

**Files.** `components/ui/app-header.tsx`, `components/ui/collapse-nav.tsx`,
`components/ui/nav-link.tsx`, `components/ui/brand-lockup.tsx`,
`components/customer/customer-nav.tsx`, `components/customer/site-footer.tsx`,
`app/(customer)/layout.tsx`, `app/(customer)/error.tsx`, `app/(customer)/loading.tsx`,
`app/not-found.tsx`, `app/globals.css` (`--header-height` only), `docs/design.md` (one line).

**Changes.**
- `AppHeader`: delete the sentinel `div`, the `IntersectionObserver` effect, the `condensed` state
  and the transition list. The header is `fixed inset-x-0 top-0 z-30 bg-canvas border-b
  border-hairline-soft`; the inner row is a constant height equal to `--header-height`. Keep the
  `COLLAPSE` map, `navFrom`, `label`, and the spacer `div` that reads the token.
- `app/globals.css` `:root`: `--header-height: 64px`; rewrite its comment (solid bar, 64px).
  `docs/design.md`: one line recording it.
- `customer-nav.tsx`: the "Sign in" button uses `buttonClasses({ variant: "filled" })` (or the
  same classes: `rounded-control`) instead of a hand-rolled rounded-full pill; remove any
  `uppercase`/tracked label; unread badges stay round.
- `collapse-nav.tsx`: rows no longer take `animate-nav-row` or a per-index delay (`--i` and
  `animationDelay`); the panel's own `animate-nav-reveal` stays. Icon-only buttons stay circular.
- `nav-link.tsx`, `brand-lockup.tsx`: no uppercase, no tracking utilities; active state stays as
  it is if it is not a pill, otherwise an underline (`--color-ink`, 2px) under the label.
- `components/customer/site-footer.tsx`: column headings become sentence case
  (`text-caption font-semibold text-ink`, no `uppercase`, no tracking); the ink CTA button becomes
  `rounded-control`.
- `error.tsx`, `loading.tsx`, `not-found.tsx`: only shape and eyebrow fixes, same content.

**Must not change.** `components/owner/owner-nav.tsx`, `components/customer/destinations.ts`,
`lib/nav.ts`, `useInboxCounts` polling, any `aria-*`, focus trap or Escape handling in
`collapse-nav.tsx`/`use-dialog-overlay.ts`, `closeAbove`/`navFrom` breakpoints.

**Acceptance.** At 1440/768/390 on `/discover` scrolled 600px: the header is opaque white with a
1px bottom rule, no radius, no blur, 64px tall; content never shows through. `/map` still fills the
viewport below the header with no page scroll at 1440. `/business` (owner) header renders on one
row at 1024 and 1440 with the salon switcher visible. Open the menu at 390: rows appear together;
Escape closes it; focus returns to the button. `grep -n "backdrop-blur\|rounded-full" components/ui/app-header.tsx`
returns nothing.

**Tests.** `lib/nav.test.ts` stays green (no change expected). **Commit.**
`feat(ui): solid header bar, quiet nav and footer`

---

## Task 2.2 — Cards and media

**Goal.** One card family at 14px, no glass on photographs, a flat monogram fallback.

**Files.** `components/ui/business-card.tsx`, `components/ui/card-media.tsx`,
`components/ui/cover-image.tsx`, `components/ui/avatar.tsx`, `components/ui/carousel.tsx`,
`components/ui/product-card.tsx`, `components/ui/detail-bits.tsx`,
`components/ui/photo-gallery.tsx`, `components/ui/rating.tsx`,
`components/customer/favourite-button.tsx`.

**Changes.**
- `BusinessCard`: the framed variant takes `rounded-md` (14px) instead of `rounded-lg`, and its
  focus outline radius follows; it draws either `shadow-card` or a border, never both (the ghost
  card); `MediaChip` and the badge over the photograph are solid `bg-canvas` with `shadow-card`,
  no `backdrop-blur`, no `/92` alpha.
- `CoverImage` fallback: replace `bg-gradient-to-br` with a flat fill of `palette.from` (keep
  `paletteFor` from `lib/monogram.ts` as the source; the map pin uses the same colour in Task 3.3).
  `Avatar`: same rule if it draws a gradient.
- `Carousel`: arrow buttons solid `bg-canvas shadow-card`, no blur, still circular; the edge fades
  stay (they are a scroll affordance, not a wash).
- `detail-bits.tsx`: `HeroCircleButton` solid white, no blur; `ActionCircle` loses its
  `bg-rausch/10` tint — ink glyph inside a `border border-control` circle; `SpecialistCard` keeps
  its border and loses any shadow it pairs with it; the tab underline in `DetailTabBar` stays.
- `FavouriteButton`: solid white circle, no blur.
- `ProductCard`, `PhotoCollage`/`PhotoStrip`, `RatingPill`: radii to `rounded-md` where they are
  cards, badges stay round, no blur, no uppercase.

**Must not change.** Card content, link targets, `priority`/`sizes` props, `onError` fallback
behaviour, star colour (`text-star` only on stars), `StarPicker` interaction.

**Acceptance.** `grep -n "backdrop-blur" ` over the ten files returns nothing;
`grep -n "bg-gradient" components/ui/cover-image.tsx` returns nothing. On `/discover` at 390 a
salon without a cover (Ana Morab Salon) shows a flat tinted tile with its initial. Card corners
measure 14px. Favourite still toggles (signed in as customer, `/saved` reflects it).

**Tests.** None new. **Commit.** `feat(ui): one 14px card family, solid controls on photographs`

---

## Task 2.3 — Controls and feedback

**Goal.** Chips and badges are the only pills; every other control is a 12px rectangle with a
3:1 edge; no card in a card; the last exclamation mark in the kit goes.

**Files.** `components/ui/chip.tsx`, `components/ui/status-pill.tsx`,
`components/ui/segmented-control.tsx`, `components/ui/select-tile.tsx`,
`components/ui/slot-chip.tsx`, `components/ui/sheet.tsx`, `components/ui/menu-sheet.tsx`,
`components/ui/empty-state.tsx`, `components/ui/error-state.tsx`, `components/ui/skeleton.tsx`,
`components/ui/section-header.tsx`, `components/ui/section-card.tsx`,
`components/ui/action-hint.tsx`, `components/ui/queue-line-strip.tsx`,
`components/ui/queue-position-card.tsx`, `components/ui/queue-wait-badge.tsx`,
`components/ui/stamp-card.tsx`, `components/ui/order-lines.tsx`, `components/ui/report-sheet.tsx`,
`components/ui/report-button.tsx`, `components/ui/terms-gate.tsx`, `components/ui/idle-timeout.tsx`.

**Changes.**
- `Chip`: stays `rounded-full`; unselected text `text-body` on `bg-surface-strong` (contrast),
  selected unchanged; it is the filter chip.
- `StatusPill`: unchanged shape (badge); remove nothing else.
- `SegmentedControl`: outer `rounded-control`, inner segments `rounded-sm`, no pill.
- `SelectTile`: `rounded-control`; unselected edge `border-control`, selected edge rausch 2px as
  today; the `RadioDot` stays a circle.
- `SlotChip`: a 12px rectangle (`rounded-control`), unselected `border-control`, selected
  `bg-rausch-cta text-on-primary`.
- `Sheet`, `MenuSheet`: dialogs keep `rounded-lg` top corners; any inner bordered card becomes a
  plain group.
- `SectionCard`: drop `shadow-raised` (it pairs with a border: the ghost card); keep the hairline
  border and `rounded-md`.
- `SectionHeader`: the "see all" link class (`seeAllClass`) loses `rounded-full`; it is a text link
  with a `min-h-11` target and an underline on hover.
- `queue-position-card.tsx`: "You're up now!" → "You're up now".
- `StampCard`: keeps `animate-stamp-in` and its per-stamp delay (milestone motion).
- Everywhere in these files: no `uppercase`, no tracked labels, no `backdrop-blur`.

**Must not change.** `aria-pressed`, `role="tab"`, real radio inputs, `useDialogOverlay`, the
confetti, any copy other than the one string above.

**Acceptance.** `grep -rn "uppercase\|backdrop-blur" ` over the listed files returns nothing.
`/salon/<Norzin>/book` (customer) at 390: slot chips are 12px rectangles with a visible grey edge;
a selected slot is filled rausch. `/business` calendar (owner) segmented control renders without
clipping at 390 and 1440. `/business/walk-in` slot picker still selects.

**Tests.** None new. **Commit.** `feat(ui): pills only for chips and badges, 3:1 control edges`

---

## Tasks 3.x — Customer screens (G3, all parallel)

Common to every 3.x task:
- Apply spec §5 to the listed files only: `rounded-control` on any text button or field drawn by
  hand, no `uppercase` or tracked eyebrows (sentence-case `text-caption font-medium text-muted`
  labels where a group needs naming), no `backdrop-blur`, no `animate-card-in` and no per-index
  `animationDelay`/`--i` styles, no card inside a card (inner groups become hairline-separated
  rows), no gradient other than a photo scrim, headings keep their levels (h1 once per page).
- Prefer the kit (`Button`, `ButtonLink`, `buttonClasses`, `Chip`, `SectionHeader`,
  `EmptyState`) over hand-rolled classes.
- Acceptance for every 3.x task, in addition to its own: AFTER screenshots of its routes with the
  harness (`node shoot.mjs http://localhost:3100 /tmp/tho-after <repo>/docs/design-revamp/routes.json <names>`) look
  right at 1440/768/390 with no overflow, no clipped text and no element covering another;
  keyboard Tab reaches every control with a visible ring; `npm run lint` 0 errors; `npm test` green.
- Do not commit screenshots in 3.x (Task 6.2 does). Do not edit any file another task owns.

### Task 3.1 — Discover

**Files.** `app/(customer)/discover/page.tsx`, `components/customer/discover.tsx`,
`components/customer/discover-rows.tsx`, `components/customer/filter-panel.tsx`,
`components/customer/products-browse.tsx`, `components/customer/product-category-strip.tsx`,
`components/customer/product-filter-sheet.tsx`, `components/customer/staff-invite-prompt.tsx`,
`AGENTS.md` (the two Discover sections only).

**Changes.**
- The search form is **always rendered** (delete the open/closed toggle state and the search
  `IconToggle`; keep `applySearch`, `query`, the clear-on-empty behaviour and `role="search"`).
  Layout: full width on a phone; at `tablet` and up it sits on the same row as the Salons/Products
  switch, after it, taking the remaining width; the QR link and the filter icon stay to its right.
  The field is a 12px rectangle with `border-control`, not a shadowed pill.
- The Salons/Products switch uses `SegmentedControl` styling (12px outer) or the same classes;
  keep `role="tablist"`/`role="tab"`/`aria-selected`.
- New row order inside `showSections` (salons tab): `ServicesRow` · `NearbyRow` · `OffersRow` ·
  `TopRatedRow` · `RecommendedRow` · `AvailableTodayRow`, then the existing All salons section.
- `ServicesRow` becomes one compact single-line row of `Chip`-style buttons, each with its small
  category glyph (`categoryGlyph`/`categoryIcon` from `components/ui/icons.ts`) and label,
  horizontally scrollable, `aria-pressed` on the selected one; it calls the same `onSelect`.
- `NearbyRow` title "Salons near you" (copy change approved by decision 10); it gains a `priority`
  prop passed to its first card. LCP rule: `priority` goes to the first card of the first non-empty
  row in the new order — compute it in `discover.tsx` from the data already there (`nearby`,
  `offers`, `topRated(inRange)`, `ranked`) and pass it to exactly one row.
- `OffersRow` banner: delete `animate-offer-in`, `animate-offer-drift`, `animate-offer-sheen` and
  `animate-offer-stamp` usages (and the sheen element); keep the scrim; its pills lose
  `uppercase` and `backdrop-blur` (solid `bg-canvas`, and the dark one `bg-ink`).
- All `motion-safe:animate-card-in` and per-index delay styles go (`discover.tsx`,
  `discover-rows.tsx`).
- `FilterPanel`: star rows and chips as in the kit; the desktop sidebar keeps `rounded-md` and a
  hairline, no shadow.
- `AGENTS.md`: rewrite "Discover leads with the offer" and its subsection on the banner's four
  animations to state the new order, the always-visible search, the LCP rule and that the banner
  has no animation (decision of 2026-12-23). Keep the "Book again is gone" subsection untouched.

**Must not change.** `app/(customer)/discover/page.tsx` data reads and their order, URL params
(`q`, `tab`, `category`, filters), `apply`/`router.push` behaviour, product browse logic.

**Acceptance.** At 390 the first screen shows: location line, Salons/Products switch, the search
field, the category chip row and the top of "Salons near you". When no location fix exists the
nearby row behaves as it does today (it renders what it renders now; do not invent copy). Network
panel: exactly one cover request has `fetchpriority=high` on load. Search submits to
`/discover?q=…` as before; selecting a category chip filters as before.

**Tests.** `lib/discover-logic.test.ts`, `lib/recommendations.test.ts`, `lib/available-today.test.ts`
green (no change expected). **Commit.** `feat(discover): search first, one category row, nearby before promos`

### Task 3.2 — Salon lists

**Files.** `app/(customer)/salons/page.tsx`, `app/(customer)/salons/[...place]/page.tsx`,
`app/(customer)/top-rated/page.tsx`, `app/(customer)/recommended/page.tsx`,
`app/(customer)/saved/page.tsx`, `components/customer/all-salons-list.tsx`,
`components/customer/salon-grid.tsx`, `components/customer/recommended-list.tsx`,
`components/customer/place-faq.tsx`.

**Changes.** Sort chips stay chips; the three `rounded-full` decorations in
`salons/[...place]/page.tsx` that are not chips/badges/avatars become `rounded-control` or go;
`animate-card-in` and delays removed (`salon-grid.tsx`, `saved/page.tsx`); FAQ accordion rows are
hairline-separated rows, not cards; no eyebrows.

**Must not change.** Sort values, place resolution, SEO metadata and JSON-LD on the place page.

**Acceptance.** `/salons`, `/salons/thimphu`, `/top-rated`, `/recommended`, `/saved` (customer):
grids arrive at once, cards at 14px, sort chips work. **Tests.** `lib/places.test.ts`,
`lib/place-copy.test.ts`, `lib/salon-filters.test.ts` green. **Commit.**
`feat(customer): quiet salon list pages`

### Task 3.3 — Map pins with rating and selection

**Files.** `app/(customer)/map/page.tsx`, `components/customer/map-view.tsx`,
`components/customer/salon-map.tsx`, `app/globals.css` (the `.salon-bubble` / map block only).

**Changes.**
- `bubbleIcon(business, selected)` returns HTML for a column: the existing bubble (photo over a
  **flat** `palette.from` fill, initial as today) and under it a rating tag: star glyph (inline
  SVG, `fill: var(--color-star)`) plus `business.avgRating.toFixed(1)`, or `New` when `avgRating`
  is null. All interpolated text through `esc()`.
- Selected: size 56 instead of 44 (existing constants), ring `var(--color-rausch)` 3px (as
  today), tag inverted (`--color-ink` background, white text), `zIndexOffset` 1000 (as today).
  Unselected tag: `--color-canvas` background, ink text, `shadow-card` values.
- `iconSize`/`iconAnchor` account for the tag height so the bubble's centre stays on the
  coordinate (anchor x = width/2, y = bubble size/2).
- `alt` on `Marker`: `${b.name}, rated ${rating}` or `${b.name}, new` (Leaflet applies it to the
  marker element).
- CSS in the map block: a `.salon-pin` column wrapper and a `.salon-pin-tag` style; delete the
  `salon-pop` animation from `.salon-bubble` and the `@keyframes salon-pop` block. Map controls in
  `map-view.tsx` (search field, filter button, preview card) follow the kit: field 12px with
  `border-control`, icon buttons circular, preview card 14px, no blur.

**Must not change.** Tile URL and attribution, `ssr: false` boundary, selection logic
(`Choice`), panning, the user dot, the list rail behaviour.

**Acceptance.** `/map` at 1440: every pin shows a rating or "New"; click one: it grows, its ring
turns rausch, its tag turns dark, the list highlights the same salon; click the map: selection
clears. At 390 the same. Markup check in devtools: no unescaped salon text inside the icon HTML.

**Tests.** `lib/geo.test.ts` green. **Commit.** `feat(map): pins carry their rating and a clear selected state`

### Task 3.4 — Salon page

**Files.** `app/(customer)/salon/[id]/page.tsx`, `components/customer/salon-gallery.tsx`,
`components/customer/salon-section-nav.tsx`, `components/customer/salon-services.tsx`,
`components/customer/salon-shop.tsx`, `components/customer/salon-booking.tsx`,
`components/customer/walk-in-card.tsx`, `components/customer/loyalty-card.tsx`,
`components/customer/share-button.tsx`, `components/customer/message-salon-button.tsx`.

**Changes.** Section nav: solid `bg-canvas` with hairline, no blur. Services: one list with
hairline separators inside the section (no per-row card); the gender and category filters become
one chip row (gender chips, a 1px divider, category chips), each keeping its current state and
handler; uppercase group labels ("HAIR") become sentence case. Walk-in and booking panels: not
cards inside the column — the sticky booking panel is the only raised surface (`shadow-card`, no
border); the walk-in block is a plain section with a hairline above. At 390 the sticky bar must not
cover content: the page pads its bottom by the same clearance the bar uses
(`--booking-cta-clearance` from `booking-summary.tsx`, fallback `--cta-clearance`). Loyalty card:
keeps `StampCard` (milestone motion).

**Must not change.** Tab ids and anchors, JSON-LD, metadata, `Book` button targets, gallery
lightbox behaviour, report/share/favourite actions.

**Acceptance.** `/salon/<Norzin>` at 390: nothing overlaps (the walk-in heading is fully visible
above the sticky bar when scrolled to it); filters still filter; at 1440 the right rail stays
sticky under the 64px header. **Tests.** `lib/salon-copy.test.ts`, `lib/hours.test.ts` green.
**Commit.** `feat(salon): one service list, no cards in cards, no overlap on phones`

### Task 3.5 — Stylist page

**Files.** `app/(customer)/stylist/[id]/page.tsx`, `components/customer/follow-button.tsx`,
`components/customer/salon-tabs.tsx`. **Changes.** Follow button `rounded-control` (it has a
label); header block per the kit; no eyebrows. **Must not change.** Follow RPC calls.
**Acceptance.** `c-stylist` route at three widths; follow toggles for the customer.
**Commit.** `feat(customer): quiet stylist page`

### Task 3.6 — Booking flow and reschedule

**Files.** `app/(customer)/salon/[id]/book/page.tsx`,
`app/(customer)/bookings/[id]/reschedule/page.tsx`, `components/customer/booking-wizard.tsx`,
`booking-service-step.tsx`, `booking-professional-step.tsx`, `booking-time-step.tsx`,
`booking-confirm-step.tsx`, `booking-summary.tsx`, `booking-confirmed-sheet.tsx`,
`slot-picker.tsx`, `reschedule-flow.tsx` (all in `components/customer/`).

**Changes.** Step headers sentence case; the two `rounded-full` per step file become controls or
chips by role (a service or stylist choice is a `SelectTile`; a filter is a chip); the summary bar
is one raised surface; confirmed sheet keeps `ConfettiBurst`. `slot-picker.tsx` day headers lose
`uppercase`.

**Must not change.** Idempotency key handling, `create_booking`/`reschedule_booking` calls and
arguments, guards from `lib/booking-guards.ts`, `--booking-cta-clearance` measurement, the
guest-wall trigger, step order. `slot-picker.tsx` is also used by `components/owner/walk-in-form.tsx`:
change looks only.

**Acceptance.** As customer, walk Norzin's flow to the confirm step at 390 and 1440 **without
submitting** (do not create bookings against production). Reschedule page renders for an existing
booking. `/business/walk-in` (owner) still renders the slot picker. **Tests.**
`lib/booking-guards.test.ts`, `lib/booking-basket.test.ts`, `lib/calendar-logic.test.ts` green.
**Commit.** `feat(booking): quieter steps, slot rectangles`

### Task 3.7 — Bookings

**Files.** `app/(customer)/bookings/page.tsx`, `app/(customer)/bookings/[id]/page.tsx`,
`components/customer/bookings-list.tsx`, `booking-card.tsx`, `booking-actions.tsx`,
`cancel-booking-button.tsx`, `review-booking-button.tsx`, `review-sheet.tsx`.

**Changes.** Booking cards 14px, status as `StatusPill`, no uppercase date labels; detail page:
one column of sections separated by hairlines, actions as kit buttons; the review toast "Thanks
for your review!" → "Thanks for your review".

**Must not change.** Cancel/review RPC calls, segmented filter values. **Acceptance.**
`c-bookings`, `c-booking-detail` at three widths. **Tests.** `lib/booking-status-rules.test.ts`.
**Commit.** `feat(customer): quiet bookings list and detail`

### Task 3.8 — Queue

**Files.** `app/(customer)/q/[id]/page.tsx`, `app/(customer)/queue/[entryId]/page.tsx`,
`app/(customer)/scan/page.tsx`, `components/customer/join-queue-form.tsx`, `open-in-app.tsx`,
`scan-actions.tsx`, `queue-position.tsx`, `qr-scanner.tsx`, `in-line-bar.tsx`.

**Changes.** The position number is the largest thing on the queue page (Bricolage via its
heading or `font-display`); join form choices as `SelectTile`; scanner overlay controls solid, no
`bg-obsidian` wash beyond the camera frame; `InLineBar` a solid bar with hairline, 12px button.

**Must not change.** Polling (`use-queue-line`), `join_queue` call, deep-link parsing,
`/q/[id]` path. **Do not join a queue** on production while verifying. **Acceptance.**
`c-queue-join`, `c-scan` at three widths. **Tests.** `lib/queue-logic.test.ts`,
`lib/queue-deep-link.test.ts`. **Commit.** `feat(queue): position first, quiet join and scan`

### Task 3.9 — Cart, orders and the product sheet

**Files.** `app/(customer)/cart/page.tsx`, `app/(customer)/orders/page.tsx`,
`app/(customer)/orders/[id]/page.tsx`, `components/customer/cart-view.tsx`, `cart-bar.tsx`,
`order-cancel-button.tsx`, `order-review-list.tsx`, `product-sheet.tsx`, `qty-stepper.tsx`.

**Changes.** Quantity stepper `rounded-control` with `border-control`; cart lines as hairline
rows; `CartBar` solid with hairline; order detail sections not nested cards. **Must not change.**
Cart persistence and re-pricing, `place_order` arguments. **Do not place an order** while
verifying. **Acceptance.** `c-cart`, `c-orders`, `c-order-detail` at three widths; a product
sheet opens from `/discover?tab=products`. **Tests.** `lib/cart.test.ts`,
`lib/order-totals.test.ts`. **Commit.** `feat(shop): quiet cart, orders and product sheet`

### Task 3.10 — Rewards

**Files.** `app/(customer)/rewards/page.tsx`, `app/(customer)/rewards/[id]/page.tsx`,
`app/(customer)/rewards/salon/[businessId]/page.tsx`, `components/customer/redemption-code.tsx`.

**Changes.** Wallet rows as one list; the redemption code keeps its uppercase **code value** (data,
not a label) but loses tracked labels around it; confirmed state keeps `ConfettiBurst`.
**Must not change.** Polling of the redemption status. **Acceptance.** `c-rewards`,
`c-rewards-salon` at three widths. **Tests.** `lib/loyalty.test.ts`. **Commit.**
`feat(rewards): quiet wallet and code screens`

### Task 3.11 — Messages and notifications

**Files.** `app/(customer)/messages/page.tsx`, `app/(customer)/messages/[id]/page.tsx`,
`app/(customer)/notifications/page.tsx`, `components/customer/chat-thread.tsx`,
`conversation-list.tsx`, `thread-safety-menu.tsx`, `notification-list.tsx`.

**Changes.** Composer field `rounded-control` + `border-control`, send button icon-only circle;
notification day labels sentence case; lists as hairline rows. **Must not change.** The sticky
composer's bottom clearance (`AGENTS.md`: a sticky element's clearance can be an accident of an
ancestor's padding — measure it at 390 after the change), attachments, safety menu actions.
**Do not send a message** while verifying. **Acceptance.** `c-messages`, `c-thread`,
`c-notifications` at three widths; composer clear of the bottom edge at 390. **Tests.**
`lib/chat-logic.test.ts`, `lib/notification-copy.test.ts`. **Commit.**
`feat(customer): quiet messages and notifications`

### Task 3.12 — Profile and auth

**Files.** `app/(customer)/profile/page.tsx`, `app/(customer)/profile/blocked/page.tsx`,
`components/customer/profile-editor.tsx`, `blocked-users.tsx`, `reminder-toggle.tsx`,
`app/(auth)/layout.tsx`, `app/(auth)/sign-in/page.tsx`, `app/(auth)/sign-up/page.tsx`, every file
in `components/auth/`.

**Changes.** Auth: delete `WarmWash` and its use; delete `shadow-cta-glow` from the submit; logo
tile stays `bg-brand-field`; `RolePicker` options are `SelectTile`-like 12px tiles; fields already
follow Task 1. Profile: section labels sentence case (the tracked uppercase labels go); rows as one
list; `reminder-toggle` switch keeps its round thumb (a switch is not a button).

**Must not change.** `safeNext`, `landAfterAuth`, sign-up metadata, guest upgrade, delete-account
flow, sign-out handler. **Do not create accounts** while verifying. **Acceptance.** `a-sign-in`,
`a-sign-up`, `c-profile`, `c-profile-blocked` at three widths; sign in still lands on `/discover`
(customer) and `/business` (owner). **Tests.** `lib/auth.test.ts`, `lib/next-path.test.ts`,
`lib/credentials.test.ts`. **Commit.** `feat(auth): plain sign-in and profile`

---

## Task 4.1 — Photographs and the moments kit (G2, parallel)

**Goal.** Licensed stand-in photographs on disk with a report, and the dealt moments copied in.

**Files.** `public/photos/*.webp` (new), `docs/design-revamp/photo-report.md` (new),
`public/assets/moments/**` (new, kit copy), `.gitignore` (one line).

**Steps.**
```bash
SK=/Users/chojaywangchuk/.claude/plugins/cache/taste-skill/taste-skill/2.5.1/skills/taste-skill
N22=/Users/chojaywangchuk/.nvm/versions/node/v22.18.0/bin/node   # the skill needs Node 22+
mkdir -p /tmp/tho-photos
$N22 $SK/scripts/photos.mjs search "barber shop" --count 8 --out /tmp/tho-photos
$N22 $SK/scripts/photos.mjs search "hair salon" --count 8 --out /tmp/tho-photos
$N22 $SK/scripts/photos.mjs search "barber scissors" --count 6 --out /tmp/tho-photos
$N22 $SK/scripts/photos.mjs search "hair clipper" --count 6 --out /tmp/tho-photos
$N22 $SK/scripts/photos.mjs search "salon chair" --count 6 --out /tmp/tho-photos
$N22 $SK/scripts/photos.mjs search "manicure" --count 6 --out /tmp/tho-photos
```
1. Open each candidate's source page and the full-size file. Keep **8 to 10** that pass
   `photos.md`'s look: subject sharp, plain colour, no readable business name, sign or logo, **no
   face presented as a customer or stylist** (hands, tools, chairs, basins, the back of a head are
   fine), one light and grade across the set. Prefer landscape for wide slots, two portrait.
2. `$N22 $SK/scripts/photos.mjs fetch <ids> --out /tmp/tho-photos`, then copy the 1200 and 2400
   (if produced) `.webp` files into `public/photos/` with plain names (`hands-clipper.webp`,
   `salon-chairs.webp`, …). Delete `public/photos/README.md`'s instruction text only if it now
   lies; otherwise leave it.
3. `$N22 $SK/scripts/photos.mjs credits --out /tmp/tho-photos --text`. If it refuses because no
   page uses the photographs yet, build the credit line by hand from `/tmp/tho-photos/.taste-skill/found.json`
   (author, licence short name, "via Wikimedia Commons").
4. `docs/design-revamp/photo-report.md`: a table, one row per file — file, subject, author,
   licence, source page URL, **"stand-in: replace with Tho's own photograph of …"**, and the
   one-line footer credit at the end. State that no real Tho salon appears.
5. Moments: `$N22 $SK/scripts/moments.mjs pick --page service --count 2 --fits section,statement --photo --history /tmp/tho-photos/history.json`.
   Write the two ids into the report's last section. Copy **unchanged**
   `$SK/assets/moments/moments.js`, `$SK/assets/moments/lib.js` and each dealt
   `$SK/assets/moments/<id>/` folder into `public/assets/moments/` (read `moments.js` for any other
   file it imports and copy that too, unchanged).
6. `.gitignore`: add `/.taste-skill/`.

**Must not change.** Anything in `app/`, `components/`, `lib/`. Kit files are never edited.

**Acceptance.** 8 to 10 photographs, each listed with licence and source; `diff -r` of each copied
kit file against `$SK/assets/moments/` is empty; `npm run build` still passes (the `@source not`
line from Task 1 keeps Tailwind out of the kit).

**Commit.** `feat(marketing): licensed stand-in photographs and the dealt moments kit`

## Task 4.2 — Marketing chrome and kit components (G3, parallel)

**Files.** `components/marketing/site-header.tsx`, `components/marketing/site-footer.tsx`,
`components/marketing/ui/button.tsx`, `components/marketing/ui/section.tsx`,
`components/marketing/ui/store-badges.tsx`, `components/marketing/ui/supporter-credit.tsx`,
`components/marketing/waitlist-cta.tsx`, `components/marketing/waitlist-provider.tsx`,
`components/marketing/waitlist-form.tsx`, `app/(marketing)/layout.tsx`,
`app/(marketing)/(documents)/layout.tsx`, `app/marketing-tokens.css`, `lib/marketing/content.ts`
(`nav` and `signIn` keys only), `MARKETING.md`.

**Changes.**
- Header: solid `bg-canvas`, bottom hairline, no pill morph, no `backdrop-blur`, no magnet
  (`motion` springs), no scroll progress bar; the CTA is **Find a salon**, a link to
  `brand.appPaths.discover` (`/discover`), not the waitlist. Delete the `{ label: "Find a salon",
  href: "/#find" }` entry from `nav` (the button is the same action; the taste gate fails a third
  copy of one action on the first screen); the other nav items are unchanged. Mobile menu:
  full-screen, rows in Inter, the CTA at the bottom is Find a salon.
- `ui/button.tsx`: `rounded-control`; the `light` variant drops `backdrop-blur-md` and becomes a
  solid white button; `ghost` ring uses `ring-control`.
- `ui/section.tsx`: the section heading component loses its eyebrow (delete the eyebrow prop's
  rendering; callers keep compiling — the prop can stay optional and unused until Task 6.1).
- Store badges: 12px rectangles (`rounded-control`), still `bg-ink`; the switch on
  `brand.stores` is unchanged (empty → waitlist modal).
- Supporter credit: no entrance animation, no uppercase.
- Footer: no uppercase headings, no motif (remove any `bhutan.tsx` import from this file),
  space for the photo-credit line (a `credits` string read from `content.ts` `footer`, added by
  Task 4.3; render nothing while it is absent).
- `app/(marketing)/layout.tsx`: render, before `{children}`, an inline script element (React 19
  renders it in the server HTML) whose text is the kit's head line:
  `document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700)`.
  In `app/marketing-tokens.css` add the entrance CSS: under `html.m-enter:not(.m-enter-done)`,
  direct children of `[data-enter]` start at opacity 0 and 12px down and transition to rest over
  600ms with the `--ease-out-expo` curve; under `prefers-reduced-motion` no transform. Without
  script the class is never set, so nothing is hidden.
- `MARKETING.md`: replace "The one runtime network call" section's waitlist paragraph and the
  editorial-layer rule as spec §6 says (main action Find a salon; waitlist only at `/waitlist`,
  the badges while `brand.stores` is empty, and the modal they open; marketing uses product shape
  tokens).

**Must not change.** `lib/marketing/waitlist.ts`, the `join_app_waitlist` call, the modal's
focus handling, `brand.*` values, footer legal links.

**Acceptance.** `/` and `/for-salons` at three widths: header solid at every scroll position, the
header CTA reads "Find a salon" and lands on `/discover`; App Store badge still opens the waitlist
modal; Escape closes it. `grep -rn "backdrop-blur\|uppercase" ` over the listed component files
returns nothing. **Commit.** `feat(marketing): solid header, Find a salon as the one action`

## Task 4.3 — Homepage: hero, structure, device frames, copy

**Files.** `app/(marketing)/page.tsx`, `components/marketing/hero.tsx`,
`components/marketing/two-ways.tsx`, `components/marketing/queue-live.tsx`,
`components/marketing/download-band.tsx`, `components/marketing/service-marquee.tsx` (delete),
`components/marketing/ui/device-frame.tsx` (new), `public/marketing/*.jpg` (new app screenshots),
`lib/marketing/content.ts` (`hero`, `twoWays`, `queueSection`, `download`, `footer.credits`
keys), `app/marketing-tokens.css` (frame CSS only if a utility cannot express it).

**Steps.**
1. App screenshots (production server, after G3 landed): with a small Playwright script (reuse the
   harness's sign-in code) capture **viewport-only** at 390x844, device scale factor 2:
   `/salon/norzin-salon-and-spa-0b000000-0000-4000-8000-000000000001` →
   `public/marketing/app-salon.jpg`; its `/book` page as customer at the time step if reachable by
   clicks without submitting, else the service step → `app-book.jpg`;
   `/q/norzin-salon-and-spa-0b000000-0000-4000-8000-000000000001` → `app-queue.jpg`; and as owner
   `/business` at 1440x900 → `console-calendar.jpg`. Hide the guide launcher before capture
   (find its element in `components/guide/*-guide-launcher.tsx` and set `display:none` with
   `page.addStyleTag`). Check every screenshot: **only salons whose id starts `0b000000-` may be
   visible**; if a real salon's name or photo appears, re-shoot or crop.
2. `DeviceFrame` (`variant: "phone" | "laptop"`, `src`, `alt`, `priority?`): a drawn frame
   (an ink bezel drawn with a large radius, the screen image via `next/image` with explicit
   `width`/`height`). The frame is an object, not a card: no shadow beyond `shadow-card`.
3. Hero (spec §6, screen 1): `section` with `data-enter`; h1 "Book a salon or barber in Bhutan"
   (from `content.hero`, new `title` key) in `font-display`; under it the tagline
   `brand.tagline`; a fact line with the live salon count (passed from `page.tsx`, from the
   already-fetched `salonIndex`; render the count only when it is above zero) and "Free for
   customers"; actions: `ButtonLink`-style **Find a salon** to `/discover` (marketing `Button`
   with `href`), the store badges smaller, the text link "I run a salon" to `/for-salons`
   (`hero.ownerCta.href` becomes `/for-salons`). Visual: `DeviceFrame` phone with
   `app-salon.jpg` beside (1440) or under (390) a stand-in photograph from `public/photos/`. Keep
   `hero.purpose` (OG image, manifest and JSON-LD read it). Delete the `QueueCard` count-up,
   `TextReveal` use, the image zoom, the scrim gradient, `TextileRule`, the greeting/eyebrow row.
4. "Book ahead or walk in": merge `TwoWays` and `QueueLive` into one section (keep
   `two-ways.tsx`, delete `queue-live.tsx`'s render from the page; delete the file in Task 6.1 if
   unused). Two columns, each: heading, body, two points, a `DeviceFrame` phone
   (`app-book.jpg`, `app-queue.jpg`) and one stand-in photograph. If a dealt moment is
   `pinned-chapters`, mount it here per `moments.md` (host `data-moment="pinned-chapters"`, the
   steps beside one phone frame); if `word-highlight`, mount it on a one-screen statement section
   placed before Prices with the sentence "Customers never pay. Salons pay a monthly plan." (this
   is the existing claim, reworded only to drop the period-split); if `photo-chapters` or
   `picture-develops`, mount it on the photographs in this section. Load the loader once in
   `page.tsx` with a module script element pointing at `/assets/moments/moments.js` (check
   `node_modules/next/dist/docs/` for `next/script` with `type="module"`; a plain module `script`
   element is acceptable if the docs say `next/script` does not pass `type`).
5. Close: `download-band.tsx` becomes a light section: heading, "Find a salon" button, badges, the
   QR (still to `/waitlist` unless the owner confirms decision B), one stand-in photograph. No dark
   ground, no grain, no gradient. `download.eyebrow` deleted.
6. `page.tsx`: section order Hero · FindSalon · TwoWays · ForSalons · Pricing · Faq · DownloadBand;
   remove `ServiceMarquee`, `Proof` (its numbers move into FindSalon in Task 4.4; until then keep
   `Proof` rendering if 4.4 has not landed — 4.4 removes it), `MotifDivider`. Add to `metadata`:
   `other: { "page-type": "software", "site-kind": "software" }`.
7. `content.ts`: replace every Unsplash `u(...)` image in the keys this task owns with
   `/photos/<file>.webp` and new alt text written for the actual picture; add `footer.credits`
   with the line from Task 4.1.

**Must not change.** `getSalonIndex`, `revalidate`, JSON-LD blocks, `hero.purpose`, FAQ data,
`WaitlistProvider`, `/waitlist`.

**Acceptance.** `/` at 1440: hero alone on the first screen with h1, fact line, Find a salon and the
phone; no eyebrow anywhere (`grep -n "eyebrow" components/marketing/hero.tsx` empty); the page
contains no Unsplash URL in the sections this task owns; no element has a `bg-gradient`; scripts
off (devtools): every section visible. **Tests.** `lib/seo.test.ts`, `lib/app-links.test.ts`,
`lib/store-target.test.ts` green. **Commit.** `feat(marketing): photo-led hero with the real app, one main action`

## Task 4.4 — Homepage: lower sections (parallel with 4.5)

**Files.** `components/marketing/for-salons.tsx`, `components/marketing/pricing.tsx`,
`components/marketing/faq.tsx`, `components/marketing/find-salon.tsx`,
`components/marketing/search-bar.tsx`, `components/marketing/search-panel.tsx`,
`components/marketing/salon-card.tsx`, `components/marketing/proof.tsx`,
`app/(marketing)/page.tsx` (remove `Proof` only), `lib/marketing/content.ts` (`search`,
`results`, `forSalons`, `proof`, `pricing` keys only).

**Changes.**
- FindSalon: the search bar is a 12px rectangle row of three fields with `border-control`, not a
  slab pill; the proof numbers (salons, treatments, stylists, towns from `proof.tsx`'s existing
  computation) render as one fact line under the heading; no eyebrows (`search.eyebrow` deleted).
- ForSalons section (home): one screen, the `console-calendar.jpg` in a laptop `DeviceFrame`, the
  four points as a plain list (no icon tiles, no 14 pills), action "See plans for salons" →
  `/for-salons`. Delete its eyebrow.
- Pricing: the Nu 0 customer panel's action becomes **Find a salon** → `/discover` (replaces
  `WaitlistCta`); plan actions link to `/for-salons#start`; the "most salons pick this" badge stays
  a badge without uppercase or tracking; cards 14px, `shadow-card` or border (not both); delete
  `shadow-lift`.
- FAQ: rows separated by hairlines; the open/close control an icon-only circle; content unchanged.
- Salon card: 14px, rating per the kit, no gradient.

**Must not change.** Search logic (`lib/marketing/search.ts`), salon links, FAQ text and its
JSON-LD, plan prices and features, the four "customers never pay" placements.

**Acceptance.** `/` at 390: no horizontal scroll at 320; search returns results and a card links
to `/salon/<slug>`; pricing shows Nu 0 panel and three plans. **Tests.** none new; `npm test`
green. **Commit.** `feat(marketing): plain finder, owner teaser and prices`

## Task 4.5 — `/for-salons`, `/app`, `/waitlist`, documents (parallel with 4.4)

**Files.** `app/(marketing)/(documents)/for-salons/page.tsx`, `app/(marketing)/app/page.tsx`,
`app/(marketing)/waitlist/page.tsx`, `app/(marketing)/(documents)/help/page.tsx`,
`app/(marketing)/(documents)/privacy/page.tsx`,
`app/(marketing)/(documents)/delete-account/page.tsx`,
`app/(marketing)/(documents)/legal/terms/page.tsx`,
`app/(marketing)/(documents)/legal/content-policy/page.tsx`. **Not** `content.ts`.

**Changes.** `/for-salons`: hero with the h1 it has and `console-calendar.jpg` in a laptop frame
(`DeviceFrame` from 4.3); the five "how it works" points each beside a relevant owner screenshot
if one exists in `public/marketing/`, else text only; plans; FAQ; the start section gets
`id="start"` and its WhatsApp and email links become real buttons (WhatsApp primary). Add
`metadata.other` page-type/site-kind `software`. `/app` and `/waitlist`: remove tracked uppercase
labels (`waitlist/page.tsx:55`, `app/page.tsx:130`), 12px buttons. Documents: remove gradients
(`privacy`, `delete-account` use `bg-gradient`), keep text exactly.

**Must not change.** Any legal text, JSON-LD, metadata titles and descriptions, `/app` UA
forwarding logic (`lib/store-target.ts`).

**Acceptance.** Three widths of `m-for-salons`, `m-app`, `m-waitlist`, `m-help`, `m-privacy`; the
waitlist form still submits (use an address you control, or do not submit; never a real
stranger's). **Commit.** `feat(marketing): owner page with the real console, plain documents`

## Task 4.6 — The taste-skill gate on the built pages

**Files.** Whatever the gate's findings require inside `components/marketing/`,
`app/(marketing)/`, `app/marketing-tokens.css`, `lib/marketing/content.ts`;
`.taste-skill/waivers.json` is git-ignored — copy its content into the report.
`docs/design-revamp/photo-report.md` (append the gate section).

**Steps.**
```bash
npm run build && npm run start -- -p 3200     # keep it running; rebuild before each round
SK=/Users/chojaywangchuk/.claude/plugins/cache/taste-skill/taste-skill/2.5.1/skills/taste-skill
N22=/Users/chojaywangchuk/.nvm/versions/node/v22.18.0/bin/node
$N22 $SK/scripts/gate.mjs --start http://localhost:3200/ --kind software --category "salon and barber booking app" --primary "Find a salon"
$N22 $SK/scripts/gate.mjs        # a round; fix, rebuild, restart, repeat (3 rounds at most)
$N22 $SK/scripts/gate.mjs --start http://localhost:3200/for-salons --new --kind software --category "salon management software" --primary "Message us on WhatsApp"
$N22 $SK/scripts/gate.mjs
```
Run every check in the foreground, one at a time. Fix every FAIL you can within decision 9 (never
add an effect, a dark ground or a scene to clear a check). A FAIL that contradicts a product-owner
decision or real client data (the real WhatsApp number in the footer, `phone-number`) is waived in
`.taste-skill/waivers.json` with a reason of 12+ characters; at most five waivers per page.

**Acceptance.** Each page's last line is `GATE: PASS` or `GATE: OPEN`; the report section lists the
`GATE:` line, every waiver with its reason, every open FAIL, the dealt moments, the photographs (all
stand-ins) and what could not be checked. `npm run lint`/`test`/`build` green. **Commit(s).**
`fix(marketing): taste-gate round N findings` per round with changes, then
`docs(marketing): record the gate result`.

## Task 5 — Owner and staff spot-check (G5)

**Goal.** Pass 2 is not started, but owners must not get a broken console from shared changes.

**Files.** `docs/design-revamp/screens/after/o-*.jpg`; fixes only where a shared change broke an
owner page: the shared component (preferred) or the minimal owner file. No owner re-layout.

**Steps.** Shoot `o-calendar o-queue o-insights o-settings o-services o-walk-in o-clients` into
`docs/design-revamp/screens/after/` and compare with `before/`. Look for: overflow or clipped text
at 390/768/1024/1440 (add 1024 by hand for the console breakpoint), controls that lost their
edges, headings that grew past their box with the new face, the header at 1024, segmented
controls, slot picker, status pills, sheets. `/staff` has no seeded account: read
`app/staff/*` for direct use of the changed kit and note it as unchecked.

**Acceptance.** A "Owner spot-check" section appended to this plan's status block listing each
route, what changed visually, and each fix with its commit. **Commit.**
`fix(owner): keep the console intact under the revamped kit` (or `docs(owner): spot-check after
the revamp` if nothing needed fixing).

## Task 6.1 — Remove what the revamp orphaned

**Files.** `app/globals.css`, `app/marketing-tokens.css`, `components/marketing/ui/section.tsx` (drop the unused eyebrow prop),
and `components/marketing/**` only for deletions.

**Changes.** For each of these, delete the declaration **only if**
`grep -rn "<name>" app components lib` (excluding `docs/`) finds no use: theme tokens
`--animate-card-in`, `--animate-offer-in`, `--animate-offer-stamp`, `--animate-offer-sheen`,
`--animate-offer-drift`, `--animate-nav-row`, `--animate-marquee`, `--animate-marquee-slow`,
`--animate-draw-x` and their keyframes; utilities `warm-wash`, `shadow-cta-glow`, `grain`,
`mask-edges`; colours `--color-saffron`, `--color-saffron-soft`, `--color-maroon`, `--color-jade`,
`--color-obsidian`, `--color-obsidian-soft`, `--color-canvas-deep`, `--color-sand`; radii
`--radius-slab`, `--radius-slab-lg`. Delete the files `components/marketing/ui/bhutan.tsx`,
`ui/count-up.tsx`, `ui/marquee.tsx`, `ui/text-reveal.tsx`, `ui/reveal.tsx`,
`ui/parallax-image.tsx`, `ui/rail.tsx`, `service-marquee.tsx`, `queue-live.tsx`, `proof.tsx` only if
nothing imports them. Keep `shadow-lift` (the guide uses it) and `stamp-in`, `confetti-fly`,
`shimmer`, `nav-reveal`. Rewrite the comments that described deleted things (the four offer
animations, the kira rule, the woven motif).

**Acceptance.** `npm run build` passes; `npm run lint` 0 errors; a grep for each deleted name in
`app components lib` is empty. **Commit.** `refactor(web): remove tokens and parts the revamp orphaned`

## Task 6.2 — AFTER screenshots and the final check

**Steps.** Production build, `npm run start -- -p 3100`, the harness over all of `routes.json` into
`docs/design-revamp/screens/after/`. `npm run lint` (0 errors, the 3 known warnings), `npm test`
(1272 + the new cases, all green), `npm run build` (route count equal to `baseline.md`). The route
sweep from `AGENTS.md` ("A green gate cannot catch a broken route"): for each route in
`find app -name page.tsx` reachable by the two seeded roles, status 200 and an `h1` or an
`EmptyState` title. Append a status block at the end of this plan: what shipped per task (SHA),
numbers, open items (decisions A–E, gate waivers, stand-in photographs to replace).

**Commit.** `docs(design): AFTER screenshots and the pass-1 status`

---

## Reviewer checklist (Opus, per task)

Run on the task's diff (`git show <sha>`), with the BEFORE and AFTER screenshots of its routes.

1. **Scope.** Only the task's listed files changed. No change under `lib/api/`, no Supabase call,
   RPC name or argument, route, `searchParams` key, server action or data read added or removed.
   `package.json`/`package-lock.json` untouched.
2. **Decisions.** Pills only on chips, status badges, avatars, dots, map pins and icon-only
   buttons; text buttons and fields are 12px with a `#949494` edge; cards 14px; no card inside a
   card; no `uppercase` tracked labels; no `backdrop-blur`; no gradient other than a photo scrim or
   the carousel edge fade; no new hue; no emoji or exclamation mark in UI copy.
3. **Type.** h1/h2 render in Bricolage, body in Inter; no `font-variation-settings`; no serif.
4. **Motion.** No entrance on lists, no per-index delays; milestone motion intact (stamp-in,
   confetti on booking confirmed and redemption); reduced motion shows the end state.
5. **Accessibility.** Every icon-only control has a name; focus ring visible; targets ≥ 48px in
   the product; contrast of muted text on its ground ≥ 4.5:1; map pin names carry the rating.
6. **Behaviour preserved.** Handlers, `aria-*`, roles, focus traps, idempotency keys, polling,
   sticky clearances unchanged unless the task says so; the reviewer opens the page and uses the
   control the task restyled.
7. **Copy.** Only the strings the task names changed; `lib/marketing/content.ts` still holds all
   marketing copy; "customers never pay" still in its four places; no salon plan called free; no
   prices changed.
8. **Comments and docs.** Comments that described removed behaviour are rewritten; no utility
   prefix followed by an opening square bracket in any comment or Markdown; `AGENTS.md`,
   `MARKETING.md`, `docs/design.md` updated where the task says.
9. **Marketing only.** No real salon's photograph or name in marketing visuals (ids must start
   `0b000000-`); every photograph listed as a stand-in with licence and source; kit files in
   `public/assets/` byte-identical to the skill's; gate result and waivers reported.
10. **Gates.** `npm run lint` 0 errors, `npm test` green with the stated counts, `npm run build`
    passes; screenshots at 1440/768/390 show no overflow, overlap or clipped text.

## Status

(Filled in by Tasks 5 and 6.2.)

### Owner spot-check (Task 5, 2026-12-24)

Production build at 8910ca2, demo owner on Norzin Salon & Spa. Each route was shot at
1440/768/390 and compared with `before/`, then again at 1024 (no `before/` set at that width).
Read-only: sheets and views were opened, nothing was submitted.

**Result: no shared change broke an owner page, so there is no fix commit.** No route has
horizontal page overflow at 390, 768, 1024 or 1440, and no control lost its edge.

Changes seen on all seven routes: the header is solid with a hairline and 64px tall (the nav
fits at 1024), h1 and h2 render in Bricolage, and kit buttons and fields are 12px, fields and
outlined buttons with the darker control edge.

| Route | What changed beyond the above | Fix |
|---|---|---|
| `/business` (`o-calendar`) | Segmented control is squared to 12px. Day, Week and List views hold. | none |
| `/business/queue` | Show QR and No-show have the darker edge. Add walk-in and QR sheets open and fit. | none |
| `/business/insights` | Headings only. Trend chips stay pills. | none |
| `/business/settings` | Headings and the Delete account edge. Row cards are unchanged. | none |
| `/business/services` | Custom service button is 12px. Add service sheet and catalogue open. | none |
| `/business/walk-in` | Inputs, select and slot buttons have the darker edge; the slot grid holds at 390 and 1024. | none |
| `/business/clients` | Headings only. Status pills and filter chips stay pills. | none |

`/staff` was **not checked in a browser** (no seeded account). From the source, it uses these
changed kit parts directly: `AppHeader`, `SignOutButton` (the kit button), `SegmentedControl`,
`SectionHeader` and `ErrorState`, and it shares `OwnerBookingCard` with the calendar list.

Left for pass 2, none caused by this pass:

- `Sheet` adds no body padding, and the Add walk-in, Add service, salon switcher and QR sheets
  supply none, so their content touches the sheet edge. `components/owner` and `sheet.tsx` are
  untouched by this branch; the darker field edges make it easier to see.
- Hand-styled owner and staff link-buttons (Browse common services, booking detail contacts,
  the not-linked page) are still 8px with a hairline, next to 12px kit buttons.
- The staff header tabs are still tinted pills.
- The Add service sheet's photo placeholder renders short, and the calendar summary's
  "appointments" label is cut at 390.

### Pass 1 status (Task 6.2, 2026-12-24)

Built on `design/revamp` from 71e1ad5. Not pushed, merged or deployed.

| Task | What shipped | Commits |
|---|---|---|
| 0 | BEFORE screenshots, harness, baseline | 6dd85eb, 4af3f07 |
| 1 | Tokens, Bricolage headings, 12px controls, 3:1 control edges | 0edabfc, 992b80c |
| 2.1 | Solid header, quiet nav and footer | 396bc4d, 836f4a1, 9e4e02b |
| 2.2 | One 14px card family, solid controls on photographs | 79ecda4, 5bbdc1a |
| 2.3 | Pills only for chips and badges | bad2b63, 2a96799 |
| 3.1 | Discover | d7e8f9b, 991987c, a779da6 |
| 3.2 | Salon lists | 4a9998d, b890240 |
| 3.3 | Map pins with rating and selection | 18adc0f, 3dc0865, 52c91c0 |
| 3.4 | Salon page | 542465b, 2433165, 4e09447 |
| 3.5 | Stylist page | 519de94 |
| 3.6 | Booking flow and reschedule | 754b3e5, 87b6275, 06bd843 |
| 3.7 | Bookings | 19c5c5e |
| 3.8 | Queue | a66c415, f14fda4 |
| 3.9 | Cart, orders, product sheet | 2c4ff5f |
| 3.10 | Rewards | 75851a0 |
| 3.11 | Messages and notifications | 2f12eed, 2576930, 3965562 |
| 3.12 | Profile and auth | 8225ff6, 7584198 |
| 4.1 | Stand-in photographs and moments kit | 29a9a4d, a61f546 |
| 4.2 | Marketing chrome | 170c5aa, 8c1f51e |
| 4.3 | Homepage hero and structure | aa5b1d0 |
| 4.4 | Homepage lower sections | b3fed45 |
| 4.5 | `/for-salons`, `/app`, `/waitlist`, documents | 19cbf24 |
| 4.6 | Taste-skill gate | 0e9c0da, 85d8e94, 035fb34, c298eae, 8910ca2 |
| 5 | Owner and staff spot-check | c30bcdf |
| 6.1 | Orphans removed | 571a645 |
| 6.2 | AFTER screenshots, sweep, this status | this commit |

**Numbers, at 571a645.** `npm run lint` 0 errors, 3 warnings. `npm test` 1273 passed in 57
files (baseline 1272). `npm run build` passes with 82 routes, equal to the baseline. AFTER set:
40 routes at 1440/768/390 in `docs/design-revamp/screens/after/` (git-ignored), no image wider
than its viewport. They were reviewed mostly at 390, plus a set at 1440, not one by one. The 768
images were not looked at.

**Route sweep** (signed out, customer, owner): every visited route answered 200 with an `h1` or
an `EmptyState` title and no error page, except as noted here:

- `/sign-in`, `/sign-up` and `/business/staff/new` have no `h1`; the signed-in join screen at
  `/q/[id]` has neither. `AGENTS.md` already allows a missing `h1` on `/q/[id]`.
- `/account/blocked` opened with no `reason` shows "We couldn't load your account". That is
  the page's own fallback copy for an unknown reason, not a fault.
- `/staff` and `/staff/schedule` send the owner to `/business`; there is no seeded staff account.
- Not visited, no link for the seeded accounts: `/rewards/[id]`, `/queue/[entryId]`,
  `/business/bookings/[id]`, `/business/orders/[id]`.
- A customer lands on `/discover` after sign-in and an owner on `/business`.

**Harness gap, fixed in review.** `routes.json` gave `c-queue-join` and `c-book` a name-and-id
address, which those two routes do not accept (the app links them with the bare salon id), so
BEFORE shows "This page isn't here" for both (with two THO headers, a pre-existing not-found fault left for pass 2). `routes.json` now uses the
bare id, and the AFTER shots under those names are the real pages; they have no usable BEFORE.

**Open: decisions for the owner** (spec §9).

- A. Icon-only buttons stayed circles. Confirm.
- B. `brand.stores` is still empty: the homepage badges say "Coming soon" and open the waitlist,
  while `/app` already offers both store links. Fill it if both listings are public.
- C. Applied: the h1 is "Book a salon or barber in Bhutan".
- D. The site still says Nu 399 / 699 / 1,499, not the December prices.
- E. Settled: screenshots stay out of git.

**Open: taste-skill gate** (`docs/design-revamp/photo-report.md`). Both pages ended OPEN, not
PASS: `/` with 49 FAILs, `/for-salons` with 32. Waived: the WhatsApp number, the `/app` bot
check, the photo credit line, muted-text contrast (home only), headings copy, and no moment on
`/for-salons`. The pinned section in motion, a real phone and the full-run checks were not done.

**Open: stand-in photographs.** All eight in `public/photos/` are Wikimedia Commons stand-ins and
need the credit line until replaced; the table is in `photo-report.md`.
`public/assets/moments/picture-develops/` is now unused.

**Open: pass 2.** The owner and staff list above (Task 5).
`queueSection` in `lib/marketing/content.ts` has had no reader since `queue-live.tsx` was
deleted; it was left because 6.1 does not reach `lib/`.
