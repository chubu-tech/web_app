/**
 * Landing page content — copy and imagery in one place.
 *
 * IMAGERY: photographs are licensed stand-ins in `public/photos/` (credited by
 * `footer.credits`); app screenshots of demo salons are in `public/marketing/`.
 * Replace the stand-ins with Tho's own salon photography when there is some.
 *
 * COPY RULES:
 * - Plain words only. No "dashboard", "analytics", "CRM", "admin" — a salon
 *   owner in Thimphu should never need to decode a term.
 * - One idea per block. The product's purpose is stated once, in `hero.purpose`.
 * - Say who pays. Customers never pay; only salons subscribe. That has to be
 *   unmissable, not buried in the FAQ.
 *
 * PRICES AND PLAN FEATURES: the source of truth is
 * `app/lib/business/plans/plans_config.dart` in the tho repo — that is what an
 * owner actually sees in the app. Mirror it here; never the other way round.
 * (The prices are flagged as placeholders there too, so re-check before print.)
 */

export const brand = {
  /**
   * The platform, the company and the site. **Renamed from "Bhutan Salons" to
   * "THO"** — every surface reads this constant, so the header, the footer, the
   * page title, the OG image, the JSON-LD and the privacy policy all moved
   * together. Only `waitlist.back` had it hardcoded, and that is fixed too.
   *
   * `domain` deliberately did NOT change: bhutansalons.com is the domain that is
   * actually registered and serving. (`supportEmail` was in that sentence too, and has
   * since changed for its own reason — see the note on it below.)
   */
  name: "THO",
  /**
   * What you install. Still cased "Tho" because that is literally the Android
   * label, the iOS display name and the store listing — the platform is now the
   * same word, so this is a casing distinction rather than a naming one. Use it
   * where the page points at the download; `name` everywhere else.
   */
  appName: "Tho",
  tagline: "Book the chair. Skip the wait.",
  domain: "bhutansalons.com",
  /**
   * Where the product lives — **the same origin as this page, since the merge.**
   *
   * This used to be `NEXT_PUBLIC_APP_URL`, an absolute URL to `tho_web` on another origin,
   * with a `http://localhost:3000` fallback. That is now actively wrong twice over: the
   * product is these same routes, and an unset variable in production would have pointed a
   * visitor at their own machine. The env var is gone and the paths below are relative.
   *
   * Nothing reads these today — the header's "Sign in" was their only consumer and is parked
   * until the site is deployed. They are kept because that restore is a documented
   * intention, and the point of writing them down is that whoever performs it links to
   * `/sign-in` rather than reintroducing a cross-origin link to ourselves.
   */
  appPaths: {
    signIn: "/sign-in",
    discover: "/discover",
  },
  /**
   * The operator console in `../admin`, a third origin. Same mechanism and same
   * caveats as `appUrl` above — inlined at build, so a change needs a rebuild.
   *
   * `/login` is grounded: it is a real route in that repo and its proxy sends every
   * unauthenticated request there. **The port is not.** All three apps run a bare
   * `next dev`, so they fight over 3000 and whichever starts third happens to land
   * on 3002 — a plausible default, not a configured one. Set `NEXT_PUBLIC_ADMIN_URL`
   * locally rather than relying on the start order.
   */
  adminUrl: (
    process.env.NEXT_PUBLIC_ADMIN_URL || "http://localhost:3002"
  ).replace(/\/+$/, ""),
  /**
   * The mailbox on the footer and in the Organization JSON-LD. **Two readers, one
   * constant** — the structured data a crawler files under this Organization has to name
   * the same address a human reads at the bottom of the page, or the two disagree about
   * how to reach the same company.
   *
   * It was `hello@bhutansalons.com`, which **did not exist**, and then briefly a personal
   * address, on the reasoning that a real mailbox beats a branded one nobody opens. This
   * is that role address arriving: branded *and* read.
   *
   * **`legal.contactEmail` is deliberately still the old one and is not this.** It is the
   * address on a legal obligation — account deletion within `legal.deletionDays` — so it
   * moves when somebody decides it moves, not as a side effect of retitling the support
   * inbox. The two being one constant apart is exactly what makes that a decision rather
   * than a search-and-replace.
   */
  supportEmail: "thobhutansalons@gmail.com",
  /**
   * **A real number now**, replacing the `+975 17 00 00 00` placeholder. Two things read
   * it, so it had to be a form both accept: the footer's phone row (`tel:`) and the
   * WhatsApp icon in the same footer, which strips to digits for `wa.me/97517716523`.
   *
   * Kept in the international form the placeholder used, so those two derivations stay
   * correct — WhatsApp will not resolve a bare local number. The digits are 17716523; the
   * spacing is display only.
   */
  whatsapp: "+975 17 71 65 23",
  /** Dzongkha greeting, romanised so it renders on every device. */
  greeting: "Kuzuzangpo la",
  cities: ["Thimphu", "Paro", "Phuentsholing"],
  /**
   * Store listings, empty until the apps are published. Paste the real URLs here and the
   * badges point at them; while both are blank they fall back to the on-page download
   * section, which is a working destination rather than a dead link.
   *
   * **This is a launch switch, not an address book.** Filling it in flips every download
   * call to action on the site — the header CTA, both hero badges, the pricing panel and
   * the closing band — from "Coming soon to / join the waitlist" to a real store link, and
   * `MARKETING.md` names the two copy constants (`download.body`, `download.eyebrow`) that
   * have to change in the same commit. That is why the iOS listing below is **not** pasted
   * in here: see `appListing`.
   */
  stores: { ios: "", android: "" },
  /**
   * Both store listings' addresses, for the one surface that needs to reach them while
   * `stores` is still empty: `/app`, the branded share link.
   *
   * ## Why this is separate from `stores`
   *
   * They answer different questions. `stores` is *"has the site launched?"* — the switch
   * above, with copy consequences across nine components. This is *"where do the listings
   * live?"*, which has one consumer and no copy attached. The apps are live (iOS on the
   * Bhutan storefront, v1.1.0, released 2026-08-24) while the site still says "coming
   * soon", so the two genuinely have different answers right now, and collapsing them into
   * one constant would mean the share link could not exist until the whole site's launch
   * copy changed.
   *
   * ## The Apple URL, and why this exact form
   *
   * `ios.url` is the canonical address Apple itself reports as `trackViewUrl` (minus the
   * `?uo=4` analytics parameter). **The country segment is not optional.** Verified
   * against Apple, not assumed:
   *
   * | URL                                          | Status |
   * | -------------------------------------------- | ------ |
   * | `apps.apple.com/bt/app/id6801982891`         | 200    |
   * | `apps.apple.com/app/id6801982891`            | 404    |
   * | `apps.apple.com/us/app/id6801982891`         | 404    |
   * | `itunes.apple.com/app/id6801982891`          | 404    |
   *
   * The app is published to the **Bhutan storefront only**, and the storefront-less form
   * that usually redirects does not exist for it. So a link without `/bt/` is a 404 that
   * unfurls as nothing — which is what was being shared before this was written down.
   * `itunes.apple.com/lookup?id=6801982891` returns `resultCount: 0` and the same lookup
   * with `&country=bt` returns 1, which is the machine-readable form of the same fact.
   *
   * ## The Play URL is the plain one, and it resolves everywhere
   *
   * Google has no storefront segment: availability is a property of the listing, not the
   * URL, so `play.google.com/store/apps/details?id=<package>` is the whole address and
   * returns 200 regardless of the caller's region. No `&hl=` or `&gl=` — both are display
   * hints Google infers anyway, and pinning them means a shared link that renders in the
   * sharer's language rather than the reader's.
   *
   * ## `id` beside each `url`
   *
   * Because the id is the stable identity and the URL is not. Apple regenerates the
   * `tho-bt` slug from the listing's name if the name ever changes, while `id6801982891`
   * never moves; Google's URL *is* the package name. Anything that has to construct a
   * store URL should build it from `id`.
   *
   * **A warning that belongs here rather than in a commit message:** neither listing's
   * own unfurl is ours to fix. Apple serves *"Tho.bt App - App Store"* with its literal
   * `Placeholder.mill` image, and Google serves *"Tho - Que & Appointment App - Apps on
   * Google Play"* — note Google's own listing spells it *Que*. Those are App Store Connect
   * and Play Console edits, not repo edits. `/app` exists because it is the one link in
   * this chain whose preview we control.
   */
  appListing: {
    ios: {
      id: "6801982891",
      url: "https://apps.apple.com/bt/app/tho-bt/id6801982891",
    },
    android: {
      id: "bt.tho.app",
      url: "https://play.google.com/store/apps/details?id=bt.tho.app",
    },
  },
  /**
   * Social profiles, for the footer's Follow us row.
   *
   * **WhatsApp is the only real one, and it is now genuinely real** — derived from
   * `whatsapp` above, which used to be the placeholder +975 17 00 00 00 this note told
   * you to check before launch. It has been checked; it is a live number.
   *
   * The other three have no account yet: paste the profile URLs here and the icons
   * point at them with no other edit. Until then they fall back to the site root,
   * which is a harmless destination rather than a 404.
   */
  social: {
    facebook: "",
    instagram: "",
    tiktok: "",
  },
} as const;

