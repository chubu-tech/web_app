# Design revamp, pass 1 — customer screens, auth and the marketing site

Date: 2026-12-23 · Branch: `design/revamp` (off `origin/main` @ 71e1ad5) · Plan:
`docs/superpowers/plans/2026-12-23-design-revamp.md`

> **A warning that applies to this file and every file a builder writes under `docs/`.** Tailwind's
> scanner reads Markdown. Never write a utility prefix immediately followed by an opening square
> bracket anywhere in prose or in a code comment (see `docs/design.md`, "A comment is not invisible
> to Tailwind"). This spec describes arbitrary values in words for that reason.

## 1. What this is

A restyle and re-layout of the customer product (`app/(customer)`, `app/(auth)`, `components/ui`,
`components/customer`, `components/auth`) and the marketing site (`app/(marketing)`,
`components/marketing`, `lib/marketing`). The owner console (`app/business`) and the staff shell
(`app/staff`) are pass 2: they are **not** re-laid out, but they inherit every change made to shared
tokens and shared components now, and one task spot-checks their busiest pages for breakage.

### Fixed by the product owner (not re-opened here)

1. Scope as above.
2. Restyle and re-layout only. **No change** to routes, flows, data fetching, server actions,
   Supabase calls or RPC arguments.
3. Palette stays. Rausch `#FF385C` is the only action colour; filled CTAs use `#E00B41`. Crimson
   `#B8091E` and gold `#E8A317` become quiet identity colours used sparingly. No new hues, no
   violet, no gradient washes.
4. Inter for body and UI. **Bricolage Grotesque** (variable, `opsz` + `wght`) for headings on both
   product and marketing, replacing Fraunces, loaded through `next/font` (self-hosted at build).
   Low optical size for product headings, higher for marketing display.
5. Buttons are 12px soft rectangles. Pills only for filter chips and status badges. Cards 14px.
   No card inside a card. The floating glass pill header becomes a solid white bar with a hairline.
6. Input and control outlines at least 3:1 on white (`#949494`). Decorative hairlines stay light.
7. No uppercase tracked eyebrows (a sentence-case small label at most; the print-only salon poster
   keeps its own). No Bhutanese ornament motif. No emoji, no exclamation marks in UI copy.
8. Motion: decorative stagger and card-in entrances go; milestone motion stays (stamp-in on a real
   stamp, booking confirmed); `prefers-reduced-motion` is respected.
9. Marketing: no shader, no WebGL, no big scene, no dark ground. Photo-led plus the real app UI in a
   device frame; type- or photo-led moments only. Photographs are licensed stand-ins from the taste
   skill's photo flow, each listed as a stand-in in a report; never photographs of real Tho salons
   without permission. One main action, **"Find a salon"**, to the web app's Discover. Store badges
   are secondary. `/for-salons` keeps its own owner action.
10. Discover leads with search, then one compact category row, then salons near you. The promo rows
    (offers, top rated, recommended) move below the first salon list. Same data.
11. Map pins show the rating and a selected state.
12. Dark mode is out of scope.

## 2. The current screens — a short critique

Evidence: full-page screenshots of 40 routes at 1440/768/390 taken against the hosted `bsalons`
project (method in the plan, Task 0), the Impeccable detector, and a grep inventory.

**Detector.** `detect.mjs` over the six in-scope directories returned three findings, all
`broken-image` false positives (`card-media.tsx:39` and `salon-map.tsx:59,61` build `src` at
runtime). The detector does not see Tailwind class patterns, so the inventory below is the real
evidence.

**Inventory (in `app/`, `components/`).** `rounded-full` 225 times across 111 files (worst:
`components/marketing/for-salons.tsx` 14, `components/customer/discover.tsx` 8,
`components/marketing/site-header.tsx` 7, `components/marketing/queue-live.tsx` 7,
`components/marketing/search-bar.tsx` 6). `uppercase` in 33 files, most of them tracked eyebrows
(`app/(marketing)/waitlist/page.tsx`, `app/(marketing)/app/page.tsx`,
`components/marketing/pricing.tsx`, `hero.tsx`, `ui/section.tsx`, `two-ways.tsx`,
`queue-live.tsx`, `download-band.tsx`; on the customer side `discover-rows.tsx`,
`salon-services.tsx`, `booking-card.tsx`, `slot-picker.tsx`, `notification-list.tsx`,
`customer-nav.tsx`, `salon-booking.tsx`, `app/(customer)/profile/page.tsx`). `backdrop-blur` in
14 files. Gradients in 10 files (the `warm-wash` utility on `/sign-in`, the hero scrim and the dark
download band on `/`, the seeded monogram fallback, the offer banner). Decorative entrances:
`animate-card-in` with a per-index delay in `discover.tsx`, `discover-rows.tsx`, `salon-grid.tsx`
and `app/(customer)/saved/page.tsx`; four offer-banner animations; the collapse nav's staggered
rows; the marketing hero's word-by-word reveal, count-up and magnetic header button. Exclamation
marks in UI copy: `components/ui/queue-position-card.tsx` ("You're up now!") and
`components/customer/review-booking-button.tsx` ("Thanks for your review!"). No emoji.

**Product screens (Operate mode).**

- *Hierarchy is flat.* Discover is five carousels of the same card at the same size (Recommended,
  Nearby, Top rated, Available today, All salons) under a row of pink-tinted icon circles. Nothing
  says "start here". Search, the one thing a returning customer wants, is an icon that has to be
  pressed before a field appears. (Nielsen 6, recognition over recall: 2/4.)
- *Pills everywhere.* Buttons, chips, the Salons/Products switch, "See all" links, the search
  field, map controls and badges are all fully round, so a chip, a button and a badge look like the
  same kind of thing. (Consistency and standards: 2/4.)
- *Glass chrome.* The header morphs into a floating translucent pill on scroll
  (`components/ui/app-header.tsx`); photo controls and the salon section nav use backdrop blur.
  Decoration standing in for structure.
- *Low-contrast controls.* Every field, select and outlined control draws its edge in
  `--color-hairline` `#DDDDDD`, 1.36:1 on white; WCAG 1.4.11 asks 3:1.
- *Card in card.* The salon page's sticky booking panel and the walk-in card are bordered cards
  inside a section; each service row is its own bordered card; at 390 the sticky booking bar sits
  over the walk-in card.
- *Motion that waits.* Every list arrives as a staggered wave; the offer banner pans and sheens for
  ever. None of it carries information.
- *Map.* Pins are photo bubbles; the rating is only in the side list, and selection is a thin
  ring. In a cluster you cannot tell which salon is better or which one you picked.
- *What works:* the token discipline in `app/globals.css`, the accessible `Sheet`/collapse-nav
  plumbing, real 48px targets, honest empty and error states, and the copy, which is plain.

**Marketing (Persuade mode).**

- Twelve sections and about 8,500px at 1440 (`/`), each opening with an uppercase eyebrow over a
  Fraunces heading with a rausch accent word. The page reads as a template.
- The hero's h1 is a slogan ("Book your chair. Skip the wait."); the category and the country are
  in the eyebrow and the body, not the heading.
- The main action is "Join the waitlist" in the header, the pricing panel and a dark gradient band,
  while the product it sells already works in the browser at `/discover`.
- Ornament: the kira rule, the woven dot divider, a service marquee, film grain over a dark band.
- The product itself never appears; the queue and console are hand-drawn approximations.
- Photographs are Unsplash URLs, unlisted, one of them a recognisable face.
- Scroll-reveal content renders blank until scrolled into view (the first screenshot pass caught
  entire sections empty), which is both a taste-skill "never" and a crawler risk.

**Scores (Nielsen, 0 to 4, product shell).** Status 3 · Real world 3 · Control 3 · Consistency 2 ·
Error prevention 3 · Recognition 2 · Efficiency 2 · Aesthetic and minimalist 2 · Error recovery 3 ·
Help 3. **26/40, Acceptable**: a sound product under an interchangeable skin.

## 3. Direction

**Product: quieter and distilled, in the incumbent world.** This is refinement, not a new world:
white canvas, near-black ink, one accent, the Flutter app's token scale. What changes is shape,
hierarchy and noise. One primary path per screen, solid chrome, rectangles for actions, chips only
where something is filtered, one card style, no wave entrances. Brand lives in the details: the
heading face, the rausch action, the star colour for ratings, crimson on the logo tile.

**Marketing: a software company site for a local trade.** Kind `software` for the taste skill
(`page-type` and `site-kind` `software`), with decision 9's limits on top: no effect, no ground, no
scene, no dark band, no loop. The subject is the real app on a phone, set beside licensed stand-in
photographs of salon work (hands, tools, chairs; never a face presented as a customer or a stylist,
never a readable salon name). Copy is plain and category-first.

## 4. The system (expected token values)

The canonical `DESIGN.md` for the Flutter app is being rewritten in a parallel worktree
(`/Users/chojaywangchuk/Documents/chubu-tech-worktrees/design-revamp/DESIGN.md`). At the time of
writing it still holds the old Airbnb analysis. Task 1 copies whatever is there into
`docs/DESIGN.md` and **reconciles**: where the canonical file states a value that agrees with the
decisions above, use its name and value; where it disagrees with a decision, the decision wins and
the builder notes the disagreement in the commit body. The values below are the expected result.

### Colour (`@theme` in `app/globals.css`)

| Token | Value | Use |
|---|---|---|
| `--color-rausch` | `#FF385C` | accent text, rings, selected strokes, small marks — unchanged |
| `--color-rausch-cta` / `-pressed` | `#E00B41` / `#BE0937` | filled buttons and selected chips under white — unchanged |
| `--color-brand-field` | `#B8091E` | logo tile only — unchanged |
| `--color-star` | `#E8A317` | rating stars only — unchanged |
| `--color-control` (utilities `border-control`, `ring-control`) | `#949494` (**new**, 3.03:1 on white) | edge of every input, select, textarea, checkbox, radio, outlined button, unselected select-tile |
| `--color-hairline` / `-soft` | `#DDDDDD` / `#EBEBEB` | dividers and decorative rules only — unchanged |

Removed once their last call site is gone (Task 6.1): `--color-saffron`, `--color-saffron-soft`,
`--color-maroon`, `--color-jade` (the ornament colours), and `--color-obsidian`/`-soft` if no call
site remains (they are the dark-band colours).

### Shape

| Token | Value | Use |
|---|---|---|
| `--radius-control` | **12px (new)** | every button, input, select, textarea, segmented control, select tile, search field |
| `--radius-md` | 14px — unchanged | every card and list panel |
| `--radius-lg` | 20px — unchanged | sheets and dialogs only (not cards) |
| `rounded-full` | — | filter chips, status badges, avatars, dots, the map pin and **icon-only buttons** (a circle is not a pill; see §9, decision A) |
| `--radius-slab`, `--radius-slab-lg`, `--radius-xl` | removed from use | |

Elevation: `shadow-card` or nothing (the existing rule). `shadow-lift` and `shadow-cta-glow` lose
their in-scope call sites; `shadow-raised` stays for the header-less sticky bars that need it.

### Type

- **Inter** stays `--font-sans`, unchanged, set on `<html>` through `inter.variable`.
- **Bricolage Grotesque** replaces Fraunces: `next/font/google`'s `Bricolage_Grotesque`, variable,
  `axes: ["opsz"]` (verified in the installed `font-data.json`: opsz 12 to 96, wght 200 to 800),
  `variable: "--font-bricolage"`, on `<html>` beside `inter.variable` (the `:root` resolution trap
  in `app/layout.tsx` applies to it exactly as to Inter).
- `--font-display: var(--font-bricolage), ui-sans-serif, system-ui, sans-serif` in `@theme`
  (emits the `font-display` utility the marketing call sites already use).
- **Product headings get it by element, not by shell scope:** an `@layer base` rule setting
  `font-family: var(--font-display)` on `:where(h1, h2)`. `:where` keeps specificity at zero, so
  any explicit `font-sans` class still wins. `h3` and below stay Inter (card titles at 14px are
  UI voice). This is not the forbidden "font-family in a shell scope" pattern — that trap is about
  a scoped container whose descendants inherit; this rule names the elements directly.
- **Optical size by size, not by class.** `font-optical-sizing` is left at its default `auto`, so
  the browser sets `opsz` from the rendered size: product headings at 17 to 24px get a low optical
  size, marketing display at 38 to 54px a high one. No `font-variation-settings` anywhere.
- Weights: product headings 600; marketing display 600 (the existing modest-weight rule). The accent
  syntax in `lib/marketing/heading.ts` stays a weight drop and loses its rausch colour.
- Sizes do not change in pass 1. The product scale (`--text-display-xl` … `--text-badge`), the
  documents' web scale under `[data-shell="marketing"]`, and the marketing display clamps in
  `app/marketing-tokens.css` stay. `FONT_SIZE_TOKENS` in `lib/utils.ts` must still match both
  stylesheets (`lib/utils.test.ts` enforces it).

### Motion

Kept: `stamp-in` (a real stamp lands), `ConfettiBurst` on the booking-confirmed sheet and on a
confirmed redemption, sheet and nav overlay open/close, press scale on buttons, hover colour steps,
the shimmer skeleton. Removed: `card-in` and every per-index `animationDelay`, the four
`offer-*` animations, the collapse-nav row stagger (rows appear together; the circle reveal stays
as the overlay's own transition), the map pin `salon-pop`, the marketing hero's word reveal,
count-ups, the image zoom-in and the magnetic button, the marquee and the kira-rule draw, every
scroll-triggered reveal. Everything that remains resolves to its end state under
`prefers-reduced-motion` (the existing global rule at the foot of `globals.css`).

### Chrome

- `components/ui/app-header.tsx`: a fixed, solid `bg-canvas` bar with a bottom hairline
  (`border-hairline-soft`), no condensed state, no translucency, no blur, no radius. The
  IntersectionObserver sentinel and the `condensed` state are deleted. `--header-height` becomes
  64px; every consumer reads the token, so `/map` and the salon rail follow.
- `components/marketing/site-header.tsx`: the same idea at its own height token: solid white,
  hairline under, no pill morph, no blur, no magnet, no scroll progress bar.

## 5. Product screens

Applies everywhere in scope: buttons and fields on `rounded-control`; chips and badges stay round;
no uppercase labels (a sentence-case `text-caption font-medium text-muted` label where a group
needs naming); no card inside a card (an inner group becomes a hairline-separated list or plain
spacing); no backdrop blur (controls over photographs become solid `bg-canvas` circles with
`shadow-card`); the seeded monogram fallback becomes a flat tint (`palette.from`) in both
`CoverImage` and the map pin, keeping `lib/monogram.ts` as the single source; copy loses its two
exclamation marks; nothing else in copy changes unless a task says so.

**Discover** (`/discover`, decision 10). Top to bottom: location line · search field, always
visible, full width on a phone, beside the Salons/Products switch on wider screens (the QR and
filter icon buttons stay beside it) · one compact category row (the existing `ServicesRow` data,
drawn as filter chips with a small glyph, single line, horizontally scrollable, selecting one is
the same `apply({ ...filters, categoryId })` call) · **Salons near you** (the existing
`NearbyRow` data, same component, retitled only if the canonical DESIGN.md names it) · then the
promo rows in this order: **Offers**, **Top rated salons**, **Recommended for you** · then
**Available today** · then **All salons**. The desktop filter sidebar stays. LCP: the eager cover
moves to the first card of the first rendered row (nearby when it has items, otherwise the next
non-empty row); the `priority` coupling between `OffersRow` and `RecommendedRow` is replaced by
that rule. `AGENTS.md`'s "Discover leads with the offer" section is rewritten to say so. The
offer banner keeps its scrim (legibility, not decoration) and loses all four animations.

**Salon page** (`/salon/[id]`). The header block (name, rating, hours, address) stays first on a
phone; the gallery follows. Service rows become one hairline-separated list inside the section,
not a stack of bordered cards; the gender and category filter rows merge into one chip row (both
filters keep working; selected gender and category are distinguishable by position, gender first
with a divider). The walk-in card and the booking panel stop being cards inside the column; at
390 the sticky booking bar must never cover content (it pads by its own clearance token, as
`booking-summary.tsx` already measures). Action circles (Message, Call, Directions) lose the pink
tint: ink glyph in a `border-control` circle.

**Booking flow** (`/salon/[id]/book`, reschedule). Steps keep their order and behaviour. Slot
chips become 12px rectangles (a slot is a choice, not a filter); selected uses `bg-rausch-cta`.
The booking-confirmed sheet keeps its confetti.

**Lists** (`/salons`, `/salons/[...place]`, `/top-rated`, `/recommended`, `/saved`, `/bookings`,
`/orders`, `/rewards`, `/messages`, `/notifications`): one card family (the salon card) or one
row family (hairline-separated rows), no staggered entrance, sentence-case section labels.

**Queue** (`/q/[id]`, `/queue/[entryId]`, `/scan`): the position number is the hero of the page;
"You're up now" loses its exclamation mark.

**Auth** (`/sign-in`, `/sign-up`): no warm wash, no CTA glow, fields on `border-control`, logo tile
stays crimson (the identity colour, used once).

**Map** (`/map`, decision 11). A pin is the existing photo bubble with a rating tag under it: a
small `bg-canvas` pill with a gold star glyph and the one-decimal average (`4.5`), or the word
`New` when `avgRating` is null. Selected: bubble grows from 44 to 56px, ring becomes
`--color-rausch` at 3px, the rating tag inverts to `bg-ink` with white text, and the marker sits
above the others (the existing `zIndexOffset`). The tag text is escaped through the existing
`esc()`. The pin pop animation goes. The pin's accessible name (`alt`) includes the rating
("Norzin Salon & Spa, rated 4.5").

## 6. Marketing site

### Rule changes (and which document each changes)

| Rule today | Changes to | Document |
|---|---|---|
| `MARKETING.md` "One typeface: Inter", and `app/layout.tsx`/`globals.css` "display face on marketing only, never a product route" | Inter for body; Bricolage Grotesque for headings on marketing **and** product (decision 4) | `MARKETING.md`, `docs/design.md`, comments in `app/layout.tsx`, `app/globals.css`, `app/marketing-tokens.css` |
| `MARKETING.md` "Every download call to action opens a waitlist modal" | The main action is **Find a salon** → `/discover` (header, hero, closing band, customer pricing panel). The waitlist stays in exactly three places: the `/waitlist` route (printed QR codes may point there), the store badges **while `brand.stores` is empty** (the existing switch), and the `WaitlistProvider` modal those badges open. | `MARKETING.md` |
| `marketing-tokens.css` header: "the kira rule and the woven motif are identity" | No Bhutanese ornament motif (decision 7); `components/marketing/ui/bhutan.tsx` is deleted | `app/marketing-tokens.css` |
| `MARKETING.md` "The editorial design layer is intentional … do not resync it" | Marketing now uses the product's shape tokens (12px controls, 14px cards); only the display clamps and the documents' web type scale stay marketing-only | `MARKETING.md` |
| `AGENTS.md` "Discover leads with the offer", "The offer is a banner, and the four animations each answer something" | Decision 10 order; no banner animations | `AGENTS.md` |
| `docs/design.md` header height 76px | 64px, solid bar | `docs/design.md` |

Rules that **do not** change: all copy lives in `lib/marketing/content.ts`; plain words; "customers
never pay" stays in its four places (hero, the Nu 0 panel, the first FAQ answer, the closing band);
no salon plan is called free; no invented proof; plan prices are not touched by this work.

### `/` (homepage), planned as screens at 1440x900

1. **Hero** (one screen). h1 names the category and the place: "Book a salon or barber in Bhutan"
   (the slogan "Book your chair. Skip the wait." becomes the line under it — the page's one brand
   line). Hard fact on the first screen: the live salon count from `getSalonIndex()` and
   "Free for customers". Main action button **Find a salon** → `/discover`; secondary: the store
   badges, smaller; tertiary text link "I run a salon" → `/for-salons`. Visual: the real customer
   app in a phone frame (a screenshot of the revamped `/salon/[demo id]` at 390) over or beside a
   stand-in photograph of salon work. Enters once on load (`data-enter`).
2. **Find a salon** (one or two screens). The existing search band and results (real data, real
   links to `/salon/[slug]`), restyled. The proof numbers move here as the section's facts, not a
   section of their own.
3. **Book ahead or walk in** (one or two screens). `TwoWays` and `QueueLive` merge: two paths, each
   shown as the real app screen in a phone frame (booking time step; queue position) with one
   stand-in photograph. If the dealt moment is `pinned-chapters`, it lives here (steps beside one
   phone frame).
4. **For salon owners** (one screen). The owner console (a screenshot of `/business` for a demo
   salon at 1440) in a laptop frame, four plain points, action **See plans for salons** →
   `/for-salons`.
5. **Prices** (one screen). The Nu 0 customer panel (its action becomes **Find a salon**) beside
   the three plans; plan actions go to `/for-salons#start` (the owner action lives there).
6. **Questions** (one or two screens). The FAQ, unchanged content.
7. **Close** (one screen). Light ground, photo-led: "Find a salon" again plus the badges and the
   QR. Footer with the one photo-credit line.

Removed from `/`: the service marquee, the motif divider, the separate proof band, the dark
download band, the hero count-up card, the supporter credit's animation (the credit itself stays).

### `/for-salons`

Persuade page for owners, same system. h1 stays category-first ("Salon booking and management
software for Bhutan" or the existing h1 if it already names the category). Screens: hero with the
console in a laptop frame; how it works (the five existing points, each beside the real screen it
describes, owner screenshots from demo salons only); plans; owner FAQ; **start** — the owner action
stays what it is today, a WhatsApp message and an email to the team, as real buttons
(`id="start"` on that section, so the plan actions on `/` can link to `/for-salons#start`).

### `/app`, `/waitlist`, documents

`/app` (the store forwarder) and `/waitlist` are restyled only: no eyebrows, 12px buttons, the
waitlist form's field on `border-control`. `/privacy`, `/legal/terms`, `/legal/content-policy`,
`/help`, `/delete-account` inherit the header, footer and heading face; no re-layout.

### Photographs

All marketing photographs come from `photos.mjs search` (Wikimedia Commons, CC0/CC BY/CC BY-SA/PD,
1600px or wider) with the salon words (`hair salon`, `barber shop`, then plain subjects: `barber
scissors`, `hair clipper`, `salon chair`, `hair washing basin`, `manicure`). Each kept frame passes
the full-size look: subject sharp, no readable business name or logo, no face presented as a
customer or a stylist, one light and grade across the set. Files live in `public/photos/` as
`.webp`, alt text written new, and are listed with their licence, author and source page in
`docs/design-revamp/photo-report.md` **as stand-ins to replace**. The footer carries the one credit
line `photos.mjs credits` produces. The Unsplash URLs in `lib/marketing/content.ts` are replaced;
the `images.unsplash.com` remote pattern **stays** (seed salon data still uses it). No photograph of
a real Tho salon (any salon whose id does not start `0b000000-`) is used anywhere on the marketing
site; the device-frame screenshots show demo salons only.

### Moments and the gate

The taste skill's gate holds a hero entrance and at least one dealt moment. Moments are dealt with
`moments.mjs pick --page service --count 2 --fits section,statement --photo`, whose pool is exactly
the type- and photo-led set (`photo-chapters`, `pinned-chapters`, `picture-develops`,
`word-highlight`). The dealt moment folders, `moments.js` and `lib.js` are copied **unchanged** into
`public/assets/moments/` and loaded as module scripts; `@source not "../public/assets";` is added to
`app/globals.css` so Tailwind never scans the kit. The hero entrance is a `data-enter` attribute on
the hero `section` plus the inline head line that sets `html.m-enter`, with the entrance CSS in
`app/marketing-tokens.css`. `.taste-skill/` is git-ignored.

Acceptance is `gate.mjs` on the **built** pages `/` and `/for-salons` ending `GATE: PASS` or
`GATE: OPEN` within three rounds, at most five waivers, each with its reason, all reported.

## 7. Accessibility

Text contrast at least 4.5:1, control edges at least 3:1 (`#949494`), focus ring unchanged (2px ink
outline), targets at least 48px in the product (44px on marketing per the gate), every icon-only
button named, the map pin's name carries its rating, reduced motion leaves nothing hidden.

## 8. Out of scope

Owner and staff re-layout; dark mode; any copy that makes a claim (prices, features) beyond the
items listed; the print poster (`components/owner/salon-poster.tsx`, `.tho-poster` CSS); the guide
player (`components/guide/*`) beyond inheriting tokens; new routes; analytics events.

## 9. Decisions for the owner to confirm

A. **Icon-only buttons stay circles** (bell, menu, search, favourite, back/share over a photo). The
   decision said buttons are 12px rectangles; this spec reads that as buttons with a text label.
B. **Store status.** `brand.appListing` holds live App Store and Play URLs but `brand.stores` is
   empty, so the badges still open the waitlist. If both listings are public, fill `brand.stores`
   and point the closing-band QR at `/app`; until then badges and QR keep the waitlist.
C. **Hero h1** changes from the slogan to "Book a salon or barber in Bhutan", the slogan moving
   under it (taste skill rule: the h1 names the category).
D. **Plan prices.** The site and the app config on this branch say Nu 399 / 699 / 1,499; the
   December repricing (999 / 2,499 / 4,499) is not reflected here. This work leaves prices alone.
E. **Before/after screenshots are committed** as JPEG (120 files and about 14 MB per set, measured) under
   `docs/design-revamp/screens/`. Say if they should stay out of git instead.
