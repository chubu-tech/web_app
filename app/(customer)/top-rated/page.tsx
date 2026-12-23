import type { Metadata } from "next";
import Link from "next/link";
import { SalonGrid } from "@/components/customer/salon-grid";
import { EmptyState } from "@/components/ui/empty-state";
import { Icons, IconSize } from "@/components/ui/icons";
import { presenceByBusiness } from "@/lib/available-today";
import { fetchBusinesses, fetchSalonsAvailableToday } from "@/lib/api/discovery";
import { fetchMyFavouriteIds } from "@/lib/api/favourites";
import { createClient } from "@/lib/supabase/server";
import { topRated } from "@/lib/recommendations";
import { shareCard } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Best-Rated Salons in Bhutan",
  description:
    "The highest-rated salons and barbershops in Bhutan on THO, ordered by customer rating. Every rating comes from a customer who booked through THO. Book online or join a walk-in queue.",
  keywords: [
    "best-rated salons in Bhutan",
    "top rated barbershop Bhutan",
    "salon reviews Bhutan",
    "salon ratings Bhutan",
  ],
  alternates: { canonical: "/top-rated" },
  ...shareCard({
    url: "/top-rated",
    title: "Best-Rated Salons in Bhutan",
    description:
      "The highest-rated salons and barbershops in Bhutan, ordered by customer rating.",
  }),
};

/**
 * Top rated, in full — the "View all" behind Discover's row, and a port of
 * `top_rated_screen.dart`.
 *
 * **Server-rendered, where `/recommended` cannot be.** `topRated` is a pure sort on a column the
 * query already returns, so there is nothing here that needs a browser: no GPS, no favourites
 * arithmetic, no clock. That makes this page indexable and complete in its first paint, which
 * matters — "best salons in Thimphu" is a query a marketplace should own.
 *
 * ## The same sort as the row, unbounded
 *
 * `topRated(businesses)` with no limit rather than a *different* rule. Discover's row calls the
 * same function with the default 5, so this really is more of those salons in that order — which
 * is what `discover-rows.tsx` said no link could honestly promise while this route did not exist.
 * Its comment is now updated rather than merely outvoted.
 *
 * **There is no rating floor**, deliberately, because the function has none: it filters to
 * `avgRating != null` and sorts. A "top rated" page that quietly dropped everything under 4★
 * would be a different list under the same heading, and with 9 of 17 salons rated at all it would
 * be a very short one.
 */
export default async function TopRatedPage() {
  const supabase = await createClient();

  const [businesses, favouriteIds, availability] = await Promise.all([
    // `sort: "rating"` so the server does the ordering it is already indexed for; `topRated`
    // then filters the unrated out and breaks ties on name, which is what makes the order
    // deterministic rather than merely descending.
    fetchBusinesses(supabase, { sort: "rating" }),
    fetchMyFavouriteIds(supabase).catch(() => new Set<string>()),
    /*
      One more read, and it is the heaviest on Discover — accepted here because this page is
      a ranked list somebody is choosing from, and "Fully booked today" is the fact that
      decides whether they open a card. A failure costs the badge, not the page.
    */
    fetchSalonsAvailableToday(supabase).catch(() => []),
  ]);

  const rated = topRated(businesses, businesses.length);

  /*
    **No cover chip here any more.** It carried the salon's rating, and `BusinessCard` prints
    the rating beside the name on every card — so this page showed it twice, and the second
    copy was holding the one slot on the cover. The availability badge takes it instead, which
    is also how the app arranges the two: rating beside the name, presence over the photo.
  */
  const presence = presenceByBusiness(availability);

  return (
    <div className="px-base py-lg tablet:px-lg w-full">
      <Header
        title="Best-rated salons in Bhutan"
        blurb={
          rated.length > 0
            ? `The ${rated.length} salons and barbershops on THO that customers have reviewed, highest rated first. Every rating comes from a customer who booked through THO.`
            : "Salons are listed here once customers have reviewed them."
        }
      />

      {rated.length === 0 ? (
        <EmptyState
          icon={Icons.star}
          title="No ratings yet"
          message="As customers leave reviews, the best-rated salons will appear here."
          action={
            <Link
              href="/discover"
              className="border-hairline text-title text-ink hover:bg-surface-soft px-lg inline-flex min-h-12 items-center rounded-control border font-medium"
            >
              Browse all salons
            </Link>
          }
        />
      ) : (
        <>
          {/* `h2` between the `h1` and the cards' `h3`s — see the note on `/salons`. */}
          <h2 className="text-display-md text-ink mb-md font-semibold">
            {rated.length === 1 ? "1 rated salon" : `${rated.length} rated salons`}
          </h2>
          <SalonGrid businesses={rated} favouriteIds={[...favouriteIds]} presence={presence} />
        </>
      )}
    </div>
  );
}

/** Shared with `/recommended`, kept local to each page — two lines is not a component. */
function Header({ title, blurb }: { title: string; blurb: string }) {
  return (
    <div className="mb-lg">
      <Link
        href="/discover"
        className="text-caption text-muted hover:text-ink gap-xs mb-sm inline-flex items-center font-medium"
      >
        <Icons.back style={{ width: IconSize.xxs, height: IconSize.xxs }} aria-hidden />
        Discover
      </Link>
      <h1 className="text-display-xl text-ink font-semibold">{title}</h1>
      <p className="text-body-md text-body mt-xs">{blurb}</p>
    </div>
  );
}