/**
 * Root-relative (`/#id`, not `#id`) so the same header works on `/privacy` and
 * `/q/<id>`, where a bare hash would only rewrite the URL and scroll nowhere.
 * On the home page it still resolves to a plain anchor scroll.
 *
 * "Find a salon" is not a row here: it is the header's button (`findSalon` below), and a
 * third copy of one action fails the taste gate.
 */
export const nav = [
  { label: "How it works", href: "/#how-it-works" },
  { label: "Live queue", href: "/#queue" },
  // A real route since `/for-salons` shipped — an anchor cannot rank, and this is the
  // entry point for every owner-side query.
  { label: "For salons", href: "/for-salons" },
  { label: "Pricing", href: "/#pricing" },
] as const;

/**
 * The link into the product — **parked, and currently rendered nowhere.**
 *
 * The reason it was parked has changed completely, and the note is worth updating rather
 * than deleting. It used to point at `brand.appUrl`, an absolute URL to a `tho_web` that
 * was not deployed, so on every real visit the button led to `http://localhost:3000` —
 * *the visitor's own machine*. That was worse than a 404.
 *
 * **That hazard is gone: the product is these same routes now.** `/sign-in` is a real
 * route in this application, same origin, no environment variable involved and nothing to
 * misconfigure. What keeps the button parked is a product decision rather than a technical
 * one — the header's one action is Find a salon (`/discover`), and sign-in is parked.
 *
 * The restore is now one step, not two: render it beside `findSalon` in the bar and at the
 * foot of the mobile menu in `components/marketing/site-header.tsx`, and re-add the
 * quick-links row in `components/marketing/site-footer.tsx`, all reading from here.
 *
 * Two things still hold. One label serves both audiences, because `/sign-in` picks the
 * landing route from the account's role (owner → `/business`, customer → `/discover`). And
 * there is deliberately no `?next=`: `safeNext` reduces the parameter to a same-origin path,
 * and the marketing homepage is not somewhere to send somebody who just signed in.
 *
 * It is also deliberately not a row in `nav` above: that array feeds the section links and
 * the mobile menu's rows, so a sign-in row would land in the wrong visual group.
 */
export const signIn = {
  label: "Sign in",
  href: brand.appPaths.signIn,
} as const;

/** The site header's one action, on the bar and at the foot of the mobile menu. */
export const findSalon = {
  label: "Find a salon",
  href: brand.appPaths.discover,
} as const;

/**
 * The search band. Plain words on purpose — a salon owner or a customer in
 * Thimphu should not have to decode "filters" or "facets".
 *
 * Note what the wording does NOT claim: choosing a day and a time narrows to
 * salons that are *open* then. Picking an actual slot happens in the app, since
 * there is no public availability lookup.
 */
export const search = {
  /* No `_accent_` markers: this heading reads in one voice. The serif italic is
     still the house style for an emphasised word elsewhere — see `pricing.title`. */
  title: "What do you need, and when?",
  body: "Every salon here is live on Tho. Pick what you want then book or join the queue.",
  treatment: {
    label: "What you want done",
    placeholder: "Anything",
    anyLabel: "Anything",
    heading: "Popular with these salons",
  },
  place: {
    label: "Where",
    placeholder: "Anywhere",
    anyLabel: "Anywhere",
    nearMe: "Use my location",
    locating: "Finding you…",
    denied: "We couldn’t get your location — pick a town instead.",
    unsupported: "This browser can’t share a location — pick a town instead.",
  },
  when: {
    label: "When",
    placeholder: "Any day",
    anyLabel: "Any day",
    today: "Today",
    tomorrow: "Tomorrow",
    timeLabel: "Time of day",
    anyTime: "Any time",
    note: "Shows salons open then. You’ll pick an exact time in the app.",
  },
  submit: "Search",
  clear: "Clear",
  counts: {
    salons: "Salons",
    treatments: "Treatments",
    professionals: "Stylists",
  },
} as const;

/** Copy for the salon grid — recommendations, nearby, and search results. */
export const results = {
  /** A shortlist, and the wording has to say so — see `recommended()`. */
  recommendedTitle: "Recommended",
  recommendedBody:
    "Our pick of the highest-rated salons customers have actually reviewed.",
  nearbyTitle: "Near you",
  nearbyBody: "The closest salons to where you are now.",
  nearbyPrompt: "Share your location and we’ll show the salons closest to you.",
  nearbyAction: "Show salons near me",
  nearbyNone: "None of the salons near you have put themselves on the map yet.",
  resultsTitle: "Salons",
  partialHeading: "Might also suit",
  partialBody:
    "These haven’t filled in everything yet, so we couldn’t check them against all of your choices.",
  emptyTitle: "Nothing matched everything",
  emptyBody: "Try widening one of your choices.",
  featured: "Featured",
  cta: "Book in the app",
  offline:
    "The salon list isn’t available right now. Everything else on this page still works.",
} as const;

export const hero = {
  title: "Book a salon or barber in Bhutan",
  /** The product's purpose, in one sentence. Read by the OG image, the manifest and JSON-LD. */
  purpose:
    "Book ahead or scan the QR code to join the queue and avoid waiting in line.",
  /** Follows the salon count in the fact line under the tagline. */
  freeLine: "Free for customers",
  ownerCta: { label: "I run a salon", href: "/for-salons" },
  image: "/photos/hands-comb-cut-960.webp",
  imageAlt: "A barber's hands working a comb and clipper at the back of a head",
  screen: "/marketing/app-salon.jpg",
  screenAlt: "A salon's page in Tho, with its rating, photos and a book button",
} as const;

export const services = [
  "Haircut",
  "Beard trim",
  "Colour",
  "Blow-dry",
  "Bridal",
  "Manicure",
  "Head massage",
  "Shave",
] as const;

/** The two ways a customer gets into a chair — the heart of the product. */
export const twoWays = {
  title: "Book ahead or walk in",
  body: "Plan ahead or walk in. Either way you know exactly when it’s your turn.",
  options: [
    {
      title: "Pick a time that fits your day",
      body: "Choose the salon, the stylist and the slot. Confirmed on the spot, with a reminder before your schedule.",
      points: ["Prices shown up front", "Reschedule in two taps"],
      screen: "/marketing/app-book.jpg",
      screenAlt: "Choosing an appointment time in Tho",
      image: "/photos/back-of-head-clipper.webp",
      alt: "A clipper at the nape of a neck during a haircut",
    },
    {
      title: "Join the queue with one scan",
      body: "Scan the QR at the door and take your place in the virtual queue — then wait wherever you like.",
      /*
        "Pinged two turns ahead" was the second point and it was **not true** when it was
        removed: every `queue_your_turn` row in the outbox was `failed` with "no deliverable
        channel" and `devices` had no rows. What replaced it is what the queue page actually
        does, and it is the thing the product is genuinely better at than a paper list: the
        position updates itself.

        **Push has since gone live upstream** (15 registered devices, a `queue_your_turn`
        sent over the `push` channel — measured 2026-08-18), and `faq`'s answer now says so.
        These two points are **deliberately unchanged**, for a reason that is about audience
        rather than truth:

        - This step is about scanning a QR code, and its first point is *"No app needed to
          join"*. A notification claim two lines under that would read as a promise to the
          browser reader — who is the person this step is for, and who gets no push,
          because Web Push is deferred by decision here.
        - The FAQ has room to name which client does what. Two short lines do not.

        So the qualified version lives in the one place that can carry the qualification. If
        Web Push is ever built, this is the point that changes.
      */
      points: ["No app needed to join", "Your place updates live"],
      screen: "/marketing/app-queue.jpg",
      screenAlt: "Joining a salon's walk-in queue, choosing a barber and a service",
      image: "/photos/barber-chairs.webp",
      alt: "A row of barber chairs beside a wash basin",
    },
  ],
} as const;

export const queueSection = {
  eyebrow: "Virtual queue",
  title: "Watch the line move, live",
  body: "Your position and wait time update as each chair frees up. Run your errands and walk back when you’re two away.",
  qrCaption: "Scan at the door",
  qrSub: "You’re in line in 3 seconds",
  queue: [
    { name: "Sonam D.", service: "Beard trim" },
    { name: "Karma W.", service: "Haircut + wash" },
    { name: "You", service: "Haircut" },
    { name: "Tashi P.", service: "Colour touch-up" },
    { name: "Pema L.", service: "Kids cut" },
  ],
} as const;

/**
 * The owner band on the homepage.
 *
 * **`features` must stay four long.** `components/marketing/for-salons.tsx` holds
 * `ICONS = [CalendarDays, UsersRound, Users, TrendingUp]` and reads `ICONS[i]` per panel, so
 * a fifth entry here renders a panel with no icon. The shop and prepaid packs therefore
 * arrived in the `body` line and in the fourth panel's wording rather than as a fifth panel;
 * the full owner story lives on `/for-salons`, which is prose and has room for it.
 */
