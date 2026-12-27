---
version: 2
name: Tho
description: Thimphu's salon and barber booking app. A white working surface, one coral action colour, a crimson-and-gold identity kept for the moments that matter, and a characterful grotesque for headings over Inter for everything you read and tap.

colors:
  # Action. The only colour that means "tap this".
  rausch: "#FF385C"              # active tab glyph, links, selected states, focus ring, small accent glyphs. Never behind white text.
  rausch-cta: "#E00B41"          # fill of every filled button / white-label surface. White on it = 4.89:1.
  rausch-cta-pressed: "#BE0937"  # pressed fill. White on it = 6.40:1.
  rausch-disabled: "#FFD1DA"     # disabled filled button.
  rausch-soft: "#FFF0F3"         # selected chip / selected row fill, carrying rausch text or glyph on top.
  # Identity. Quiet, rare, never an action.
  crimson: "#B8091E"             # brand moments: splash field, confirmation mark, empty-state glyph, loyalty headline. White on it = 6.79:1; as text on white = 6.79:1.
  gold: "#E8A317"                # stars, loyalty progress fill, stamp-card stamps. Graphic only: never text (2.2:1 on white).
  gold-deep: "#8A5A00"           # gold-family TEXT on white or gold-soft (5.9:1 on white).
  gold-soft: "#FDF3DC"           # loyalty surfaces, "Ready" reward badge fill.
  # Ink and text.
  ink: "#222222"                 # headings, primary text, icons. Never pure black.
  body: "#3F3F3F"                # running secondary text.
  muted: "#6A6A6A"               # meta lines, inactive labels (5.36:1 on white).
  muted-soft: "#929292"          # disabled text only. Never meaningful text (3.1:1).
  # Lines.
  control-border: "#949494"      # outline of anything you can operate: inputs, outlined buttons, unselected chips, circle buttons (3.03:1 on white).
  hairline: "#DDDDDD"            # card edges, dividers, app-bar and sticky-bar rules. Decorative only.
  hairline-soft: "#EBEBEB"       # inner dividers, segmented track rim, progress track.
  # Surfaces.
  canvas: "#FFFFFF"
  surface-soft: "#F7F7F7"        # recessed areas: segmented track, search field, skeletons.
  surface-strong: "#F2F2F2"      # neutral chips, action-circle discs, neutral status pills.
  # Semantic.
  error-text: "#C13515"
  error-soft: "#FBE9E3"
  success-text: "#0B6B3A"
  success-soft: "#E3F3EA"
  scrim: "#000000"               # applied at 50% at render time.
  on-primary: "#FFFFFF"

typography:
  # Headings: Bricolage Grotesque (variable: opsz 12-96, wdth 75-100, wght 200-800). Optical size set explicitly.
  display:
    fontFamily: "Bricolage Grotesque"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: -0.6px
    fontVariation: "'opsz' 36, 'wght' 700"
  display-xl:
    fontFamily: "Bricolage Grotesque"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.36px
    fontVariation: "'opsz' 24, 'wght' 700"
  display-lg:
    fontFamily: "Bricolage Grotesque"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.2px
    fontVariation: "'opsz' 20, 'wght' 600"
  display-md:
    fontFamily: "Bricolage Grotesque"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.2px
    fontVariation: "'opsz' 20, 'wght' 700"
  display-sm:
    fontFamily: "Bricolage Grotesque"
    fontSize: 17px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: -0.1px
    fontVariation: "'opsz' 17, 'wght' 600"
  # Everything else: Inter (variable).
  title-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.25
  title-sm:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.25
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.43
  caption:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.29
  caption-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 400
    lineHeight: 1.23
  badge:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1.18
  button-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.25
  button-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.29
  figures:
    fontFamily: "Inter"
    fontFeature: "'tnum' 1"      # modifier: prices, times, counts, points. Applied on top of a role above.

