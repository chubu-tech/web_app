# The marketing site — page architecture, animation map, launch checklist

> Was `landing_page/README.md`. Kept because the animation map and the pre-launch checklist
exist nowhere else. Same path caveat as `MARKETING.md`.
>
> **Out of date since the 2026-12 design revamp:** the marquee, woven motif, reveal,
> count-up, parallax and queue components it describes are deleted. `docs/DESIGN.md`
> wins where they disagree.

The public marketing site. One route, statically served — no API routes, no
auth, no runtime network calls. The platform is **Bhutan Salons**; the app you
download is **Tho**.

- Next.js 16 (App Router, Turbopack) · React 19 · TypeScript
- Tailwind CSS v4 (tokens in `app/globals.css`, no `tailwind.config`)
- `motion` (Framer Motion 12) for animation, `lucide-react` for icons
- Statically prerendered — the landing page ships as static HTML
- Real salons, read from Supabase **at build time** and inlined (see below)

## Related repos

This used to live inside the product repo as `tho/web/`. It is now standalone.

| Repo | What's in it |
|---|---|
| [`chubu-tech/tho`](https://github.com/chubu-tech/tho) | The Flutter app + Supabase backend. **Source of truth for anything factual on this page** — plan prices and features come from `app/lib/business/plans/plans_config.dart`. |
| [`chubu-tech/admin_dashboard`](https://github.com/chubu-tech/admin_dashboard) | The internal operator console (`../admin`). It is not, and will not be, routes in this app. |

## Run

```bash
cd landing_page
npm install
cp .env.example .env.local
npm run dev      # http://localhost:3000
npm run build    # production build (also typechecks)
npm run lint
```

## The salon data

The "Find a salon" band (`components/find-salon.tsx`) lists **real salons**.

| Variable | Notes |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | The `tho` project |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable key — safe to expose; RLS is the gate |

`lib/salons.ts` reads them **once at build time**, and `app/page.tsx` sets
`revalidate = 3600`, so `/` stays prerendered static HTML (confirm with
`npm run build` — the route must print `○ (Static)`) and no request happens on
load. Everything read is anon-readable by policy; there is no service-role key
here and there must never be one.

Without the env vars the build still succeeds — the band renders a short
"not available" note instead. Filtering lives in `lib/search.ts` and runs
entirely in the browser over the inlined data.

Two behaviours worth knowing before changing them:

- **Blank fields never exclude a salon.** Missing hours or services put a salon
  under "Might also suit" rather than hiding it.
- **"When" filters on opening hours, not free slots** — there is no public
  availability lookup, so the copy must not imply one.

## The link into the app — currently none

**There is no longer any link off this site.** The "Sign in" button is removed until
`../tho_web` is deployed, from all three places it appeared: the header bar's pill, the
mobile sheet's footer and the footer's quick-links row. Every link on the site is now
same-origin.

The reason is not tidiness. `brand.appUrl` falls back to `http://localhost:3000` when
`NEXT_PUBLIC_APP_URL` is unset, and it is inlined at `next build` — so a production build
made without that variable shipped a primary CTA pointing at **the visitor's own
machine**. Not a 404 on a known host: a connection-refused screen, or on a phone whatever
else answers on that port.

`signIn` in `lib/content.ts` is kept, unreferenced, with the restore written on it. To
put the button back:

| Variable | Notes |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Origin of the web app. Defaults to `http://localhost:3000` |

1. Set `NEXT_PUBLIC_APP_URL` **and rebuild** — being `NEXT_PUBLIC_`, it is frozen into
   the bundle at `next build`, so a redeploy of the same bundle keeps the old value.
   Locally both apps run `next dev` on 3000, so whichever starts second gets 3001; if
   that is tho_web, put `NEXT_PUBLIC_APP_URL=http://localhost:3001` in `.env.local`.
2. Re-add the three render sites. Each carries a comment naming `signIn` and the layout
   notes that were learned the hard way — read them before rewriting the markup.

Two facts that still hold whenever it returns: one label serves both audiences, because
tho_web's `/sign-in` picks the landing route from the account's role (owner →
`/business`, customer → `/`); and no `?next=` is sent, because tho_web's `safeNext` drops
absolute URLs, so a parameter pointing back at this site could not work.

## Page architecture

Nine blocks, in the order a first-time visitor needs them:

| # | Block | Job |
|---|---|---|
| 1 | `hero.tsx` | What this is, in one sentence — copy on the left, photography on the right, with a white live-queue card floating on it |
| 2 | `service-marquee.tsx` | What you can book (category strip) |
| 3 | `find-salon.tsx` | Real salons, searchable — the pill search bar and the card grid it narrows |
| 4 | `two-ways.tsx` | The two ways to use it: book ahead, or walk in and scan |
| 5 | `queue-live.tsx` | The virtual queue, actually moving |
| 6 | `for-salons.tsx` | The owner side — one sticky screen, four features |
| 7 | `proof.tsx` | Four counts of what is already live, derived from the same index block 3 searches |
| 8 | `pricing.tsx` → `faq.tsx` | What it costs, then the objections |
| 9 | `download-band.tsx` | The download, again |

**There are no testimonials, and `proof.tsx` is not a substitute for them.** Social
proof was removed on purpose (see "Before this goes live" below) because the quotes and
figures the page carried were invented. The proof band answers the same question with
counts computed at render from `SalonIndex`, so nothing in it can be a claim nobody
made. It returns `null` on an empty index rather than printing four zeroes. Real,
consented quotes belong beside it, not instead of it.

```
app/
  layout.tsx            fonts, metadata, skip-link          (repo root — shared)
  globals.css           product tokens                      (repo root — shared)
  marketing-tokens.css  the public pages' type scale, chrome height, utilities
  (marketing)/
    layout.tsx          WaitlistProvider only — no data-shell wrapper
    page.tsx            composition + JSON-LD graph
    waitlist/           the QR target — mounts no header, on purpose
    (documents)/
      layout.tsx        SiteHeader + 46rem column + SiteFooter, for all four
      help/ privacy/ legal/terms/ legal/content-policy/
components/marketing/
  site-header.tsx       floating bar that condenses to a pill, mobile sheet
  hero.tsx / service-marquee.tsx / find-salon.tsx / search-bar.tsx
  search-panel.tsx / salon-card.tsx / two-ways.tsx / queue-live.tsx
  for-salons.tsx / proof.tsx / pricing.tsx / faq.tsx
  download-band.tsx / site-footer.tsx
  ui/
    bhutan.tsx          TextileRule, MotifDiamond, MountainRule
    store-badges.tsx    App Store + Google Play buttons
    reveal.tsx text-reveal.tsx parallax-image.tsx marquee.tsx
    count-up.tsx qr-code.tsx social-icons.tsx
    button.tsx section.tsx
lib/marketing/
  content.ts        ALL copy + image URLs (single place to edit)
  heading.ts        `_accent_` / `|` heading parser (server-safe)
  salons.ts         the build-time salon index
  search.ts         browser-side filtering
  utils.ts          cn()
```

## Bhutanese design cues

Deliberately restrained — ornament only, all `aria-hidden`:

- **Kira-weave rule** (`TextileRule`) — the uneven stripe band from Bhutanese
  textiles. Opens the hero and the footer, and it is **the only place on the site
  where saffron, maroon and jade still appear.** Confining them to a woven band is
  what lets every other surface hold to one accent without the brand losing its
  voice.
- **Woven diamond** (`MotifDiamond`) sits inside each chip on the category strip and
  drives the divider between Pricing and the FAQ, tinted `rausch/35` rather than
  saffron.
- **Himalayan skyline** (`MountainRule`) closes the download band and the waitlist
  page.
- A Dzongkha greeting — *Kuzuzangpo la* — in rausch above the headline.

**The dzong-window arch is gone.** It framed the two pictorial cards in
`two-ways.tsx` and was the strongest architectural cue on the page. It went with the
redesign because the reference has exactly one card shape — a rounded rectangle — and
once the salon grid, the plan cards and the live board all read as that shape, two
arches in the middle of the page read as a section from another site. Restoring it is
one `@utility` in `marketing-tokens.css` plus one class; nothing else depended on it.
The reasoning is written out at the top of `two-ways.tsx`.

## SEO

- One `<h1>`; every band is a `<section aria-labelledby>` pointing at its `<h2>`
- Full metadata in `layout.tsx`: canonical, keywords, Open Graph, Twitter,
  `max-image-preview:large`
- `app/sitemap.ts` and `app/robots.ts` (add a row to the sitemap per new route)
- Build-time OG image at `app/opengraph-image.tsx`
- One JSON-LD `@graph` in `page.tsx` linking Organization → WebSite →
  SoftwareApplication (with the plan offers) → FAQPage
- Statically prerendered, `next/image` everywhere with `sizes`, alt text on
  every photo, skip-to-content link

## Design system

**`../tho/DESIGN.md` is the reference the public pages are built to**, and that is a
change: they used to carry an *editorial* layer of their own — a cream canvas, a 5rem
display clamp at weight 900, a dzong arch, a rotating gradient rim, a breathing halo,
a cursor spotlight, a light sheen. What replaced it is the system DESIGN.md describes,
with THO's palette rather than the reference's.

Six rules, and each one is load-bearing rather than a preference:

1. **One accent, spent sparingly.** Rausch `#FF385C` for accents, active states,
   dots, rules and icon tints; `--color-rausch-cta` `#E00B41` **whenever white text
   sits on it**, because white on `#FF385C` measures 3.53:1 and fails WCAG AA while
   the deeper step measures 4.89:1. Every other surface is white and ink. Saffron,
   maroon and jade survive only inside the kira rule.
2. **Three surfaces.** `canvas` `#ffffff`, `surface-soft` `#f7f7f7`, `surface-strong`
   `#f2f2f2`, separated by `hairline` `#dddddd` / `hairline-soft` `#ebebeb`. Bands
   alternate white → soft → white. **The one dark moment on the page is the closing
   call to action, and it is a photograph rather than a fill.**
3. **The radii are the product's.** `--radius-sm` 8px, `--radius-md` 14px,
   `--radius-lg` 20px, `--radius-xl` 32px in `globals.css` *are* the reference's
   `rounded.{sm,md,lg,xl}` to the pixel, so `marketing-tokens.css` declares none.
   Cards are `rounded-md`, photo slabs `rounded-lg`, every control a pill.
   `--radius-slab` (2rem) belongs to the customer shell and is no longer used out
   here.
4. **One shadow tier.** `shadow-card`, and nothing else — the reference applies that
   same definition to hover-floated cards, to the search bar at rest and to every
   dropdown. `shadow-lift` stays declared in `globals.css` for the customer shell and
   is unused on the public pages.
5. **Two button heights, ever.** 48px and 56px, label 15px/500 and 16px/500. Store
   badges and the "show salons near me" control match the 48px pill so a row of
   controls reads as one set of objects.
6. **Display type stays modest.** Weight 600, never 700+, with the hero clamped
   38→54px where it used to reach 80px at weight 900. This is the reference's central
   claim: the layout leans on photography and whitespace for hierarchy, so the type
   does not have to.

**One face: Inter**, loaded variable in the shared `app/layout.tsx` and reaching the
public pages, the customer shell and the owner console alike. The three-face stack
this section used to describe — DM Sans for body, Inter Black 900 for the hero,
Instrument Serif italic for the accent word — is gone with the loaders; emphasis in a
heading is now weight contrast (`components/marketing/ui/text-reveal.tsx`).

The type scale lives in `app/marketing-tokens.css` and is marketing-only: every token
in that file was checked to have no consumer outside `components/marketing/` and
`app/(marketing)/`. Do not add a token there that a product route would pick up — the
file is imported by `globals.css`, so it reaches every route.

### Where the public pages still diverge from `../tho/DESIGN.md`

Four places, all deliberate:

- **The filled-button colour.** The reference fills its primary button with `#ff385c`;
  THO's own system forbids that under white text on contrast grounds. Accessibility
  wins over fidelity.
- **The star.** The reference renders ratings in ink ("yellow stars feel cheap in
  travel context"); THO's `--color-star` gold is the app's single rating colour on
  every surface, and a rating that changes colour between the website and the app
  reads as a different thing.
- **Button radius.** The reference's `button-primary` is 8px. Pills throughout, per
  the brief, and the reference has pill CTAs of its own (`button-pill-rausch`,
  `search-bar-pill`, `search-orb`).
- **The display scale is clamped.** The reference states fixed pixel sizes because it
  documents a phone-and-desktop app; this is one page read at 360px and at 1440px, so
  every display step is a `clamp()`.

## Writing rules

1. **No technical words.** Never "dashboard", "admin", "analytics", "CRM",
   "roster", "storefront". Say "one screen", "your customer list", "how the week
   went". A salon owner in Thimphu should not have to decode anything.
2. **Say who pays, early and often.** The most likely misreading of this page is
   "do I pay to book?". The answer (no — only salons subscribe) appears in the
   hero chip, the pricing section's lead panel, the FAQ and the download band.
   Don't remove any of those.

Write headings with the accent syntax: `"Free to get listed. _Pay when you grow._"`
— underscored words drop to weight 400 and take the accent colour, `|` forces a line
break. (They used to become Instrument Serif italic; the face is gone, the syntax is
not.)

## Animation

Everything runs on one curve (`cubic-bezier(0.16, 1, 0.3, 1)`) so the whole
scroll feels like one motion language. **What survives is motion that shows the
product working or marks a change of state; ambient decoration is gone.**

| Where | Motion |
|---|---|
| Hero load | image un-zooms 1.08 → 1; headline rises word-by-word from behind a clip mask; kira rule wipes in; lede, free-for-customers chip, store badges and queue card stagger in |
| Hero live card | the queue position and wait time **tick down** (`#7 → #3`, `40 → 18 min`) — the clearest demo of what the app does |
| Nav — entrance | the bar drops in from `y: -80` over 900ms after a 150ms beat |
| Nav — scroll | past 28px the bar condenses into a floating pill: white at 80% with a backdrop blur, the one shadow tier, `rounded-full`, 12px clear of the top, paddings 20 → 10 vertical. 500ms on the shared curve, and it reverses on the way back up |
| Nav — read progress | a 2px rausch line pinned above the bar, spring-damped against `scrollYProgress` |
| Nav links | a 1px rausch rule grows from the left, while the label slides out of the top and an ink copy of it rises from below (400ms) |
| Nav CTA | magnetic: the pill leans up to 14×10px toward the pointer and springs back on leave. Mouse only, and off under reduced motion |
| Mobile sheet | a circle `clip-path` opens from the hamburger's corner (92% 5%) over 600ms and the five links stagger up 28px behind it; Escape closes it, focus goes to the close button and returns to the hamburger |
| Category strip | velocity-linked: it drifts on its own, speeds up as you scroll down, reverses as you scroll up, and skews slightly with the shove |
| Sections | `Reveal` / `RevealGroup` — opacity + short travel, staggered, fires once |
| Closing photo | `ParallaxImage` — spring-damped drift as the slab crosses the viewport |
| Card photos | scale to 1.04 under a fixed rounded mask on hover |
| Queue board | a 5-deep window slides along a ring every 2.6s; "You" climbs to the chair; the "two away" notification fires at position #2. Pauses when off-screen |
| Salon screen | panels slide in with a direction, the card's height animates to whatever the panel measures, and a dwell bar fills along its foot; tap a chip or the rail, **swipe the panel** (finger, mouse drag or two-finger trackpad), or use the arrow keys — any of which stops the auto-advance for good |
| Salon screen — the hand, below `lg` | A pink pointing hand under the chips presses, drags left and lifts, ~2s on to ~1s off. It is spent on first use: the same flag that stops the auto-advance collapses it away |
| Salon screen — the hand, at `lg` | The same glyph, parked on the right edge of the rail row the demo is **about to** move to, tapping it every ~2.6s and sliding down the column as the selection advances. Spent on first use as well |
| Numbers | `CountUp` on the hero card and the week figures |
| Pricing | plan cards take the one shadow tier on hover |
| Motif divider | drifts on CSS alone |
| FAQ | height-animated accordion, one open at a time |

**Effects were removed and their CSS deleted with them**, so nothing is left declared
for a call site that no longer exists: `Curtain`, `Tilt`, `Spotlight`, the `rim-card`
conic gradient and its `@property` angle, the pricing panel's breathing `glow`, and
the salon screen's `sheen`. `curtain.tsx`, `tilt.tsx` and `spotlight.tsx` are deleted
files.

**Three of that list came back**, and this paragraph used to say seven: the header's
shape-changing pill, its read-progress line and the magnetic CTA were restored on
request from `4e11786^`. None of them needed the deleted CSS — the pill and the line
are utility classes, and the magnet is two springs in `site-header.tsx` rather than
in `Button`, which stays the plain element the other ten call to actions use. See the
file's own header comment for what is verbatim and what is not.

`prefers-reduced-motion` is honoured: `useReducedMotion` drops travel and loops, and
`marketing-tokens.css` collapses all durations and iteration counts.

### The top bar floats, so nothing beneath it knows its height

The bar is `fixed` and reserves nothing. `--site-header-height` (72px below `sm`,
80px above) is still what the hero, the four documents and every `scroll-mt` gutter is
built from, and it is deliberately **not** the bar's own height any more: the bar is 88px
open and 80px condensed at `sm` and up, 80/72 below it. Measured, the condensed pill
occupies exactly the reserved 72/80 including its 12px top margin, and the open bar
is 8px taller than the reservation against a hero gutter that is 24–48px larger
again — so the two never meet and no page moved when this changed.

Four things about it are load-bearing:

- **`w-full` is gone from the bar, and it was a real overflow.** The original had
  `w-full` alongside `sm:mx-4`, which is 100% of the viewport *plus* 32px of margin
  between 640 and 1024. It never showed because the root layout's
  `overflow-x-hidden` masked it. A block-level flex container with auto width fills
  the same space minus its margins, so every state renders identically and the leak
  is gone rather than hidden.
- **The condensed flag is synced once on mount**, not only on `change`.
  `useMotionValueEvent` fires on change alone, so a reload at a scrolled position
  painted the open bar over content until the first wheel tick.
- **The CTA keeps `--color-rausch-cta` (#e00b41).** The original pill was
  `--color-rausch` (#ff385c), which is 3.53:1 under white — the AA failure `AGENTS.md`
  names as a bug already fixed once. Size, radius, weight and the magnet are the
  original's; the hue is not.
- **The magnet is on the wrapper, not in `Button`.** Translating the span that
  already carried the `sm:` breakpoint renders identically to translating the pill,
  and it leaves the other ten call to actions on the page plain elements.

Verified at 360 / 390 / 744 / 834 / 1024 / 1280 / 1440, both states, and with
`prefers-reduced-motion` at 390 and 1280: the open bar is transparent with no shadow
and 20px vertical padding (20/32/40 horizontal by breakpoint); the condensed one is
`rounded-full`, 80% white, blurred, shadowed, 12px down and 20px shorter; the CTA
appears at 640 and the inline links at 1024, where the wordmark measures 17px and the
links 15px; `#top` sits at the same document offset in both states, and the page's
own height is unchanged at all seven widths; the progress line fills 0 → 1 and is 2px
of `rgb(255, 56, 92)`; hovering a link grows the rule from 0 to 85px and moves the
label; the pill leans 6.7×4.4px toward a pointer in its corner and springs back, and
does neither under reduced motion; the sheet is `aria-modal` with focus on its close
button, five 20px/600 links, a circle reveal that becomes a plain fade under reduced
motion, and Escape closes it and hands focus back to the hamburger. All five nav
anchors land with their heading 121–288px clear of the condensed bar, on desktop and
through the sheet. All four documents render the same bar; `/waitlist` deliberately
renders none.

### The footer's Legal column now lands on this site, not in the app

Four links — Help, Terms of Service, Privacy Policy, Content policy — and until this
change **three of them rendered the customer app**. The hrefs were right and every
destination answered 200, which is why it survived: `/legal/terms` lived under
`app/(customer)/`, so pressing it from the landing page handed a signed-out reader the
product's own nav — Bookings, Messages, Saved — wrapped around a policy. They were
reachable at all only because `requireLiveAccount()` turns away a deleted or suspended
account and nothing else.

All four now live in **`app/(marketing)/(documents)/`**, a nested route group, so not
one URL moved: `/privacy` is still what both app stores have on file, `/legal/terms`
and `/legal/content-policy` are still what `TermsGate` and `ReportSheet` link to from
inside the product, and `next.config.ts` still redirects `/legal/privacy` to
`/privacy`. The layout mounts `SiteHeader`, a 46rem column and `SiteFooter` once —
`/privacy` used to write those out inside the page, which is what let the other three
drift.

Three things this settled, all measured:

- **The three that moved are now static.** They no longer call `requireLiveAccount()`,
  so they read no cookies and prerender — `○` in the build tree where they were `ƒ`.
  A suspended account can also still read the terms it is being judged against.
- **A `scroll-mt` on each page's `<article>` is load-bearing.** Reaching a document
  from inside the product is a top-level route-group change, so Next scrolls the
  changed segment into view — and `shouldSkipElement` passes over the progress line
  and the header because both are `fixed`, leaving the page's root element as the
  target. Measured on a build: `article.scrollIntoView()` lands at scrollY 136 with
  the `<h1>` at viewport 0, **underneath an 80px bar**, while `main.scrollIntoView()`
  lands at 0 — which is exactly why arriving from `/` was fine and arriving from
  `/discover` was not. `/privacy` had this defect before the move and now does not.
- **The words are unchanged.** Only the type scale moved, from the product's
  `display-xl`/`body-md` onto the marketing `editorial-lg`/`body-lg`, so the four read
  as one family. `/help` swapped its white-on-cream cards for the divided-row idiom
  the FAQ band uses, because `bg-paper` is `#ffffff` and this canvas is too.

Verified at 390 / 834 / 1440 by pressing each link in the footer rather than typing the
URL: right path, right `<h1>`, no `[data-shell]` anywhere in the tree, the logo
resolving `/#top`, the marketing footer beneath, a 736px centred column, no horizontal
overflow, and the heading clear of the bar. Then the logo back to `/`, `/legal/privacy`
still redirecting, and the same four links from inside `/discover` — which still
renders the customer shell — landing here.

### The salon screen: nothing is sticky, and the card carries its own controls

Two versions of this section have now been thrown away, and both failed the same
way — by asking a phone to display a desktop composition.

The **first** pinned the mock and read the active feature off scroll position. On a
phone the mock had scrolled away before you reached the feature it illustrated.

The **second** replaced scroll with a 5s timer, which was right, and kept the mock
`sticky` in a block-flow wrapper, which was not. Its containing block was the whole
section, four feature rows tall, so with `z-10` the card pinned itself under the
header and the rows scrolled *behind* it. Measured at 390px: the heading "The
walk-in line" was half-covered, and further down the card sat on top of the "See
salon plans" button. Two more faults came with it — the segmented control inside the
mock was `<span>`s in a scrolling strip, so it looked like the control, ran off the
right edge mid-word and did nothing; and the real control underneath was four
headings, four paragraphs and four rules, which is the shape of an article.

The **third** stops trying to have one layout. Below `lg` the card *is* the section:
its own `role="tab"` chips wrap inside it so all four are visible, the panel is
swipeable, and the active feature's sentence sits in a caption row under the panel —
so there is nothing stacked outside the card to scroll past. From `lg` the rail
returns beside it as a column of selectable cards and the chips give way to a static
label, because the rail is already the control. The rail sits in a `hidden lg:block`
wrapper — `display: none`, so it is out of the tab order and the accessibility tree
below `lg` and exactly one tablist is ever exposed, while its four sentences stay in
the HTML for a crawler at every width. The wrapper exists so the desktop hand has
something to be positioned against **without** being a child of the tablist, whose
children should be tabs and nothing else.

Seven things about the mechanism are load-bearing:

- **The panel's height is measured, not guessed.** A `ResizeObserver` reports the
  active panel's `offsetHeight` and the wrapper animates to it. The four panels run
  from about 220px to 300px at 360px wide, against the `min-h-[17rem]` the old one
  used — so every switch either clipped or padded.
- **No `AnimatePresence` around the panel.** React swaps a keyed child in a single
  commit, so the measured box is never momentarily empty and the height cannot
  collapse between two panels. `mode="wait"` would leave a gap, and the gap is what
  the measurement would read.
- **The slide has a direction, and the wrap takes the short way round.** Advancing
  from the last panel to the first slides forward rather than winding back through
  the middle.
- **The auto-advance stops permanently on the first tap, swipe or arrow key**, and
  the dwell bar empties with it. It runs only while the card is in view (the
  `useInView` sensor is on the card, not the section, whose intersection ratio on a
  phone is unstable) and not at all under `prefers-reduced-motion`, which also
  disables the drag.
- **A hand mimes the swipe, below `lg` only, and it is spent on first use.** The
  chips read as a segmented control to anyone who has met one; the panel being
  *draggable* is the part nothing on screen announces, and the timer moving it on its
  own reads as a slideshow rather than as an invitation. `SwipeHint` is that
  invitation. It sits **in the chip band, not floating on the panel** — every one of
  the four panels fills its box to the bottom edge, so a hand over the panel would
  cover live content in all four; and the band already has a hairline, so it costs no
  new rule. Lucide's `Pointer` points **upwards**, so under the chips it indicates
  them while travelling sideways: "these are the options" and "you can swipe between
  them" in one glyph. The travel is leftward because that is the drag `onDragEnd`
  commits. `hinting` is `!taken`, the same flag that stops the auto-advance, so the
  first tap, swipe or arrow key collapses the row — height and opacity together, and
  `aria-hidden` with them, because a collapsed box is still readable by a screen
  reader. Under `prefers-reduced-motion` the hand parks in the middle at full opacity
  and the sentence stays: the guidance was the point, the movement only the delivery.
  Everything moves inside a fixed 44×24 track, so the chips above never shift.
- **The desktop gets a hand too, and it answers a different question.** Not a
  breakpoint prop on the same component: below `lg` the hand says *this can be
  swiped*, at `lg` it says *these are buttons*. The rail rows carry no button
  chrome — a title, a sentence, an icon, and a soft fill on the selected one — so a
  still screenshot reads as a legend beside the card rather than as four controls,
  and hover only says otherwise once you have already guessed. `RailHint` straddles
  the **right edge of the row it is tapping**, half over the row's own 16px padding
  and half in the 56px column gap: both halves are empty by construction, which
  makes it the one place near a row that cannot cover text at any width — the rows'
  sentences run the full width between the icon and that padding, and the 8px
  between rows is smaller than the hand. It is `pointer-events-none`, which matters
  more than it looks on something overlapping a real control: a hint that swallowed
  the click it is asking for would be worse than none. It points at
  `(active + 1) % count`, so always at a row that is **not** selected, and follows
  the demo down the column — which makes the auto-advance look intended, since the
  hand taps a row and a moment later that row is the one on screen. Only the *tap*
  is periodic; the hand itself stays put, because a pointer that blinks out every
  two seconds reads as a glitch rather than as a rest. Under
  `prefers-reduced-motion` it parks beside the next row at full opacity and does not
  tap.
- **A two-finger trackpad swipe is a third input, not a variant of the drag.** It
  never presses a pointer down, so `motion`'s `drag` and every `onDragEnd`
  threshold behind it are blind to it — the panel carried a `cursor-grab` and a
  hand miming a swipe while the gesture every laptop actually offers did nothing.
  It arrives as `wheel` events with `deltaX`, handled by a **native listener with
  `{ passive: false }`**, because React registers `wheel` passively and
  `preventDefault()` from an `onWheel` prop is ignored with a console warning.
  Cancelling matters for more than tidiness: an unconsumed horizontal wheel is
  also the browser's **back-navigation gesture**, so without it the swipe meant to
  show the walk-in line leaves the site. Only horizontal-dominant events are
  cancelled, judged per event rather than on the running total, so a vertical or
  diagonal scroll over the card still scrolls the page. `spent` swallows macOS's
  momentum tail — up to a second of events after the fingers lift — so one flick is
  one step however far it travels; only a real pause starts another. Not gated on
  `prefers-reduced-motion`, unlike the drag: that setting asks for less movement,
  not fewer ways in. The relative move is its own stable `step` callback rather
  than `go(active + delta)`, which is what lets the listener attach once for the
  life of the card instead of being rebuilt on every panel change.

Verified at 360 / 390 / 430 / 744 / 834 / 1024 / 1280 / 1440: no element escapes the
viewport, the card's box never intersects the call to action's, the height wrapper is
never shorter than the panel inside it (before **or** after a switch), exactly one
tablist is visible, and both a tap and `ArrowLeft` move `aria-selected`. Plus, at 390
and 1280: the timer advances once on its own, a swipe steps forward and back, a 20px
nudge does not commit, the timer is stopped 8s after an interaction, and the page
still scrolls vertically under a pointer that starts on the panel.

The trackpad path has its own harness, because `page.mouse.wheel` exercises nothing
the drag harness touches and the drag harness exercises nothing this does. At 390 /
744 / 1280 / 1440: a flick each way steps one panel each way; **2100px of unbroken
events over ~1.1s still steps exactly once**; two flicks separated by a pause step
twice; an 18px nudge does not commit; a vertical wheel over the panel scrolls the
page and a mostly-vertical diagonal does not touch the panel; a horizontal wheel
comes back `defaultPrevented` and a vertical one does not; and a wheel step counts
as an interaction — the auto-advance is still stopped 8s later and the hint has
collapsed.

The hand is measured on the same eight widths: present and animating below 1024,
`display: none` at and above it, never leaving its 44px track, never overlapping the
chips above or the panel below, collapsed to 0px and `aria-hidden` after a tap **and**
after a swipe, not returning on a later tick, and — with `prefers-reduced-motion` —
visible at full opacity with a transform that does not change across 1.6s. Its duty
cycle was measured rather than eyeballed, because the first version was wrong: at 2.2s
with a 0.7s gap the hand was absent for nearly half the loop, and six screenshots
300ms apart caught it four times as an empty row.

The desktop hand is measured the same way, and geometrically rather than by class
name — the whole claim is *"half in the padding, half in the gap"*, and a class
cannot tell you whether a sentence wrapped onto a second line and ran under it. At
1024 / 1280 / 1440 it reaches **10.9px into a 16px padding** and 8.7px into the gap,
its centre is within 3px of the next row's, it intersects **zero** of the rail's text
boxes, its halo stops 40px short of the card, `elementFromPoint` over it returns the
row rather than the hand, it taps (10–11 distinct transforms in 1.7s), it follows the
auto-advance to the new next row, and a click fades it to 0. At 390 / 744 / **1023**
it is not in the DOM at all, and the mobile hand is. Crossing the breakpoint live —
390 → 1280 → 1440 → 900 → 1100 — appears and disappears correctly and lands within
3px each time, which is the only way to exercise the `ResizeObserver` firing on
`display: none` giving way to a box; a page loaded straight into either width proves
nothing about it.

Two harnesses had to be corrected rather than the page, and for the same reason:
`#for-salons svg.lucide-pointer` now matches **two** hands, and the desktop one comes
first in the DOM. `hint.py` walked the mobile structure off it and threw on a null
ancestor at every width from 1024 up. Both now take the **last** match, since below
`lg` the desktop hand is not rendered at all. A selector written when there was one
of something has to be told which one the moment there are two, and the failure is
loud here only by luck — it threw. A probe that had silently measured the wrong hand
would have reported the mobile hint working at 1280, where it is `display: none`.

### Responsive behaviour

The reference's rule for every grid: **reduce columns, never reflow rows.**

| Grid | <640 | 640–1023 | 1024–1279 | ≥1280 |
|---|---|---|---|---|
| Salon cards | 1 | 2 | 3 | 4 |
| Two-ways | 1 | 1 | 2 | 2 |
| Plan cards | 1 | 1 | 3 | 3 |
| Proof figures | 2 | 4 | 4 | 4 |
| Footer | 1 | 2 | 3 | 5 (3·2·2·3·2 of twelve) |
| Hero | stacked | stacked | 6 + 6 | 6 + 6 |
| Nav | hamburger sheet | hamburger sheet + CTA from 640 | inline links, `justify-between` | inline links, `justify-between` |

Three things that only show up under measurement, and each cost a fix:

- **The hero photo has three shapes, not one.** 4:5 on a phone, because the live card
  is pinned to the foot of it and covered three-quarters of a 4:3 box; 16:10 from
  `sm`, where the card shrinks to a fixed 19rem in the corner; and no ratio at all
  from `lg`, where the column is stretched to the copy's height so the two columns
  share one top and one bottom edge. `items-center` there left ~150px of blank canvas
  above and below the copy at 1280.
- **The footer's twelve-track grid waits until `xl`.** At 1024 a twelve-track grid
  with 32px gutters gives each track 49px, so a two-track column is 130px — narrower
  than "Join the waitlist" and 20px short of the support address. Both broke
  mid-word. It falls back to three equal columns between 1024 and 1280.
- **Section rhythm is 56/64/80px, and it arrives doubled.** Two adjacent bands put
  their padding back to back, so the old 96/112/128 meant 192px of empty canvas
  between sections at desktop — more than a phone screen, and most visible under
  "Near you", which ends in a button and renders no grid until somebody shares a
  location.

Checked with a scripted sweep at 360 / 390 / 744 / 834 / 1024 / 1280 / 1440 that
scrolls the whole page (so every `whileInView` reveal has fired), lifts the root
layout's `overflow-x-hidden` — which *masks* sideways scroll rather than preventing
it — and asserts `documentElement.scrollWidth <= clientWidth` plus no element outside
the viewport that is not inside an `overflow: hidden` ancestor. Zero offenders at
every width.

`prefers-reduced-motion` is honoured: `useReducedMotion` drops travel/loops and
`marketing-tokens.css` collapses all durations.

## Before this goes live

1. **Add the store URLs.** `brand.stores` in `content.ts` is empty, so both
   badges currently fall back to the on-page `#download` section. Paste the real
   App Store / Play listing URLs once the apps are published.
2. **Replace the placeholder photography.** Every image is an Unsplash URL built
   in `lib/marketing/content.ts`. Put real salon photos in `public/photos/`, point
   `content.ts` at them, then delete `images.remotePatterns` from
   `next.config.ts`.

   **Real app screenshots now exist and were deliberately not used**, which is worth
   recording so the decision is not re-made by accident. `../tho/docs/deployment/listing/`
   holds five framed store shots (book-in-seconds, real-open-slots, walk-in-queue,
   follow-your-stylist, run-your-salon) at 1290×2796, plus a carousel strip. They are
   **store assets, not web assets**: each one bakes its own headline into the image
   ("walk-in queue" in 100px type), which would collide with this site's own headings, and
   they are portrait at a ratio nothing here has a slot for.

   What they are genuinely useful for is **checking the mockups against the app**, and that
   check was done on 2026-08-18: the queue shot shows *"YOU'D BE #3 · Wait ~35 min"* and
   *"Leave the queue any time"*, which is the same shape `hero.liveCard`, `queueSection` and
   `queueLanding.reassurance` already draw. **No mockup on this site misrepresents the app** —
   none of them is a fake screenshot in the first place; they are DOM built from the real
   product's vocabulary. If real screenshots ever do go on the page, crop the device out of
   these and drop the baked captions, or take fresh ones from the running web product.
3. ~~**Re-check the plan prices.**~~ **Settled.** `plans_config.dart` no longer
   flags its figures as placeholders: **Nu 399 / 699 / 1,499** were the launch (superseded 2026-12-09 by **Nu 999 / 2,499 / 4,499**)
   launch prices, set 2026-08-03, with no free tier. `lib/plans.ts` and
   `pricing.tiers` both carry them. The Nu 899 / 1,999 proposal in the July
   launch plan was not adopted. The app remains the source of truth.
4. ~~Fill in the real support email, WhatsApp number and domain in `brand`.~~
   **Done.** `supportEmail` is `thobhutansalons@gmail.com`, `whatsapp` is the
   live `+975 17 71 65 23` (the footer's `tel:` and the WhatsApp icon both
   derive from it), and `domain` is `bhutansalons.com`, which drives
   `metadataBase`, the canonical, the sitemap and every JSON-LD `@id`. What is
   still empty is `brand.social` — three profiles that do not exist yet — and
   that is why the Organization node has no `sameAs`.
5. **Swap the `assetlinks.json` fingerprint after the first Play upload** — see
   "Deep links" below. This is the one item on this list that fails *silently*.
   The `apple-app-site-association` half of it **is now done** (Team ID
   `9BPV5PP9BU`, 2026-08-18), and `/privacy`, `/help`, `/legal/terms`,
   `/legal/content-policy`, `/for-salons`, `/q/<id>` and both `.well-known`
   files all exist. This item used to say `/terms` did not.
6. Social proof was removed on purpose: the earlier testimonials and stat
   figures were invented. Add them back only with real, consented quotes and
   measured numbers. **`proof.tsx` does not discharge this** — it is four counts
   computed from `SalonIndex` at render, which is the honest half of the job. The
   quotes are still owed, and when they arrive they go beside that band rather than
   replacing it.
7. ~~**`/` has no canonical.**~~ **Closed.** `app/(marketing)/page.tsx` now
   exports its own `metadata` with `alternates: { canonical: "/" }`, an absolute
   title (so the `%s · THO` template does not print the brand twice) and its own
   Open Graph block. Every way of reaching the homepage — a trailing slash, a
   `?utm_source=` from a WhatsApp campaign, an `?fbclid=` — now resolves to one
   URL.

8. **Re-audit against `../tho` from `git log`, not from this file's own date.**
   `PARITY.md` records being a batch behind twice, both times because the audit
   window was set from the previous audit rather than from the upstream history.
   The 2026-08-18 sync found the same shape a third time on the *marketing* side:
   the site was still selling "Priority placement" four days after the app
   deleted it, and still denying push notifications after they had started
   delivering. Two of those claims were in strings that had each been *carefully
   fact-checked when written* — which is the point. A claim's provenance does not
   keep it true.

## Deep links

A shop's printed queue QR code encodes `bhutansalons://q/<id>` (the custom
scheme — see `queue_links.dart` in the tho repo). `/q/<id>` is the web landing
page for a phone that does *not* have Tho, and the two files in
`public/.well-known/` are what let a phone that *does* have it skip this page
and open the app directly.

**`assetlinks.json` currently carries the wrong fingerprint, on purpose.** The
SHA-256 in it is the *upload* key from `~/.keystores/tho-upload.jks`. But new
apps ship as App Bundles, so Google re-signs every install with its own **app
signing key** — a different certificate. Android verifies the App Link against
the certificate the installed APK was signed with, which is Google's, not ours.

So after the first Play upload:

1. Play Console → your app → **Test and release → Setup → App signing**.
2. Copy the **app signing key certificate**'s SHA-256 fingerprint.
3. Put it in `sha256_cert_fingerprints`. Keep the upload-key fingerprint in the
   array too — the array holds several, and it is what locally-built debug/
   sideloaded APKs are signed with, so both cases then verify.

Until that swap, `/q/<id>` links open in a browser rather than the app, with no
error anywhere. Verify with:

```bash
curl -s https://bhutansalons.com/.well-known/assetlinks.json
# Content-Type must be application/json for BOTH files:
curl -sI https://bhutansalons.com/.well-known/apple-app-site-association
```

**`apple-app-site-association` carries the real Team ID since 2026-08-18:**
`9BPV5PP9BU.bt.tho.app`. It was the literal string `TEAMID.bt.tho.app`, which is
well-formed JSON and a valid-looking app ID, so it failed the way this section
warns about — silently, with `/q/<id>` opening a browser and nothing logged
anywhere.

The ID is not a guess: `DEVELOPMENT_TEAM = 9BPV5PP9BU` is set at all five
configurations in `../tho/app/ios/Runner.xcodeproj/project.pbxproj`, which is
the same value Apple resolves the app ID against. Upstream's submission runbook
lists replacing it as an open action **against this file**, so this closes an
item on somebody else's checklist — worth knowing if that list still shows it
open.

It has no extension, so `next.config.ts` sets its `Content-Type` explicitly; iOS
rejects it otherwise.

The Android half is **already correct and was not touched.** The four
fingerprints in `assetlinks.json` include the upload key's, and it matches
`../tho/docs/deployment/KEYSTORE_RECOVERY.md` byte for byte
(`94:12:9D:30:…:C7:C0`). The Play app-signing swap described above is still
owed, and still cannot be done from here — it needs the first upload.