export const forSalons = {
  title: "Run the whole shop from one screen",
  body: "Today’s bookings, the walk-in line, your stylists, your price list, the things you sell and how the week is going — all in one place you open on a laptop or a phone.",
  features: [
    {
      title: "Today’s bookings",
      body: "See every chair by the hour. Move a booking and the customer is told for you.",
    },
    {
      title: "The walk-in line",
      body: "See who scanned in, change the order, or close the line when the shop is full.",
    },
    {
      title: "Stylists & prices",
      body: "Set who works when, what you offer, and what each service costs.",
    },
    {
      title: "How the week went",
      body: "Bookings, customers who came back, your busiest hours and what sold — in plain numbers.",
    },
  ],
  screen: "/marketing/console-calendar.jpg",
  screenAlt:
    "The owner calendar in Tho for a demo salon: one day’s appointment, what it is expected to take, and buttons to complete it or mark a no-show",
  cta: { label: "See plans for salons", href: "/for-salons" },
} as const;

/**
 * The proof band, between the owner section and the price list.
 *
 * ## Why this is figures and not quotes
 *
 * The slot it fills is the one a landing page normally gives to testimonials, and
 * this page deliberately has none. `MARKETING-ARCHITECTURE.md` records why, under
 * "Before this goes live": *"Social proof was removed on purpose: the earlier
 * testimonials and stat figures were invented. Add them back only with real,
 * consented quotes and measured numbers."* Writing a salon owner's words for them
 * is not a design decision, and a redesign is not a licence to reopen it.
 *
 * So the band answers the same question — *is anyone actually using this?* — with
 * the only material that needs nobody's consent: **counts of what is already live**,
 * read from the same build-time salon index the search band runs on. Every figure is
 * derived at render from `SalonIndex`; there is no number typed into this file, and
 * there is nothing here that can drift from what the search band shows a few
 * hundred pixels above it.
 *
 * The band renders **nothing at all** when the index is empty — a build that could
 * not reach the database would otherwise print four zeroes under a heading that says
 * "live right now".
 *
 * When there are real, consented quotes, they belong beside this — not instead of
 * it.
 */
export const proof = {
  /** Words that follow each count in the finder's fact line: one, then many. */
  stats: {
    salons: ["salon listed", "salons listed"],
    treatments: ["treatment to book", "treatments to book"],
    professionals: ["stylist or barber", "stylists and barbers"],
    towns: ["town covered", "towns covered"],
  },
} as const;

/**
 * The supporter credit — a byline under the hero's store badges, and a line in the
 * footer mast.
 *
 * ## The copy says almost nothing, and that is the decision
 *
 * It names who supports Tho and stops. There is no line about what Dabtong House
 * does, what the arrangement is, or what it has enabled — because nobody has told us,
 * and this file is two paragraphs away from the note explaining that the site's
 * testimonials were removed for being invented. A partnership blurb written on the
 * partner's behalf is the same failure in a nicer suit: it puts words in the mouth of
 * a named third party who has not seen them.
 *
 * There **was** a `body` here — *"Tho is built in Bhutan, with the support of Dabtong
 * House."* — and it is gone with the band that rendered it. Both surfaces now set the
 * label beside the mark and nothing else, so a sentence nobody draws is a sentence
 * this file is only claiming to have. If a blurb is ever agreed with Dabtong House it
 * comes back with a renderer, not before.
 *
 * ## The spelling is `Dabtong`, from the artwork
 *
 * The request that prompted this said "Daptong"; the supplied PDF sets **DABTONG**
 * in the wordmark, and a logo is the one place a company's own spelling is not in
 * question. The `b` is what the vector says. Worth a second look before print all the
 * same — this constant is the only place the name is typed, and the wordmark beside
 * it is drawn rather than set, so the two cannot silently disagree.
 *
 * ## `href` is empty on purpose
 *
 * Same convention as `brand.stores` and `brand.social`: an unset URL renders the
 * lockup as a plain lockup rather than as a link to nowhere. Paste the address here
 * and both the hero byline and the footer credit become links, with no other edit —
 * `SupporterCredit` and `DabtongCredit` each branch on `length > 0`. A dead link under
 * a supporter's name is worse than no link at all.
 */
export const supporter = {
  /**
   * The hero byline's tracked-caps label, set as a `<span>` rather than through
   * `Eyebrow` or as a heading. `ui/section.tsx` caps the site at two eyebrows, and the
   * hero's only heading is the `<h1>` — see `SupporterCredit` for why this takes
   * neither.
   */
  label: "Supported by",
  name: "Dabtong House",
  /** Paste the website here to turn the lockup into a link. See the note above. */
  href: "",
  /**
   * The footer's one-line version, which sets the name as text beside the mark
   * instead of drawing the wordmark. See `DabtongCredit` for why.
   */
  footerLabel: "Supported by",
} as const;

/**
 * **Prices are mirrored from `../tho/app/lib/business/plans/plans_config.dart`, never
 * set here.** That file is what a salon owner actually sees inside the app, and it is
 * explicit: the final launch prices set 2026-08-03 are **Nu 399 / 699 / 1,499** a month,
 * and **there is no free tier** — Basic is the entry price, not a giveaway, so no copy
 * anywhere may describe any *salon* plan as free. `../tho_web/lib/plans.ts` carries the
 * same three figures.
 *
 * This block had drifted from both of them on two counts: Basic read *"Free"*, and
 * Growth read *"Nu 799"* — a price no version of the product has ever charged. Since the
 * whole page's claim is "customers never pay, only salons do", a wrong salon price is
 * the one number here that has to be right.
 *
 * **What is still free is the customer**, and that is a different claim carried by
 * different copy: the `customer` panel below (Nu 0, forever), the first FAQ answer and
 * the download band. None of those changed and none of them should — see the "Say who
 * pays" rule in `AGENTS.md`. (`hero.freeNote` was a fourth carrier of it and is gone —
 * the hero badge was removed, so the hero itself no longer says who pays.)
 *
 * ## The feature lists mirror the entitlements gate, not a wish list
 *
 * Every bullet below is a capability that exists and is gated at the tier it is listed
 * under. The tier split is `../tho/app/lib/data/entitlements.dart` (ported verbatim as
 * `lib/entitlements.ts`), which is the only thing that decides what a plan unlocks;
 * `plans_config.dart` is the app's own rendering of the same three cards. Anything a
 * salon cannot actually do at the tier it is sold under does not belong here — a price
 * list is the one place on this page where a wrong claim is a refund conversation, and
 * the plan is flipped by an operator out-of-band, so there is no refund path.
 *
 * **Two bullets were removed as unimplemented**, both from Pro, and both were flagged by
 * the app's own pre-launch audit (`../tho/docs/launch/2026-08-06-prelaunch-audit-findings.md`):
 *
 * - *"Shown higher in search"* — finding **A3-04**, filed as a truthfulness problem
 *   rather than a feature gap. `Feature.priorityPlacement` is read by **no code in either
 *   client**: `recommendations.dart`'s `_score` has no plan term and there is no ranking
 *   code in `supabase/` at all, so a Pro salon ranks identically to a Basic one. Put the
 *   bullet back only when the recommender actually scores the plan.
 * - *"Deposits & no-show cover"* — the deposit half is real (`record_payment`, Pro-gated,
 *   with kinds `deposit | balance | full | refund`) and is now stated as what it is. The
 *   **no-show cover half is not built**: `businesses.late_fee_amount` exists with a
 *   default of 0, is not in the owner-updatable column grant, and is referenced by no
 *   function in the schema. Nothing charges anybody for a no-show.
 *
 * **Three implemented capabilities were added**, each verified against its gate rather
 * than inferred from a plan card: offers (`offers/offers_screen.dart` carries no plan
 * check at all, so it is a Basic feature), rebooking nudges
 * (`enqueue_rebooking_nudges` filters `plan in ('growth','pro')`) and style selection at
 * booking (`set_booking_hairstyle` is Pro-gated in SQL and `time_step.dart` passes
 * `offerStyles: entitlements.has(Feature.stylePicker)`). The last one is a Pro perk the
 * app's own card omits.
 *
 * ## The 2026-08-18 sync — what the shop rework and packs added
 *
 * Growth's one product line became three, and Pro gained a sixth. Both follow the rule
 * above rather than bending it: every added capability is gated at the tier it is listed
 * under, and each is named at the call site in the tier's own comment.
 *
 * The judgement worth recording is what was **not** added. The shop now has product pages,
 * verified reviews, a wishlist, five merchandising rails and a checkout with delivery,
 * promo codes and points — and **none of that reached a customer-facing surface on this
 * site.** Four products exist platform-wide, one salon lists them, and
 * `businesses.delivery_enabled` is false on every row, so a customer sentence about buying
 * or delivery would advertise something nobody can currently do. Upstream reached the same
 * conclusion for the store listing and wrote it down: *"No mention of the Shop / product
 * storefront. It exists in the app but has 4 products and an empty brand facet."*
 *
 * An owner card is a different audience, and that asymmetry is deliberate: it lists what a
 * salon can switch on, which is true the day they subscribe. The customer copy waits for
 * shelves with things on them.
 *
 * Two things are deliberately NOT claimed, and both are traps:
 *
 * - **The salon's opening hours.** The Flutter app only ever *reads* `business_hours`
 *   (`Api.businessHours` is a select; there is no writer), so an owner cannot edit them
 *   in the app. `tho_web` has an editor. What both clients can edit is a **stylist's**
 *   working hours, which is also the table that actually gates bookings — hence "who
 *   works when" rather than "your opening hours".
 * - **The five hidden analytics cards.** New vs returning, Top services, Staff
 *   leaderboard, Completion & no-shows and Peak hours are commented out of
 *   `insights_tab.dart` at the owner's request (THO-55) — working features, not dead
 *   code, and `tho_web` draws all nine. Growth's bullet therefore names only what the app
 *   renders today: the KPI figures, the revenue trend and the monthly goal.
 */
