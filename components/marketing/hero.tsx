import Image from "next/image";
import { brand, findSalon, hero } from "@/lib/marketing/content";
import { Button } from "./ui/button";
import { DeviceFrame } from "./ui/device-frame";
import { Container } from "./ui/section";
import { StoreBadges } from "./ui/store-badges";
import { SupporterCredit } from "./ui/supporter-credit";

/**
 * The first screen: what this is, one action, and the real app beside a photograph.
 *
 * `data-enter` is the page's one entrance (`html.m-enter` in
 * `app/marketing-tokens.css`). Nothing else here moves, and nothing is hidden
 * without script.
 */
export function Hero({ salonCount }: { salonCount: number }) {
  const facts = [
    // No count rather than "0 salons" when the list could not be read at build.
    salonCount > 0 &&
      `${salonCount} ${salonCount === 1 ? "salon" : "salons"} listed`,
    hero.freeLine,
  ].filter(Boolean);

  return (
    <section
      id="top"
      data-enter
      aria-labelledby="hero-title"
      className="flex items-center pt-[calc(var(--site-header-height)+2rem)] pb-14 lg:min-h-svh lg:pb-16"
    >
      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <h1
              id="hero-title"
              className="text-display-2xl font-display text-ink font-semibold text-balance"
            >
              {hero.title}
            </h1>
            <p className="text-body text-body-lg mt-5">{brand.tagline}</p>
            <p className="text-muted text-body-md mt-2">{facts.join(" · ")}</p>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Button href={findSalon.href} size="lg">
                {findSalon.label}
              </Button>
              <a
                href={hero.ownerCta.href}
                className="text-ink text-title decoration-hairline hover:decoration-ink inline-flex min-h-12 items-center font-medium underline decoration-2 underline-offset-4"
              >
                {hero.ownerCta.label}
              </a>
            </div>

            {/* Smaller than the action above them: the site itself takes bookings. */}
            <StoreBadges className="mt-6 origin-left scale-90" />

            <SupporterCredit className="mt-7" />
          </div>

          {/* Photograph then phone when stacked; side by side from `sm`. */}
          <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,15rem)]">
            <Image
              src={hero.image}
              alt={hero.imageAlt}
              width={960}
              height={1439}
              sizes="(min-width: 1024px) 20rem, 100vw"
              loading="eager"
              quality={68}
              className="aspect-[4/5] w-full rounded-lg object-cover sm:aspect-[2/3]"
            />
            <DeviceFrame
              variant="phone"
              src={hero.screen}
              alt={hero.screenAlt}
              priority
              className="mx-auto max-w-[15rem]"
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