rounded:
  xs: "4px"
  sm: "8px"          # small inner elements: thumbnails inside rows, skeleton bars.
  control: "12px"    # buttons, inputs, search field, segmented track, snackbars, map pin tag.
  md: "14px"         # cards, dialogs, photos inside cards.
  lg: "20px"         # bottom-sheet top corners, offer card.
  full: "9999px"     # filter/choice chips, slot chips, status badges, photo tags, avatars, count pips.

spacing:
  xxs: "2px"
  xs: "4px"
  sm: "8px"
  md: "12px"
  base: "16px"
  lg: "20px"
  xl: "28px"
  xxl: "40px"
  section: "48px"
  gutter: "16px"
  content-max: "640px"   # centred content column on wide screens (customer scope).
  form-max: "420px"      # sign-in / sign-up column.

components:
  button-primary:
    backgroundColor: "{colors.rausch-cta}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.control}"
    height: "48px"
    padding: "0 20px"
  button-primary-pressed:
    backgroundColor: "{colors.rausch-cta-pressed}"
  button-primary-disabled:
    backgroundColor: "{colors.rausch-disabled}"
  button-secondary:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.button-md}"
    rounded: "{rounded.control}"
    height: "48px"
  button-text:
    textColor: "{colors.ink}"
    typography: "{typography.button-sm}"
    height: "44px"
  input:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.control}"
    height: "48px"
    padding: "16px"
  search-field:
    backgroundColor: "{colors.surface-soft}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.control}"
    height: "48px"
  chip-filter:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.button-sm}"
    rounded: "{rounded.full}"
    height: "36px"
  chip-filter-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-primary}"
  segmented-track:
    backgroundColor: "{colors.surface-soft}"
    rounded: "{rounded.control}"
    height: "44px"
  segmented-thumb:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.button-sm}"
    rounded: "10px"
  card:
    backgroundColor: "{colors.canvas}"
    rounded: "{rounded.md}"
    padding: "16px"
  status-pill:
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    padding: "4px 12px"
  photo-tag:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  section-header:
    textColor: "{colors.ink}"
    typography: "{typography.display-sm}"
  app-bar-title:
    textColor: "{colors.ink}"
    typography: "{typography.display-sm}"
---

# Design System: Tho

This file is canonical for the Flutter app (`app/lib/ui/tokens.dart`, `app/lib/ui/theme.dart`) and
the Next.js web app. Token names in the frontmatter are the shared vocabulary: the app spells them in
camelCase (`rausch-cta` = `AppColors.rauschCta`, `display-sm` = `AppText.displaySm`), the web in
kebab-case custom properties (`--color-rausch-cta`, `--text-display-sm`).

## Overview

**North star: "The Counter Book."** Tho replaces the notebook on a Thimphu salon's counter and the
phone tag a customer plays to get a chair. It should feel like a well-kept appointment book: white
paper, a confident hand for headings, plain print for everything else, and one red pen for the
thing you are meant to do next.

- **Mode: Operate.** Customers come to find a salon, pick a time and get on with their day.
  Scanning, consistency and thumb reach outrank expression. Brand lives in precise details.
- **One action colour.** Rausch is the red pen. If something is rausch, it is tappable or it is the
  current selection. It is never a background wash and never a badge for its own sake.
- **Identity is rare on purpose.** Crimson and gold appear a handful of times in a session: the
  splash, the booking-confirmed mark, empty-state glyphs, stars and loyalty. Scarcity is what makes
  them read as Tho rather than as decoration.
- **Headings have a voice; reading text does not.** Bricolage Grotesque carries screen, section and
  moment headings. Inter carries every list row, label, button, price and paragraph.
- **Specific, not generic.** Copy names real Thimphu places and real things (Nu, pay at the salon,
  the walk-in queue). No Bhutanese ornament or textile motif in the UI; identity comes from colour,
  type and words. Photographs belong to marketing and to salons' own covers, never to app chrome.
- Light theme only. Dark mode is out of scope for this version.

## Colors