export const pricing = {
  title: "Customers never pay. Only salons do.",
  body: "Booking a chair and joining a queue cost you no booking fee.",
  note: "Paid salon plans are billed monthly in Ngultrum. Pay by bank transfer or mBoB — we switch your plan on within a day.",
  /** The free-for-customers panel that sits beside the salon plans. */
  customer: {
    label: "If you’re booking a haircut",
    price: "Nu 0",
    period: "forever",
    /*
      "and getting reminders" was removed from the end of this sentence. Reminders are a
      **Growth** feature — `enqueue_booking_reminders` returns early below that tier — and
      13 of the 16 live salons are Basic, so for most customers no reminder is ever sent.
      The app's own audit files that as A4-01: the per-booking "Remind me" toggle is shown
      at every salon and only enqueues at some. Listing it among the things that are free
      for customers made a salon's plan read as a customer entitlement.

      What is left is unconditional at every tier: search, booking and the queue. The same
      claim is still made in `faq[0]` and in `twoWays.options[0].points` — fix those
      together with this one, or not at all, so the page does not contradict itself.
    */
    body: "Everything a customer needs is free — searching salons, booking a time and joining the walk-in queue.",
    points: ["No booking fee", "No card needed", "No charge at the door"],
    cta: findSalon,
  },
  /** Where every plan's button goes: the owner page's "get started" block. */
  planHref: "/for-salons#start",
  salonHeading: "If you run a salon",
  tiers: [
    {
      name: "Basic",
      price: "Nu 399",
      period: "/mo",
      tagline: "Get found and take bookings.",
      /*
        Nothing here is gated: `Entitlements` unlocks the empty set at Basic, so every
        line is a capability an ungated salon has today.

        **The walk-in queue joined this card, and it is a correction rather than an edit.**
        `20260902000003_queue_for_all_plans.sql` removed the `plan in ('growth','pro')` gate
        from `join_queue`, `check_in_booking` and `queue_active_line`, so the queue is
        unconditional at every tier and `businesses.queue_enabled` — the owner's own switch —
        is the only control. It sat under Growth on this card and on `/for-salons` after that
        shipped, which is a published claim about what a subscription buys, and the same
        defect as the "priority placement" line struck from Pro. `plans_config.dart` upstream
        carries the matching label. Note the existing Basic salons ship switched **off**, so
        an owner opts in from Settings rather than finding a line already running. Four were missing from this card
        and are real — the service list and prices, a stylist's working hours, the message
        thread with a customer, and offers, which carry no plan check anywhere.

        "1 stylist" is enforced by the `staff_members_basic_cap` trigger
        (`20260807000004`), not just by the Dart cap — it raises P0001 on an insert that
        lands active or an update that flips inactive → active.
      */
      features: [
        "Listed in the app, found by customers nearby",
        "Online bookings, confirmed on the spot",
        "Today’s bookings, hour by hour",
        "Today’s numbers at a glance",
        "Your services, prices and who works when",
        "Your profile, photos and reviews",
        "Message customers and post offers",
        "The walk-in queue, joined by QR at your door",
        "1 stylist",
      ],
      cta: "Start with Basic",
      featured: false,
    },
    {
      name: "Growth",
      price: "Nu 699",
      period: "/mo",
      tagline: "For a full team and a full book.",
      /*
        The eight `_growthAdds` entitlements, plus rebooking nudges — which is a ninth
        Growth capability with no `Feature` of its own, gated directly in SQL
        (`enqueue_rebooking_nudges` filters `plan in ('growth','pro')`).

        Seven of the eight are enforced server-side. `weekView` is the exception and
        structurally so: it reads the owner's own bookings through RLS, so there is no RPC
        to gate — a trivially bypassable perk, not a disclosure.

        "your busiest hours" is gone from the last line: the peak-hours heatmap is one of
        the five cards commented out of the app's Insights tab (THO-55). The three figures
        named instead are what the app actually draws at Growth.
      */
      features: [
        "Everything in Basic",
        "As many stylists as you like",
        "Week view",
        "Reminders sent for you",
        "Your customer list and visit history",
        "Nudges that bring back customers who drift",
        /*
          These three lines replaced one — "Sell products in the app" — and every word of
          them is a capability that shipped upstream in the shop rework (slices 1–4,
          2026-08-10 to 2026-08-15), gated at Growth like the storefront itself:

          - pickup **or delivery**: `businesses.delivery_enabled` / `delivery_fee_nu` /
            `delivery_radius_km` / `delivery_free_over_nu`, and the `out_for_delivery` →
            `delivered` half of `set_order_status`.
          - discount codes: `promo_codes` + `upsert_promo_code` / `expire_promo_code`,
            owner-only and Growth+.
          - money in: `record_order_payment`, the order-side twin of `record_payment`.
          - what sells: `product_analytics`, Growth+, drawn as the Insights tab's Shop
            section.

          Written as three plain lines rather than four technical ones, per the "no
          storefront, no analytics" writing rule. **No customer-facing shop claim was added
          anywhere on this site** — 4 products exist platform-wide, one salon lists them and
          `delivery_enabled` is false everywhere, so a customer promise would be a promise
          nobody can keep yet. Upstream's own store listing takes the same line, in writing:
          "No mention of the Shop / product storefront." An owner card is a different
          audience — it lists what the salon *can switch on*.
        */
        "Sell products from your salon page, for pickup or delivery",
        "Discount codes, and payment recorded when you collect it",
        "Rewards for regulars — points from visits and from what they buy",
        "How the week went — bookings, takings, monthly goal, and what sells",
      ],
      cta: "Choose Growth",
      featured: true,
    },
    {
      name: "Pro",
      price: "Nu 1,499",
      period: "/mo",
      tagline: "For busy shops with a big team.",
      /*
        The three `_proAdds` entitlements that are real, split by what an owner actually
        does with them. Every one raises P0001 below Pro in SQL, quoted from the
        migrations: 'payroll requires Pro' (`set_staff_pay`, `payroll_report`), 'tax report
        requires Pro' (`tax_estimate`), 'payments require Pro' (`record_payment`).

        The customer's phone and WhatsApp sit under `Feature.deposits` rather than a
        contact feature of their own — an odd bundling, but it is the live gate
        (`client_detail_screen.dart:98`, `business_booking_detail_screen.dart:158`).

        Style selection is `Feature.stylePicker`, added here because it is a real Pro perk
        that the app's own card forgets to sell: `set_booking_hairstyle` is Pro-gated and
        the customer's booking flow only offers the picker when the salon has it.

        "Shown higher in search" was here and is not a feature — see the note on A3-04
        above. Do not restore it without a plan term in the recommender.
      */
      features: [
        "Everything in Growth",
        "Staff pay, commissions and payroll",
        "A Bhutan income-tax estimate",
        "Deposits and payments recorded on a booking",
        "Call or WhatsApp a customer from their booking",
        "Customers pick the exact style they want",
        /*
          **Prepaid packs — new on 2026-08-16 upstream, and the one Pro perk that arrived
          with its whole implementation rather than ahead of it.** Five tables, seven RPCs,
          `Feature.servicePacks` in `_proAdds`, and a `create_booking` argument that spends a
          credit inside the booking's own transaction.

          It is worth knowing why that matters on this page. Pro carried four perks at
          Nu 1,499, one of which ("Priority placement") did not exist — which is exactly the
          finding that got it deleted. This line is the opposite case, and the upstream
          entitlements file says so at the point of adding it: "This one ships WITH its
          implementation."

          The wording states the handshake because the handshake is the product: money never
          moves in-app, so a pack is an agreement the salon honours at the counter. Saying
          "sell 10 cuts up front" without "paid at the counter" would imply this site takes
          the payment.
        */
        "Sell prepaid packs — ten cuts up front, paid at your counter",
      ],
      cta: "Choose Pro",
      featured: false,
    },
  ],
} as const;

