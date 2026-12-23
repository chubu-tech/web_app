import { Check } from "lucide-react";
import { pricing } from "@/lib/marketing/content";
import { cn } from "@/lib/marketing/utils";
import { Button } from "./ui/button";
import { Container, Section } from "./ui/section";

/**
 * Who pays what. The customer panel comes first and is visually separate from the
 * salon plans, because the single most likely misreading of this page is "do I have
 * to pay to book?".
 *
 * The recommended plan is marked by a 2px accent edge, a small badge and the one filled
 * button among the three. A card has an edge and no shadow.
 *
 * The prices themselves are mirrored from `plans_config.dart` upstream and are not
 * set here. See the long note on `pricing` in `lib/marketing/content.ts` before
 * changing a figure.
 */
export function Pricing() {
  return (
    <Section id="pricing" aria-labelledby="pricing-title">
      <Container>
        <div className="max-w-[44rem]">
          <h2
            id="pricing-title"
            className="text-editorial-lg font-display text-ink font-semibold text-balance"
          >
            {pricing.title}
          </h2>
          <p className="text-body text-body-lg mt-4 max-w-[38rem]">
            {pricing.body}
          </p>
        </div>

        {/* ── 1. Customers — free ─────────────────────────────────────── */}
        <div className="bg-surface-soft ring-hairline mt-10 rounded-md p-6 ring-1 ring-inset sm:mt-12 sm:p-8">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
            <div className="max-w-[36rem]">
              <p className="text-muted text-caption font-medium">
                {pricing.customer.label}
              </p>

              <p className="mt-3 flex items-baseline gap-2">
                <span className="text-ink text-editorial-lg font-display font-semibold">
                  {pricing.customer.price}
                </span>
                <span className="text-muted text-body-md">
                  {pricing.customer.period}
                </span>
              </p>

              <p className="text-body text-body-lg mt-3">
                {pricing.customer.body}
              </p>

              <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
                {pricing.customer.points.map((point) => (
                  <li
                    key={point}
                    className="text-body text-body-sm flex items-center gap-2"
                  >
                    <Check
                      className="text-ink size-4 shrink-0"
                      strokeWidth={2.4}
                      aria-hidden
                    />
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <Button
              href={pricing.customer.cta.href}
              size="lg"
              className="shrink-0"
            >
              {pricing.customer.cta.label}
            </Button>
          </div>
        </div>

        {/* ── 2. Salons — the three plans ─────────────────────────────────
            `#salon-plans` is reached from the JSON-LD in `app/(marketing)/page.tsx`.
            The anchor sits on the heading, not the section, so the scroll margin
            lands the heading clear of the fixed header. */}
        <div
          className="scroll-mt-[calc(var(--site-header-height)+2rem)]"
          id="salon-plans"
        >
          <div className="mt-14 flex items-center gap-4 sm:mt-16">
            <h3 className="text-ink text-heading shrink-0 font-semibold">
              {pricing.salonHeading}
            </h3>
            <span className="bg-hairline-soft h-px flex-1" aria-hidden />
          </div>
        </div>

        <div className="mt-8 grid items-stretch gap-5 lg:grid-cols-3">
          {pricing.tiers.map((tier) => (
            <div
              key={tier.name}
              className={cn(
                "bg-canvas relative flex h-full flex-col rounded-md p-6 ring-inset",
                tier.featured ? "ring-rausch ring-2" : "ring-hairline ring-1",
              )}
            >
              {tier.featured && (
                <span className="bg-rausch-cta text-badge absolute -top-3 left-6 rounded-full px-3 py-1.5 font-semibold text-white">
                  Most salons pick this
                </span>
              )}

              <h4 className="text-ink text-heading font-semibold">
                {tier.name}
              </h4>
              <p className="text-muted text-title mt-1">{tier.tagline}</p>

              <p className="mt-6 flex items-baseline gap-1">
                <span className="text-ink text-editorial-md font-display font-semibold">
                  {tier.price}
                </span>
                <span className="text-muted text-title">{tier.period}</span>
              </p>

              <ul className="border-hairline-soft mt-6 flex flex-1 flex-col gap-3 border-t pt-6">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3">
                    <Check
                      className="text-ink mt-0.5 size-4 shrink-0"
                      strokeWidth={2.4}
                      aria-hidden
                    />
                    <span className="text-body text-body-sm">{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                href={pricing.planHref}
                variant={tier.featured ? "primary" : "ghost"}
                className="mt-7 w-full"
              >
                {tier.cta}
              </Button>
            </div>
          ))}
        </div>

        <p className="text-muted text-body-sm mt-8 max-w-[44rem]">
          {pricing.note}
        </p>
      </Container>
    </Section>
  );
}
