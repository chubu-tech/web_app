# Stand-in photographs and moments (Task 4.1)

All eight photographs are **stand-ins** from Wikimedia Commons, found with the taste-skill live
search (`photos.mjs search`) and fetched with `photos.mjs fetch`. **No real Tho salon appears in
any of them.** Nothing on a page may say they are stand-ins (no captions); write fresh alt text at
the point of use, because the Commons titles name other people's places. They live in
`public/photos/` as `<name>.webp` (1280 px wide, or 960 for the one portrait with no larger
render) plus `-960` and `-500` widths for `srcset`.

Kept for: subject sharp, plain colour, no readable business name or logo, no face presented as a
customer or stylist (hands, tools, chairs, the back of a head). Rejected: every clipper product shot
with a legible brand (Wahl, Philips, Hitachi), the hair-dye shelves (legible brand), frames with a
face in focus, and storefronts with signs.

Three kept files were edited after review, from the full-size Commons originals: a mirror face
cropped out, a logo cropped out, and a brand name on a comb retouched away (each marked in its
row; CC BY 2.0 asks that changes are indicated, which this report does).

| File | Subject | Author | Licence | Source page | Replace with |
|---|---|---|---|---|---|
| `hands-comb-cut.webp` (portrait, 960) | Barber's hands, comb and clipper at the back of a head (retouched: the comb's brand name removed) | Nenad Stojkovic | CC BY 2.0 | https://commons.wikimedia.org/wiki/File:Barber_cutting_hair_with_comb._Back_view_of_young_man_in_barber_shop.jpg | stand-in: replace with Tho's own photograph of a barber's hands mid-cut in a Bhutan salon |
| `back-of-head-clipper.webp` (square) | Clipper at the nape, back of a head, cape (cropped: the customer's face in the mirror removed) | Mostafameraji | CC0 | https://commons.wikimedia.org/wiki/File:Haicut_or_hair_salon_in_iran,_Job_and_business_-_Employment_06.jpg | stand-in: replace with Tho's own photograph of a haircut from behind |
| `hands-clipper-repair.webp` | Hands opening a clipper | Kwamitsey | CC BY 4.0 | https://commons.wikimedia.org/wiki/File:Hair_stylist_repairing_a_hair_clipper.jpg | stand-in: replace with Tho's own photograph of a stylist's hands with their tools |
| `barber-chairs.webp` | Row of barber chairs and a basin (cropped: a soft-drink logo on the back wall removed) | Tomwsulcer | CC0 | https://commons.wikimedia.org/wiki/File:Phoenix_Old_Spaghetti_Factory_restaurant_barber_chairs.JPG | stand-in: replace with Tho's own photograph of a partner salon's chairs and basin |
| `salon-interior.webp` | Empty modern salon seen through glass | Ka23 13 | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Beauty_salon_20211024_171434.jpg | stand-in: replace with Tho's own photograph of a salon floor |
| `comb.webp` | A black comb on white | Crisco 1492 | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Plastic_comb,_2015-06-07.jpg | stand-in: replace with Tho's own photograph of a comb or tool on a station |
| `shaving-brush.webp` | Old shaving brush | יודוקוליס | CC BY-SA 4.0 | https://commons.wikimedia.org/wiki/File:Shaving_brush_green.jpg | stand-in: replace with Tho's own photograph of a shaving brush at a barber's station |
| `shaving-set.webp` (portrait) | Razor and brush on a stand | Evan-Amos | Public domain | https://commons.wikimedia.org/wiki/File:Shaving-Set.jpg | stand-in: replace with Tho's own photograph of a barber's shaving set |

Footer credit line (built by hand: `photos.mjs credits` refuses until a page uses the files):

> Photographs via Wikimedia Commons: Nenad Stojkovic (CC BY 2.0), Mostafameraji (CC0), Kwamitsey (CC BY 4.0), Tomwsulcer (CC0), Ka23 13 (CC BY-SA 4.0), Crisco 1492 (CC BY-SA 4.0), יודוקוליס (CC BY-SA 4.0), Evan-Amos (public domain).

The CC BY and CC BY-SA files need that attribution on any page that shows them.

## Dealt moments

`moments.mjs pick --page service --count 2 --fits section,statement --photo` dealt:

1. `pinned-chapters` (scroll, section)
2. `picture-develops` (transition, section or hero, needs a photograph; look "film")

Copied unchanged, with `moments.js`, `lib.js`, and each folder's `demo*.html`, `meta.json`,
`moment.css`, `moment.js`, into `public/assets/moments/`. `diff -r` against the kit is empty.

## Taste-skill gate (Task 4.6, 2026-12-23)

Run against a production build on port 3199 (the plan said 3200; this lane's range is 3100-3199).

| Page | Result | Rounds |
|---|---|---|
| `/` | `GATE: OPEN 49 (rounds used up)` | 63, 50, 49 FAIL |
| `/for-salons` | `GATE: OPEN 32 (rounds used up)` | 38, 33, 32 FAIL |

### Fixed
- Scroll reveals removed from the footer and section headings (13 lines were invisible with scripts off).
- `picture-develops` is not dealt to a software page: unmounted, the two photographs stand still.
- One button height (48px); footer links and contact rows 44px on a phone; header on the 80rem container.
- Credits line no longer says "Stand-in"; phone top gap under the pinned section; `/for-salons` heading no longer cut at the phone fold.

### Waivers (`.taste-skill/waivers.json`, git-ignored)
Home:

```json
[
 {"check":"phone-number","target":"div#faq-panel-9","reason":"The product owner's real WhatsApp number, part of the live contact copy; the plan names it as waived."},
 {"check":"gaming-suspect","target":"lib/store-target.ts","reason":"Production /app store forwarding skips bot user agents; not a checker test, and the plan forbids changing it."},
 {"check":"credit-wall","target":"footer.border-hairline","reason":"CC BY and CC BY-SA stand-in photographs require named attribution on every page that shows them."},
 {"check":"text-contrast","target":"section#find","reason":"DESIGN.md sets muted text at 4.5:1 or more (measured 5.41:1); the 7:1 house bar is stricter than the product system."},
 {"check":"copy-headings","target":"h2#find-title","reason":"Plan global rule 6: copy changes only where a task names them; the headings are the owner's copy or salon names."}
]
```

For salons:

```json
[
 {"check":"phone-number","target":"section.mt-xl:nth-of-type(3)","reason":"The product owner's real WhatsApp number, the page's main action; the plan names it as waived."},
 {"check":"gaming-suspect","target":"lib/store-target.ts","reason":"Production /app store forwarding skips bot user agents; not a checker test, and the plan forbids changing it."},
 {"check":"credit-wall","target":"footer.border-hairline","reason":"CC BY and CC BY-SA stand-in photographs require named attribution on every page that shows them."},
 {"check":"moment-none","target":"(the page)","reason":"Spec and plan deal the moment to the homepage only; this is a plain document page and less is chosen."},
 {"check":"copy-headings","target":"article > section.mt-xl:nth-of-type(1)","reason":"Plan 4.5 keeps the document text; copy changes only where a task names them."}
]
```

### Open FAILs, both pages
- Page structure the kit expects and this design does not use: `.wrap`, `container`, `container-edges`,
  one or two screens per section (`section-height`, `section-tile`, `section-gaps`, `one-section`,
  `one-heading`, `hero-screen`), `row-lines`, `split-pair`, `off-grid`, `stagger`, `hole`, `no-visual`,
  `text-only` (pricing, questions).
- `nav-covers`: the guide's floating "How it works" button, shared with the app, not a marketing part.
- `focus-ring`: utilities that drop the outline replace it with a ring or serve product routes.
  `focus-visible`: the ring was checked by screenshot and shows (search field, "Email us").
- `tilt`: the open question's plus turned into a cross.
- `tap-size` (320): a salon card's name link, whose pseudo-element already covers the whole card.
- `empty-visual` (390): two demo salons' remote photographs did not load in the checker's off-screen carousel.
- `phone-number`, `gaming-suspect`, `credit-wall` and the like are waived above, not open.

### Dealt moments and photographs
`/`: the hero entrance and `pinned-chapters`. `/for-salons`: the hero entrance only (`moment-none` waived).
Every photograph on these pages from `public/photos/` is a stand-in (table above); app and console
screens are real captures of demo salons.

### Not checked
The pinned section in motion by eye, a real phone, the gate's full-run-only checks (forms,
reduced motion, hover, pause). `public/assets/moments/picture-develops/` is now unused.