/**
 * The questions, and the answers a search engine or an assistant will quote.
 *
 * This list grew from four to twelve, and the shape of every entry changed. Both are
 * deliberate and neither is padding.
 *
 * ## An answer is extracted without its page, so it has to stand up alone
 *
 * These strings are lifted into `FAQPage` markup by `app/(marketing)/page.tsx` and, from
 * there, into an answer box or an assistant's reply with nothing around them. So each one
 * is written to the rules that survive that trip:
 *
 * - **The first sentence answers the question.** A paragraph that builds to its point gets
 *   truncated before the point.
 * - **No pronoun subjects.** *"It's free"* is useless once extracted; *"Booking a salon on
 *   THO is free"* is quotable. Every answer names THO or the salon rather than leaning on
 *   the question for its subject.
 * - **The place is named in the sentence, not inferred.** An engine answering *"how do I
 *   book a salon in Bhutan"* cannot infer the country from a page it did not retrieve.
 * - **Numbers, not adjectives.** "Nu 399 a month" is citable; "affordable" is not.
 *
 * ## Two answers were removed because they were not true
 *
 * This is the important part and it is not a style change.
 *
 * - ***"What if I miss my turn?"* claimed *"You get a message two turns ahead, and again
 *   when you're next."*** Nothing sent that message on any platform when it was written:
 *   every `queue_your_turn` row in the outbox was `failed` with "no deliverable channel"
 *   and `devices` had no rows, so the promise was kept by nothing. The same false claim
 *   lived in `twoWays.options[1].points` as *"Pinged two turns ahead"* and was corrected
 *   there in the same change, because a page that contradicts its own FAQ is worse than
 *   either version alone.
 *
 *   **Both halves of that have since moved, and this is the live example of why a "removed
 *   as untrue" note has to be re-checked rather than trusted.** Push now delivers — the FCM
 *   credential is set, 15 devices are registered and a `queue_your_turn` has been sent over
 *   the `push` channel. The replacement answer was itself a denial, so it went stale in the
 *   opposite direction and is rewritten again; see the note at the answer. The point stands:
 *   claims here are checked against the database, not against the last version of this file.
 * - ***"Create an owner account"*** described a flow that does not exist. Sign-up is
 *   customer-only by design — an owner is onboarded by an operator who creates the account
 *   and the salon together, and `businesses.status` defaults to `pending` review, so a
 *   self-served owner would land on a console with no salon in it. The answer now
 *   describes the real path.
 *
 * The rule both corrections come from is this repo's own: **say only what the row can
 * support.** It was written about notification copy and it binds harder here, because an
 * FAQ answer is a claim attributed to us and repeated by machines that will not check it.
 */
export const faq = [
  {
    q: "Does it cost anything to book a haircut?",
    /*
      Reminders dropped from the list, for the reason spelled out on `pricing.customer`:
      they are a Growth feature, so at a Basic salon — 13 of the 16 live ones — none is
      ever sent, and naming them here made a salon's plan read as a customer entitlement.
      This answer and that panel carried the same sentence, so they had to change together
      or the page would answer its own pricing section.

      The "who pays" answer itself is untouched, and still lands in all four places
      `AGENTS.md` requires: the hero chip, this answer, the pricing lead panel and the
      download band.
    */
    a: "No — never. Searching salons, booking a time and joining the walk-in queue are all free for customers on THO. There is no booking fee and nothing extra to pay at the salon. Salons are the ones who pay, from Nu 399 a month.",
  },
  {
    q: "What is THO?",
    a: "THO is a salon and barber booking service for Bhutan. You can find a salon near you, see its services and prices, book an appointment for a specific time, or join a salon’s walk-in queue from your phone and watch your place in line. THO is free for customers; salons pay a monthly subscription to be listed and to run their bookings.",
  },
  {
    q: "How do I book a salon appointment in Bhutan?",
    a: "Open THO at bhutansalons.com, search for a salon or barber near you, and open its page to see its services and prices. Choose the services you want, pick a stylist or leave it to the salon, then choose a date and time from what is actually free. The booking is confirmed straight away and you can reschedule or cancel it from your bookings.",
  },
  {
    q: "How do I find salons in Bhutan?",
    a: "Browse every salon and barber on THO at bhutansalons.com. You can search by name or area, filter by service, price, rating and distance, sort by nearest or best rated, or open the map to see which salons are close to you. Most listed salons are in Thimphu, with more in Paro and Phuentsholing.",
  },
  {
    q: "How can I join a salon queue without waiting?",
    a: "Scan the QR code at the salon’s door, or open the salon’s page on THO and join from there. THO puts you in the salon’s live walk-in line and shows your position and the rough wait, so you can go and do something else instead of sitting in the shop. The page updates itself as each chair frees up — there is nothing to refresh.",
  },
  {
    q: "Do I need the app to join a queue?",
    a: "No — scanning the salon’s QR code puts you in line straight away in your phone’s browser. Nothing needs to be installed to search salons, book an appointment or join a walk-in queue on THO.",
  },
  {
    q: "What if I miss my turn?",
    /*
      **Rewritten twice, and the second rewrite is a correction of the first.**

      The original answer promised a message two turns ahead and again when you are next.
      Nothing sent it, so it was replaced with a flat denial: *"THO does not send you a text
      or a push notification about your turn."* That was true when written and is **not true
      any more.**

      Push went live upstream. Measured on the live database on 2026-08-18: the
      `FCM_SERVICE_ACCOUNT` credential is set, `devices` holds **15** tokens (12 android, 3
      ios), and `notifications` has **6 rows `sent` over the `push` channel** — one of them a
      `queue_your_turn`. `20260730000005_queue_status.sql` enqueues that event when the salon
      calls the next customer, and the outbox now delivers it.

      So the answer has to separate the two clients, because they genuinely differ:

      - **The app** receives a push, if the person allowed notifications.
      - **A browser gets nothing pushed.** Web Push is deferred by decision here — the
        self-updating page is the channel — and `pushPlatformFor` returning `'web'` upstream
        does not change that, because no web token is ever registered.

      A flat "we notify you" would over-promise to the browser reader, who is most of this
      site's audience; a flat denial now under-states what the app does. Naming which is
      which is the only honest form, and it is the same discipline as the reminder hedge on
      `pricing.customer`.

      Deliberately *not* said: anything about the App Store. `brand.stores` is empty and the
      app is not published yet, so this describes what the app does without telling anybody
      to go and get it — `download.body` owns that.
    */
    a: "Keep the queue page open and it updates itself, so you can see when you are getting close and walk back. In the Tho mobile app, THO also sends a notification when it is your turn if you allow notifications; in a web browser there is no notification and the page itself is what tells you. If you are not there when your turn comes, the salon can hold your place or pass it to the next person, and you will see that on the page.",
  },
  {
    q: "Is there a salon booking app in Bhutan?",
    /*
      Answered for the launch state the user confirmed on 2026-08-16: the web product is
      live and complete, the store listings are not. `brand.stores` is still empty, so this
      must not tell anyone to look for Tho on either store — a promise neither store can
      currently keep, and the reason `download.body` is written the way it is.
    */
    a: "Yes. THO works in any web browser at bhutansalons.com — you can search salons, book an appointment and join a walk-in queue without installing anything. Mobile apps for iOS and Android are in development; join the waitlist and we will email you the day they land.",
  },
  {
    q: "Which salons in Thimphu can I book on THO?",
    a: "Most of the salons and barbers on THO are in Thimphu, on and around Norzin Lam, Chang Lam, Doebum Lam and the Clock Tower. Each has its own page with its services, prices, team, opening hours and reviews, and you can see them all together at bhutansalons.com/salons/thimphu.",
  },
  {
    q: "I run a salon. How do I get started?",
    /*
      Rewritten: sign-up is customer-only. `AGENTS.md` — "an owner is onboarded by an
      operator who creates the account *and* the salon together, and `businesses.status`
      defaults to `pending` review. A self-served owner would land on a console with no
      salon in it." The old answer sent owners to a form that cannot serve them.
    */
    a: "Get in touch and we will set your salon up with you — email thobhutansalons@gmail.com or message +975 17 71 65 23 on WhatsApp. We create your salon, then you add your services, prices and stylists and print the QR code for your door. Plans start at Nu 399 a month and most shops are taking bookings the same afternoon.",
  },
  {
    q: "How do salons manage their appointments and queues on THO?",
    a: "A salon on THO gets a console it opens on a laptop or a phone. It shows the day’s bookings hour by hour, the live walk-in line with a button to call the next customer, and the salon’s services, prices, stylists and working hours. Salons on Growth and Pro also get a client book, loyalty rewards, products to sell for pickup or delivery with their own discount codes, and reporting on bookings, takings, busy hours and what sells.",
  },
  {
    q: "What does THO cost for a salon?",
    /*
      Pro's clause gained prepaid packs, which shipped upstream on 2026-08-16 with its
      implementation. Growth's gained delivery and discount codes from the shop rework. Both
      are owner capabilities gated at the tier named, which is the only claim this answer
      makes about them — an engine quoting this sentence must not end up telling a customer
      that any particular salon delivers.
    */
    a: "Salon plans on THO are Nu 399, Nu 699 or Nu 1,499 a month, billed in Ngultrum. Basic gets you listed and takes online bookings with one stylist, and includes the walk-in queue with QR check-in. Growth adds unlimited stylists, automatic reminders, a client book, loyalty, products with pickup or delivery and discount codes, and reporting. Pro adds payroll, a Bhutan income-tax estimate, deposits recorded against a booking, and prepaid packs you sell up front — ten cuts paid at your counter. There is no free salon tier, and customers never pay anything.",
  },
] as const;

