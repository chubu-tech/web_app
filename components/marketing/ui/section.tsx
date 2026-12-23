import { Fragment } from "react";
import { parseHeading } from "@/lib/marketing/heading";
import { cn } from "@/lib/marketing/utils";

/**
 * Page gutter + max width. Every band shares it so edges line up.
 *
 * **1280px, down from 1312px** — the reference caps editorial content at ~1280 and
 * lets the gutters absorb the rest above that. The number is written out rather
 * than given a `max-w-*` name on purpose: this repo declares `--spacing-lg`,
 * `--spacing-xl` and friends, and a named width resolves against the spacing
 * namespace *before* `--container-*`, so `max-w-xl` compiles to `max-width: 32px`.
 * See the note in `app/globals.css`.
 */
export function Container({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[80rem] px-5 sm:px-8 lg:px-10",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * Display heading + optional lede. Heading accepts the `_accent_` / `|` syntax from
 * `parseHeading`.
 *
 * **No label above the heading** (DESIGN.md: no eyebrows). Where a band has a fact the
 * heading lacks, the heading or the lede says it.
 *
 * **Left-aligned by default**, so the page has one consistent left edge to read down.
 * `align="center"` is for a band that genuinely wants it.
 *
 * The heading is 600, not 700: display weights stay modest because the layout leans on
 * photography and whitespace for hierarchy.
 */
export function SectionHeading({
  title,
  body,
  tone = "ink",
  align = "left",
  className,
  titleClassName,
  titleId,
  children,
}: {
  title: string;
  body?: string;
  tone?: "ink" | "light";
  align?: "left" | "center";
  className?: string;
  titleClassName?: string;
  /** Wire this to the section's `aria-labelledby`. */
  titleId?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "max-w-[44rem]",
        align === "center" && "mx-auto text-center",
        className,
      )}
    >
      {/* At rest: the page's motion is the hero's entrance and one dealt moment. */}
      <h2
        id={titleId}
        className={cn(
          // Bricolage, as on the hero's h1 — every display heading on the public site
          // speaks in one voice, and this component is where all but one of them are.
          "text-editorial-lg font-display mt-4 font-semibold",
          tone === "light" ? "text-white" : "text-ink",
          titleClassName,
        )}
      >
        {parseHeading(title).map((line, i) => (
          <span key={i} className="block">
            {line.map((word, j) => (
              <Fragment key={j}>
                {typeof word === "string" ? (
                  word
                ) : (
                  <span className={cn(word.accent && "font-normal")}>
                    {word.text}
                  </span>
                )}{" "}
              </Fragment>
            ))}
          </span>
        ))}
      </h2>
      {body && (
        <p
          className={cn(
            "text-body-lg mt-4 max-w-[38rem]",
            align === "center" && "mx-auto",
            tone === "light" ? "text-white/75" : "text-body",
          )}
        >
          {body}
        </p>
      )}
      {children}
    </div>
  );
}

/**
 * Vertical rhythm for a page band: 56 / 64 / 80px.
 *
 * Down from 96 / 112 / 128. The reference puts major bands at `{spacing.section}`
 * — 64px — and says why: tighter than typical SaaS marketing, "because marketplace
 * pages need higher card density per scroll". This page has a salon grid, a plan
 * grid and a feature list on it, so the same reasoning applies.
 *
 * Read these doubled, because that is how they arrive: two adjacent bands put their
 * padding back to back, so the old numbers meant **192px of empty canvas** between
 * the end of one section and the start of the next at desktop — more than a phone
 * screen. It showed worst under "Near you", which ends in a button and renders no
 * grid until somebody shares a location. 160px is still generous and no longer
 * reads as a gap.
 *
 * `scroll-margin-top` is the header's own token plus a gap, so an anchored heading
 * cannot land underneath the bar. It used to be a hardcoded `6rem` here and `7rem`
 * on one heading in `pricing.tsx`, against a header that is 4.5–5rem.
 */
export function Section({
  id,
  children,
  className,
  "aria-labelledby": ariaLabelledBy,
}: {
  id?: string;
  children: React.ReactNode;
  className?: string;
  "aria-labelledby"?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={ariaLabelledBy}
      className={cn(
        "scroll-mt-[calc(var(--site-header-height)+1.5rem)] py-14 sm:py-16 lg:py-20",
        className,
      )}
    >
      {children}
    </section>
  );
}

/** A full-width hairline between two bands on the same surface. */
export function BandRule({ className }: { className?: string }) {
  return (
    <div
      className={cn("border-hairline-soft border-t", className)}
      aria-hidden
    />
  );
}