| Role | Token | Rule |
|---|---|---|
| Filled action | `rausch-cta` | Every filled button and any action surface carrying white text. |
| Action accent | `rausch` | Active nav glyph, selected tab underline, links, focus ring, a selected glyph. Never under white text (3.53:1 fails). |
| Selected fill | `rausch-soft` | Behind a selected row/option whose label is rausch or ink. |
| Identity | `crimson` | At most one crimson element per screen: splash field, booking-confirmed check, empty-state glyph, loyalty balance. Never a button, never a fill behind a list. |
| Rating & reward | `gold` | Star glyphs, loyalty progress fill, stamps. Graphic only; gold-family text uses `gold-deep`. |
| Text | `ink` / `body` / `muted` | Ink primary, body secondary running text, muted meta. `muted-soft` only for disabled. |
| Control outline | `control-border` | Inputs, outlined buttons, unselected filter chips, circle icon buttons (WCAG 1.4.11, 3:1). |
| Decorative line | `hairline`, `hairline-soft` | Card edges, dividers, bar rules. Never the only boundary of a control. |

**Never:** violet or purple in any shade; gradients on surfaces, cards, text or fallback art (the
splash's crimson vignette is the single exception, because it must match the launcher artwork);
any new hue (teal, platform blue, extra greens); rausch-tinted discs as decoration; grey text on a
coloured surface.

**Fallback art** (no photo): a flat tint picked deterministically from `rausch-soft`, `gold-soft`,
`surface-strong`, with the initial in Bricolage, `ink`. No pastel ramps.

**Map "you are here":** an `ink` dot, 2.5px white ring, `ink` at 15% halo.

## Typography

**Families.** Bricolage Grotesque (OFL; bundled variable TTF `app/assets/fonts/BricolageGrotesque-Variable.ttf`)
for headings. Inter (OFL; bundled `app/assets/fonts/Inter-Variable.ttf`) for everything else.
No runtime font fetching anywhere; the web self-hosts the same files.

| Role (AppText) | Face | Used for |
|---|---|---|
| `display` 30 | Bricolage, opsz 36 | Onboarding headlines, booking-confirmed headline, "your turn" headline. Max one per screen. |
| `displayXl` 24 | Bricolage, opsz 24 | Screen hero titles, large sheet titles. |
| `displayLg` / `displayMd` 20 | Bricolage, opsz 20 | Salon name on its page, sheet titles. |
| `displaySm` 17 | Bricolage, opsz 17 | App-bar titles, section headers, empty-state titles, monogram initials. |
| `titleMd` / `titleSm` 14 | Inter | Card and row titles: salon names in lists, services, people. |
| `bodyMd` / `bodySm` 14 / 12 | Inter | Paragraphs, meta lines, helper text. |
| `caption`, `captionSm`, `badge` | Inter | Labels, chips, tags, pills, nav labels. |
| `buttonMd` / `buttonSm` | Inter 600 | Every button and text-button label. |
| figures (`AppText.tabular`) | Inter + `tnum` | Prices (`Nu 1,200`), times (`2:30 PM`), counts, points, queue positions. |

**Why this split.** Bricolage's ink traps and shifting width are the brand's voice, and voice
belongs where a person reads one line to orient themselves: a screen title, a section, a moment.
In rows repeated twenty times, and in numbers that must line up, that same character turns into
noise; Inter is quieter, has real tabular figures and stays legible at 11-12px. Buttons stay in
Inter so every action in the app speaks in the same instruction voice. Prices are data, so they
are Inter with tabular figures, never the heading face.

**Optical size.** In-app headings set `opsz` equal to their size (17-24). Only `display` goes
higher (36). CSS: `font-optical-sizing: auto` gives the same mapping; pin `display` with
`font-variation-settings: 'opsz' 36`.

**Weights.** Bricolage 600 / 700. Inter 400 / 500 / 600. No 700 Inter, no 800+ anything.

**Tracking floor** -0.02em. Body measure 45-75 characters; the 640px column enforces it on wide screens.

**Flutter note.** Heading styles set `fontWeight` and
`fontVariations: [FontVariation('wght', w), FontVariation('opsz', o)]` together. Never
`copyWith(fontWeight:)` a heading style (the variation would not follow); choose another role.

**Case.** Sentence case everywhere: "Top rated", "See all", "Book appointment", "My rewards".
No Title Case labels, no all-caps, no eyebrow labels above headings.

## Layout

- 4px base; the scale is in the frontmatter. `gutter` 16 is the single page margin.
- Rhythm: 8 between a header and its content, 12 between tightly related lines, 28 between
  sections. More space above a heading than below it.
- **Wide screens:** customer content sits in a centred column, max 640px (`ContentColumn`).
  Full-bleed exceptions: the map, salon cover photos, app bars, the bottom nav bar. Sign-in keeps 420.
- **Touch targets** ≥ 44×44 for everything tappable: text links ("Change", "See all"), segmented
  options, chips, favourite hearts, steppers, clear buttons. The mark may be smaller; the target may not.
- **Discover reading order:** search → one compact category row → salons near you / available
  today → #SpecialForYou → top rated → recommended.
- Horizontal rails: card 200 wide, image 110 high, gap 12.
- The sticky bottom bar holds the screen's one primary action; nothing competes with it.

## Elevation & Depth

Flat by default. **Declare elevation once: border or shadow, never both on one surface.**

| Tier | Value | Use |
|---|---|---|
| border | 1px `hairline`, no shadow | Every in-flow card: salon, booking, section, reward, walk-in. |
| `raised` | `0 1px 2px rgba(0,0,0,.05), 0 6px 16px rgba(0,0,0,.08)` | Things floating over photos or the map: photo tags, map pins, map search field, map card strip, recenter button. |
| `lifted` | `0 4px 10px rgba(0,0,0,.10), 0 10px 24px rgba(0,0,0,.12)` | The nav bar's centre scan action only. |
| `planeEdge` | `0 6px 14px rgba(0,0,0,.06)` | Under a header that content scrolls beneath (Discover). |
| sheets/dialogs | Material default, no surface tint | Bottom sheets (top radius 20), dialogs (radius 14). |

No nested cards: a card never contains another bordered or shadowed surface. Inside a card, use a
divider or spacing.

## Shapes

- Buttons, inputs, search field, segmented control: **12px** soft rectangles. Never pills.
- Cards, dialogs, photos inside cards: 14px. Bottom sheets: 20px top corners.
- Pills only for: filter/choice/category chips, time-slot chips, status badges, photo tags, count
  pips, onboarding progress segments.
- Circles only for: avatars, the nav centre action, 44px icon-only buttons, the "you are here" dot.

**Icons** (Hugeicons stroke via `AppIcon`; stroke derives from size):

| Token | px | Use |
|---|---|---|
| `xxs` | 16 | Disclosure chevrons, glyphs beside 11-12px text. |
| `xs` | 18 | Inline with body or meta text. |
| `sm` | 20 | Dense rows; the glyph inside a 44px icon-only button. |
| `md` | 24 | Default: app-bar actions, list leading icons, nav bar, buttons, Discover category chips. Theme `IconThemeData.size`. |
| `lg` | 28 | A glyph that is the subject of its tile (service tiles). |
| `xl` | 40 | Feature marks inside sheets (the confirmation check). |
| `display` | 48 | Empty-state glyph, no disc behind it. |
| `hero` | 72 | The full-screen reward-redemption mark only. |

Informational icons (star before a rating, pin before an address, clock before hours) carry a
`semanticLabel`, or sit in a `Semantics` node whose label states the value
("Rated 4.7 from 32 reviews"). Icon-only controls always have a tooltip or label.

## Components

- **Primary button** (`PrimaryButton` / themed `FilledButton`): 48 high, 12 radius, `rausch-cta`,
  Inter 14/600, full width in sticky bars. Busy keeps the fill with a white spinner.
- **Secondary button** (`OutlinedButton`): canvas, 1px `control-border`, ink label; pressed 2px ink.
- **Text button**: ink, Inter 12/600, 44×44 minimum target.
- **Input** (`BrandField` + theme): canvas, 1px `control-border`, focused 2px ink, error `error-text`, 12 radius.
- **Search field**: `surface-soft` fill, 1px `control-border`, 12 radius, 48 high, leading search glyph
  `sm`, trailing clear button (44 target, label "Clear search") once there is text.
- **Segmented control** (`AppSegmentedControl`): `surface-soft` track with 1px `hairline-soft` rim,
  12 radius, 44 high; selected thumb canvas + 1px `hairline`, 10 radius, ink 12/600; others muted.
  No shadows. Optional count after a label in figures.
- **Filter chip**: pill, 36 visible / 44 target, canvas + 1px `control-border`; selected ink fill,
  white label. Discover's category chips are 40 visible / 44 target and lead with a 24px (`md`)
  glyph, because there the glyph is part of the subject.
- **Card**: canvas, 14 radius, 1px `hairline`, no shadow. Photo cards clip the cover to the top corners.
- **Photo tag** (`PhotoTag`): white pill over a photo, `raised`, badge text in ink; rating tags lead
  with a gold star and use figures. Never rausch-filled.
- **Status pill** (`StatusPill`): pill, semantic soft fill with semantic text.
- **Section header**: Bricolage `displaySm`; optional trailing "See all" (rausch, 44 target).
- **Empty state**: 48px glyph in `crimson`, no disc; Bricolage `displaySm` title; one muted line; one action.
- **Progress meter** (`ProgressMeter`): 6px bar, `hairline-soft` track, `gold` fill (loyalty) or
  `ink` fill (packs), rounded ends; the numbers sit beside it as text, never inside a ring.
- **Map pin**: white 12-radius tag with a pointer, `raised`, gold star + rating in figures; an
  unrated salon shows its initial. Selected: ink fill, white text, drawn on top. No photos in pins.
- **Celebration** (`Celebration.play`): confetti in rausch, crimson, gold and ink only. Allowed only
  at: booking confirmed, reward redeemed, stamp card complete, queue "your turn".

**Motion.** `fast` 120ms (state flips), `base` 180ms (controls), `slow` 260ms (content that changes
size), `page` 220ms (routes). Enter `easeOutCubic`, exit `easeInCubic`. `spring` (`easeOutBack`)
is reserved for the star picker. No staggered list entrances, no pop-in, no bounce on counters or
cart badges, no scale-in on map pins. Under reduced motion (`MediaQuery.disableAnimations`) every
transition is instant, counters show their final value and confetti does not play.

## Do's and Don'ts

**Voice.** Plain, short, warm, second person. Lower-case "salon". `Nu 1,200`, km, `2:30 PM`.
Name real places when it helps ("Norzin Lam"). Say what happened and what to do next. Use a full
stop or an em-dash where you were tempted by an exclamation mark.

Do:
- Use rausch only for actions and the current selection.
- Keep one primary action per screen, in the sticky bar.
- Let Bricolage headings orient the eye; keep rows, prices and buttons in Inter.
- Use crimson at most once per screen, at a brand moment.
- Use gold for stars and loyalty progress; `gold-deep` for gold-family text.
- Give every icon-only control a tooltip or label and a 44px target.
- Constrain wide layouts to the 640px column.
- Write "pay at the salon"; write "Nu", never "BTN".

Don't:
- No exclamation marks and no emoji in UI strings ("You're booked", not "Appointment confirmed!").
  Chat reactions a person picks are content, not UI copy, and are exempt.
- No eyebrow labels above headings ("Location" above the city name).
- No gradients, glass, glows or coloured left borders on cards.
- No card inside a card; no border and shadow on the same surface.
- No progress rings standing in for a number; no hero-metric tiles.
- No PopIn, stagger or bounce on lists, counters or cart badges; confetti only at the four milestones.
- No pill-shaped buttons; no rausch-filled badges on photos; no white text on `#FF385C`.
- No violet, purple, teal or platform blue anywhere in the app.
- No Bhutanese ornament or textile pattern in app UI; no stock photography in app chrome.
- No claim the product can't back ("we'll remind you" only once push delivery is confirmed live).
- Never run `dart format` on the app; it is hand-wrapped.