export const download = {
  title: "The chair is ready when you are",
  /**
   * Written for the pre-launch state. The app is not on either store yet, so
   * this may not tell anyone to "look for Tho on the App Store" — that is a
   * promise the stores cannot currently keep. When `brand.stores` is filled in,
   * revert this to the download wording and the badges become real links again
   * on their own (see `StoreBadges`).
   */
  body: "Tho is nearly here. Join the waitlist and we’ll email you the moment it’s on the App Store and Google Play — free to download, free to book.",
  image: "/photos/salon-interior.webp",
  alt: "An empty salon floor seen through its front glass",
} as const;

/**
 * The waitlist — what the download call to action does until the app ships.
 *
 * Every string a visitor can see while joining lives here, including the error
 * messages, because a form is mostly copy. The three outcomes are deliberately
 * distinct: **joined** is new, **already** is a repeat address, and an error is
 * neither. Collapsing "already" into "joined" would be a small lie told to
 * somebody who is trying to check whether their first attempt worked.
 */
export const waitlist = {
  /** The label every download CTA carries while the stores are empty. */
  cta: "Join the waitlist",
  eyebrow: "Coming soon",
  title: "Our mobile app is _coming soon_",
  body: "Enter your email address to join the waitlist. We’ll notify you as soon as the app is available on the App Store and Google Play.",
  emailLabel: "Email address",
  emailPlaceholder: "you@example.com",
  submit: "Join the waitlist",
  submitting: "Joining…",
  /** Nothing on this page asks for more than an address, and it should say so. */
  reassurance: "One email when we launch. Nothing else, and no charge — ever.",
  success: {
    joined: {
      title: "You’re on the list",
      body: "We’ll email you the moment Tho is on the App Store and Google Play.",
    },
    already: {
      title: "You’re already on the list",
      body: "That address is signed up. We’ll be in touch the day we launch.",
    },
  },
  errors: {
    empty: "Enter your email address.",
    invalid: "That does not look like an email address.",
    /** The catch-all. Says what to do, not what broke. */
    failed: "We couldn’t save that just now. Please try again in a moment.",
    offline: "You appear to be offline. Check your connection and try again.",
  },
  qr: {
    caption: "Scan to join",
    sub: "Point your camera here",
  },
  /** The standalone page a scanned QR lands on. */
  page: {
    title: "Join the waitlist",
    description:
      "Tho is nearly here. Leave your email and we’ll tell you the day it lands on the App Store and Google Play.",
    /** The one place the old name was hardcoded rather than read from `brand`. */
    back: "Back to THO",
  },
} as const;

