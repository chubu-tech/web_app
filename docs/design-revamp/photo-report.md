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

> Stand-in photographs via Wikimedia Commons: Nenad Stojkovic (CC BY 2.0), Mostafameraji (CC0), Kwamitsey (CC BY 4.0), Tomwsulcer (CC0), Ka23 13 (CC BY-SA 4.0), Crisco 1492 (CC BY-SA 4.0), יודוקוליס (CC BY-SA 4.0), Evan-Amos (public domain).

The CC BY and CC BY-SA files need that attribution on any page that shows them.

## Dealt moments

`moments.mjs pick --page service --count 2 --fits section,statement --photo` dealt:

1. `pinned-chapters` (scroll, section)
2. `picture-develops` (transition, section or hero, needs a photograph; look "film")

Copied unchanged, with `moments.js`, `lib.js`, and each folder's `demo*.html`, `meta.json`,
`moment.css`, `moment.js`, into `public/assets/moments/`. `diff -r` against the kit is empty.