export const footer = {
  /** Attribution for the photographs in `public/photos/`; CC BY files require it. */
  credits:
    "Stand-in photographs via Wikimedia Commons: Nenad Stojkovic (CC BY 2.0), Mostafameraji (CC0), Kwamitsey (CC BY 4.0), Tomwsulcer (CC0), Ka23 13 (CC BY-SA 4.0), Crisco 1492 (CC BY-SA 4.0), יודוקוליס (CC BY-SA 4.0), Evan-Amos (public domain).",

  /** The company blurb beside the mark. Says what the product does, for a reader
   *  who scrolled past everything above and is deciding whether to come back. */
  blurb:
    "Discover, book, and manage salon appointments with ease. Connecting customers with trusted beauty and wellness professionals across Bhutan.",

  /**
   * One list, not two. It used to be a Product column and a Salons column of three
   * links each; the footer now carries Contact, Follow us and the signup beside it,
   * and four columns of three read as a wall. Sign in and the console join the end
   * because that is what somebody scrolls to the bottom looking for.
   *
   * Root-relative for the same reason as `nav` — these render on every route.
   */
  quickLinks: {
    title: "Quick links",
    /*
      **Three of these are real pages now, and that is the point of the change.**

      Every link in this footer was an on-page hash — `/#how-it-works`, `/#queue`,
      `/#pricing` — so the footer of every marketing page linked only back to the page it
      was on. Combined with the salon cards linking to `#download`, the result was that
      **the homepage passed no authority to anything**, and `app/sitemap.ts` was the only
      route a crawler had into the product at all.

      `/salons`, `/salons/thimphu` and `/for-salons` are indexable pages that this site
      should link to from every one of its own pages: the country list, the page for the
      town where most of the inventory is, and the owner-side landing page that the
      `/#for-salons` anchor could never rank as.

      The anchors that remain are the ones with no page behind them, which is correct —
      "How it works" and "Live queue" are sections of the homepage and are not documents.
    */
    links: [
      { label: "Find a salon", href: "/salons" },
      { label: "Salons in Thimphu", href: "/salons/thimphu" },
      { label: "How it works", href: "/#how-it-works" },
      { label: "Live queue", href: "/#queue" },
      { label: "For salon owners", href: "/for-salons" },
      { label: "Pricing", href: "/#pricing" },
      { label: "Questions", href: "/#faq" },
    ],
  },

  contact: {
    title: "Contact",
    /** Labels, so a screen reader does not read two bare strings in a row. */
    emailLabel: "Email",
    phoneLabel: "Phone",
  },

  social: {
    title: "Follow us",
    /** `href` is resolved in the component: WhatsApp from `brand.whatsapp`, the
     *  rest from `brand.social`, falling back to "/" while they are unset. */
    networks: [
      { key: "whatsapp", label: "WhatsApp" },
      { key: "tiktok", label: "TikTok" },
      { key: "facebook", label: "Facebook" },
      { key: "instagram", label: "Instagram" },
    ],
  },

  /** The footer's own signup. Shorter than the modal's copy, because the reader
   *  is skimming a footer rather than having pressed a download button. */
  newsletter: {
    title: "Stay updated",
    body: "Be the first to know when our mobile app launches.",
  },

  /** Must match `brand.cities` — one coverage claim, stated the same way twice. */
  cities: ["Thimphu", "Paro", "Phuentsholing"],

  /**
   * The Legal section — a titled column in the footer's link grid, where it used to be
   * one row of the bottom bar.
   *
   * **It could only become a section because all four routes now exist and all four are
   * public.** Terms and Cookie sat here with empty hrefs when `/privacy` was the only one
   * built; `/help`, `/legal/terms` and `/legal/content-policy` have since shipped.
   *
   * **All four now live under `app/(marketing)/(documents)/` and render the public site's
   * own header and footer.** Three of them used to sit under `app/(customer)/`, so a link
   * in this footer handed a signed-out reader the *product's* nav — Bookings, Messages,
   * Saved — wrapped around a policy. They were only ever reachable because
   * `requireLiveAccount()` turns away a deleted or suspended account and nothing else; a
   * visitor with no session passed straight through, which made a real defect look like a
   * working link. The group calls no auth helper at all now, so nothing about a session can
   * put a wall in front of a policy — and a footer is exactly where somebody goes looking
   * for one.
   *
   * **A blank `href` is still dropped by the filter in `site-footer.tsx`.** That stays: it
   * is what makes adding a fifth policy a one-line paste. Cookie Policy is gone rather
   * than kept blank — there is no route for it, and an entry that renders nowhere is a
   * worse record of that than no entry.
   *
   * Help is not a legal document, and is grouped here on purpose: it is the other thing a
   * reader scrolls to the bottom for, and it is a page of links into the product rather
   * than a support address (see the note on `app/(marketing)/(documents)/help/page.tsx`).
   */
  legal: {
    title: "Legal",
    links: [
      { label: "Help", href: "/help" },
      { label: "Terms of Service", href: "/legal/terms" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Content policy", href: "/legal/content-policy" },
      // Fifth link, and the only one here that exists because a store *form* asks
      // for a URL rather than because a reader needs it: Google Play's data-deletion
      // field wants a page reachable WITHOUT the app, so an in-app path alone does
      // not satisfy it. Top-level like /privacy and /help, not nested under /legal/,
      // because it is a URL we file with Play and then should not move.
      { label: "Delete your account", href: "/delete-account" },
    ],
  },
  rights: "All rights reserved.",
} as const;

/**
 * Who operates the service, for the privacy policy's benefit.
 *
 * Both app stores read `/privacy`, and every value here is a commitment made to
 * a regulator and to users — not marketing copy. Change them only deliberately.
 *
 * `contactEmail` is deliberately different from `brand.supportEmail`, because
 * account-deletion requests legally land here and so this has to be a mailbox somebody
 * actually reads. The two briefly agreed, while `brand.supportEmail` was this same
 * address; the support inbox has since moved to `thobhutansalons@gmail.com` and **this
 * has not followed**, which is the case the two constants exist for. Moving it is a
 * decision about a published commitment — `/privacy` names it twice and promises a reply
 * within `deletionDays` — so make it deliberately, not because the footer changed.
 */
export const legal = {
  operator: "Chojay Wangchuk",
  jurisdiction: "Bhutan",
  contactEmail: "chemsbhai@gmail.com",
  /**
   * Update whenever the policy text below changes materially.
   *
   * Moved to 18 August 2026 for the sync against the app's 2026-08-12→16 batch: Firebase
   * named as a processor, crash diagnostics disclosed, the owner-location carve-out, delivery
   * details, prepaid packs, and self-service deletion named rather than only a mailbox. Six
   * material changes, so the date moves — a policy whose text changes while its date does not
   * is the one thing a reader cannot check.
   *
   * Moved to 5 September 2026 for Google Analytics: a new collected category on the website,
   * the first cookie disclosure this policy has carried, and a third named processor. One
   * change, but a material one — it is a new recipient of visitor data, which is exactly the
   * kind of thing the store forms ask about and this page answers.
   */
  lastUpdated: "5 September 2026",
  /** Days to honour a deletion request. A promise — keep it achievable. */
  deletionDays: 30,
} as const;

/**
 * The privacy policy, as data.
 *
 * Prose lives here rather than in the page component for the same reason the
 * rest of the copy does: one place to edit. Each list item is split into a
 * bolded `lead` and its `body` so the page needs no markdown renderer.
 *
 * Every claim here must stay true of the shipped app. The specifics — a *customer's*
 * location never leaving the device, QR frames never being uploaded, instruction photos
 * behind signed links — are real properties of the build, and a policy that overstates them
 * is worse than one that says less.
 *
 * **Check it against `../tho/docs/deployment/DATA_DISCLOSURE.md`, not against itself.** That
 * file is the store forms' source, verified row by row against the code, and it is where the
 * 2026-08-18 sync came from: this policy had gone three collected categories out of date
 * (crash diagnostics, the owner's stored precise location, delivery details) and named one
 * processor where the forms declare two. The forms are binding declarations that link *here*,
 * so a gap between the two documents is not a documentation problem — it is a contradiction
 * of something already filed with Apple and Google.
 */
export const privacy = {
  title: "Privacy Policy",
  description: `How ${brand.appName} collects, uses and stores your information.`,
  sections: [
    {
      title: "Overview",
      body: `${brand.appName} ("the app") helps customers discover and book salons and barbers, and helps salon owners manage bookings, staff and services. This policy explains what we collect, why, and the choices you have.`,
    },
    {
      title: "Information we collect",
      items: [
        {
          lead: "Account information",
          body: "your email address, name and, optionally, a phone number you give at sign-up or add to your profile.",
        },
        {
          lead: "Content you create",
          body: "bookings, reviews, messages to salons, and photos you upload (profile picture, salon gallery, service images, review photos, and instruction photos attached to a booking).",
        },
        {
          lead: "Approximate location, as a customer",
          body: "with your permission, your device’s location is used on your device to show salons near you and sort them by distance. As a customer, your location is never sent to us and never stored.",
        },
        {
          /*
            **The owner carve-out, added 2026-08-18.** The single "we do not store your
            location" sentence above was true of a customer and false of an owner, which is
            the worst shape for a policy claim: correct for most readers and wrong for the
            one whose data actually leaves the device.

            `DATA_DISCLOSURE.md` (verified against the code on 2026-08-14) is explicit —
            `business_settings_tab.dart:161` captures at `LocationAccuracy.high` and `:221`
            sends it, stored as `businesses.lat/lng`, and both stores are told this is
            **precise** location, collected and linked. It is also *published*: those
            coordinates are the pin on the public map. A salon's address being public is
            the point of the product, but a policy has to say that it is.
          */
          lead: "Your salon’s location, if you run one",
          body: "when a salon owner pins their shop on the map, the precise coordinates are stored with the salon and shown publicly, alongside the address, so customers can find it. This applies to the salon’s own location only.",
        },
        {
          lead: "Camera",
          body: "used only to scan a salon’s walk-in-queue QR code. The image is decoded on your device and is never uploaded or stored.",
        },
        {
          /*
            Firebase is named because it is a processor, and a processor a reader cannot
            name is one they cannot reason about. Push genuinely delivers now (measured
            2026-08-18: 15 registered devices, messages sent over the `push` channel), so
            this item stopped describing a token that was only ever stored and started
            describing one that is used.
          */
          lead: "Notification token",
          body: "if you allow notifications in the mobile app, your device’s push token is stored so we can send booking reminders and queue updates through Google Firebase Cloud Messaging. It is tied to your account and removed when another account signs in on that device. The website does not send push notifications.",
        },
        {
          /*
            Delivery capture is new upstream (shop slice 3, `20260814000003`): an order
            placed for delivery writes `orders.delivery_address`, `delivery_phone` and
            `delivery_note`. It is a home address handed to a business — the most sensitive
            field the shop added — and it was not disclosed anywhere.
          */
          lead: "Delivery details",
          body: "if you order a product for delivery, the address, phone number and any note you enter are stored with that order and shared with the salon delivering it. Choosing collection in the shop stores none of it.",
        },
        {
          lead: "Service activity",
          body: "the bookings, orders, queue entries, prepaid packs and loyalty points needed to operate the service.",
        },
        {
          /*
            **Crashlytics, added 2026-08-18 and previously undisclosed.** `firebase_crashlytics`
            is wired at `main.dart:76` upstream, which makes crash and performance diagnostics
            a collected category on both stores' forms — and this page is the policy those
            forms link to, so an undisclosed SDK here is a contradiction of a binding
            declaration.

            "Not linked to your account" is the precise claim and it is worth stating: the app
            never calls `setUserIdentifier`, so we attach no account identity to a crash.
            Firebase still generates its own installation id, which is why the sentence says
            what *we* do rather than promising anonymity outright.
          */
          lead: "Crash and diagnostic reports",
          body: "when the mobile app crashes or misbehaves, a report is sent to Google Firebase Crashlytics so we can fix it. We do not attach your name, email or account to those reports.",
        },
        {
          /*
            **Google Analytics, added 2026-09-05 with the tag itself.** `app/layout.tsx`
            renders `<GoogleAnalytics>` whenever `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set, and
            it is now set in production — so this became a collected category the moment that
            variable was filled in, not the moment anyone wrote it down. Measured, not
            assumed: a browser loading `https://bhutansalons.com/` sends a
            `google-analytics.com/g/collect` hit.

            **"The website only" is the load-bearing half of this item.** This policy covers
            the app and the site together, and the Flutter app has no analytics SDK at all —
            the same shape as the notification-token item above, which has to say the website
            does *not* send push. A reader cannot tell which surface a claim applies to unless
            it says so.

            Cookies are named because GA4 sets `_ga` and `_ga_<id>` in the browser, and this
            policy had no cookie disclosure of any kind — the Cookie Policy was removed rather
            than written.

            **The footnote below depends on a setting in the GA4 property, not on this code.**
            "No third-party advertising SDKs… no cross-app tracking" stays true only while
            Google Signals and ads personalisation are OFF. Turning either on makes GA4 an
            advertising integration and makes that sentence false. If they are ever enabled,
            this item and that footnote both have to change.
          */
          lead: "Website analytics",
          body: "when you browse the website, Google Analytics records which pages you visit, where you arrived from, an approximate location worked out from your IP address, and the kind of device and browser you use, so we can see which parts of the site people actually use. It sets cookies in your browser to recognise a returning visit. We do not use it for advertising, and the mobile app sends no analytics at all.",
        },
      ],
      footnote:
        "We do not knowingly collect data from children, sell your data, or use third-party advertising SDKs. There is no advertising identifier and no cross-app tracking.",
    },
    {
      title: "How we use it",
      items: [
        { body: "To create and secure your account and sign you in." },
        {
          body: "To provide the service: discovery, booking, rescheduling and cancellation, walk-in queues, messaging, reviews, loyalty, prepaid packs, product orders and their delivery, and — for salon staff — calendar, client and business management.",
        },
        {
          body: "To show salons near you (your location stays on your device).",
        },
        {
          body: "To notify you about your bookings, your place in a queue, your orders, and rewards.",
        },
        {
          body: "To find and fix crashes, so the app keeps working.",
        },
        {
          body: "To understand how the website is used — which pages people visit and where they arrive from — so we can improve it.",
        },
      ],
    },
    {
      title: "How it is stored and shared",
      items: [
        {
          body: "Data is stored with our backend provider, Supabase, and transmitted over encrypted connections (HTTPS).",
        },
        {
          /*
            Both stores ask which third parties receive data, and both were being told
            "Supabase and Google Firebase" while this page named only the first. Naming them
            as service providers is also the declaration `DATA_DISCLOSURE.md` requires:
            "Declare both as service providers, not as data sales."
          */
          body: "Three service providers process data on our behalf and for no purpose of their own: Supabase (the database, sign-in and file storage), Google Firebase (delivering notifications, and crash reporting), and Google Analytics (measuring how the website is used).",
        },
        {
          body: "Access is enforced by row-level security in the database: you see your own data; a salon’s owner and staff see the data for that salon’s bookings, orders and queue.",
        },
        {
          body: "Salon and stylist gallery photos are public — they are marketing material shown to anyone browsing the app.",
        },
        {
          body: "Instruction photos you attach to a booking are held in a private store and are readable only through short-lived signed links, by you and the salon you booked.",
        },
        {
          body: "A salon you book with, join the queue at, buy a pack from, or order from can see your name, profile photo and contact details, and the history of your visits with that salon. If you order for delivery, that salon also sees the delivery address and phone number you gave.",
        },
        {
          body: "We share data only as needed to operate the service or where the law requires it. We do not sell personal data.",
        },
      ],
    },
    {
      title: "Your rights and choices",
      items: [
        { lead: "Access and update", body: "edit your profile in the app." },
        {
          lead: "Location",
          body: "deny or withdraw the permission in your device settings at any time; the map falls back to a default city view.",
        },
        {
          /*
            **Corrected 2026-08-18: the app has no notification switch.** This said "turn
            them off in the app's Settings", and the app's own Settings screen documents
            deleting exactly that control (audit A4-07) because the two switches it had wrote
            to `SharedPreferences` and nothing read them — "a customer could switch reminders
            off here and still be reminded by every booking they had".

            What is real is the per-booking "Remind me" switch (`bookings.reminders_muted`,
            honoured by the enqueue trigger) and the operating system's own permission. So the
            policy points at the two controls that work rather than at one that was removed
            for not working.
          */
          lead: "Notifications",
          body: "turn them off for the whole app in your device settings. Each booking also has its own “Remind me” switch, which only appears at salons that send reminders.",
        },
        {
          /*
            **Self-service deletion is named first, because it exists and is what both stores
            require.** `delete_account` removes the `auth.users` row — Google Play is explicit
            that freezing an account is not deletion — and it is reachable in the app at
            Settings → Delete account and on this site from your profile. Naming only a
            mailbox understated what the product does and read as a manual, discretionary
            process.

            The retained-records sentence stays, and is load-bearing rather than decorative:
            `20260806000003_delete_account.sql` keeps a PII-free tombstone so a salon's
            bookings and reviews still resolve, and records in its own comment that Play
            permits that retention **only where the privacy policy discloses it** — this
            sentence is that disclosure. Do not trim it.
          */
          lead: "Account and data deletion",
          // Points at /delete-account for the detail rather than restating all of it: two
          // copies of a deletion commitment is two things to keep true of the shipped RPC.
          // Both self-service routes are named because both exist — `/profile` and the
          // owner settings hub each render `DeleteAccountCard` — so saying only "in the app"
          // would understate what this site itself offers.
          body: `delete your account yourself — in the app under Settings, or on this site from your profile — or email ${legal.contactEmail} if you can no longer sign in, and we will do it within ${legal.deletionDays} days. See /delete-account for exactly what is removed and what a salon keeps without your name on it.`,
        },
      ],
    },
    {
      title: "Data retention",
      body: "We keep your data while your account is active and for as long as needed to provide the service or meet a legal obligation, then delete or anonymise it.",
    },
    {
      title: "Changes",
      body: 'We may update this policy. Material changes will be posted here with a new "Last updated" date.',
    },
  ],
} as const;

/**
 * `/delete-account` — the deletion URL Google Play's Data safety form asks for.
 *
 * Play wants a page a user can reach **without the app installed**, which is why an
 * in-app path alone does not satisfy it, and wants that page to say what is removed
 * and what is retained. Apple's requirement is the in-app path (guideline 5.1.1(v)),
 * which the app has. This is the web half, and the one a reviewer clicks.
 *
 * ## Every claim here is read off the shipped function, not written from intent
 *
 * `public.delete_account()` in the tho repo
 * (`supabase/migrations/20260806000003_delete_account.sql`) is the source of truth,
 * and the split below mirrors its two halves exactly: a `delete` list of rows that
 * are destroyed, and an `update` list of rows that survive with their PII nulled.
 *
 * **The distinction is load-bearing, not pedantry.** Play states that "temporary
 * account deactivation, disabling, or 'freezing' the app account does not qualify as
 * account deletion" — so the page has to be able to say the account is genuinely
 * gone. It is: the `auth.users` row is deleted, sessions and identities cascade with
 * it, and the email is freed for reuse. What remains is a PII-free tombstone in
 * `profiles` that a salon's bookings and reviews still resolve through, which is what
 * makes them read as "Deleted user" instead of breaking.
 *
 * Do not soften either list. Understating what is kept misleads the user; overstating
 * it misleads the reviewer.
 */
export const deletion = {
  title: "Delete your account",
  description:
    "How to delete your Tho account and personal data — in the app, or by email if you cannot sign in.",
  lead: "You can delete your Tho account yourself, from inside the app. If you can no longer sign in, email us and we will do it for you.",

  inApp: {
    title: "In the app",
    steps: [
      "Open Tho and sign in.",
      "Open the menu, then Settings.",
      "Tap Delete account, and confirm.",
    ],
    // Both facts are behaviours of delete_account(), not reassurances: the auth row
    // goes immediately, and the function refuses outright for an owner with a live
    // salon rather than orphaning that salon's staff and bookings.
    footnote:
      "Your sign-in is removed straight away and the email address becomes free to use again. If you run a salon on Tho, close or transfer it first — the app will stop you, because deleting an owner would leave their staff and bookings with nobody attached.",
  },

  byEmail: {
    title: "By email, if you cannot sign in",
    body: `Email ${legal.contactEmail} from the address on the account, with "Delete my account" as the subject. We will delete it within ${legal.deletionDays} days and reply to confirm.`,
  },

  removed: {
    title: "What is deleted",
    items: [
      {
        lead: "Your sign-in",
        body: "email, password and every active session. The email address is freed for reuse.",
      },
      {
        lead: "Your name, phone number and photo",
        body: "removed from your profile.",
      },
      { lead: "Saved salons, and the stylists you follow", body: "deleted." },
      {
        lead: "Your messages to salons",
        body: "deleted, and the salon’s chat list stops showing your name.",
      },
      {
        lead: "Notifications and reminders",
        body: "deleted, along with the record of the device they were sent to.",
      },
    ],
  },

  kept: {
    title: "What a salon keeps, without your name on it",
    body: "A salon has to account for its own trading — what work it did, when, and what it charged. Those records stay, with everything that identifies you taken off them, so they read as “Deleted user”:",
    items: [
      {
        lead: "Appointments that took place",
        body: "the service, the time and the price, which a salon needs for its takings, its staff pay and its tax figures.",
      },
      {
        lead: "Reviews you left",
        body: "these form part of a salon’s public rating.",
      },
      {
        lead: "Loyalty points a salon issued you",
        body: "their own record of what they had promised.",
      },
    ],
    footnote:
      "None of these carry your name, phone number, email address or photo once your account is deleted, and none of them can be traced back to you through Tho.",
  },
} as const;

/**
 * Where a walk-in-queue QR code lands for someone who does not have the app.
 *
 * Anyone who does have it never sees this page: once the two files in
 * `public/.well-known/` are live and verified, the OS hands
 * `https://<domain>/q/<id>` straight to the app. So this leads with "get the
 * app" and keeps "open in Tho" as the fallback for before verification has
 * propagated.
 *
 * Deliberately no automatic redirect to the custom scheme — on a phone without
 * the app that raises a browser error dialog, which is a worse first impression
 * than a page that explains itself.
 */
export const queueLanding = {
  title: "Join the walk-in queue",
  /** Used when the salon is known; `{salon}` is replaced with its name. */
  titleWithSalon: "Join the queue at {salon}",
  lede: `Open this shop’s line in the ${brand.appName} app.`,
  reassurance: `In the app you’ll see the shop’s live wait and your projected place in line — "You’d be #3 · ~35 min" — before you commit to joining.`,
  getApp: `Get ${brand.appName}`,
  openApp: `Open in ${brand.appName}`,
  /**
   * Shown when the path segment is not a well-formed shop code — a truncated or
   * mistyped link. (It can never be *absent*: `/q` without a code is a 404.)
   */
  badId: `That link doesn’t carry a valid shop code. Scan the shop’s QR again, or open ${brand.appName} and scan from inside the app.`,
} as const;
