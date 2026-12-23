"use client";

import { useEffect } from "react";
import Image from "next/image";
import { twoWays } from "@/lib/marketing/content";
import { DeviceFrame } from "./ui/device-frame";
import { Container } from "./ui/section";

/** The vendored kit, served as it is from `public/`. */
const LOADER = "/assets/moments/moments.js";

type Moments = {
  mountAll: (root: Document) => Promise<unknown>;
  unmountAll: (root: Document) => void;
};

/**
 * Loads the two dealt moments once React has hydrated.
 *
 * A module script element in the markup would do it sooner, but the kit moves
 * elements and wraps text: run before hydration that is a mismatch, and a script
 * element never runs a second time when somebody navigates back to the page.
 */
function useMoments() {
  useEffect(() => {
    let kit: Moments | undefined;
    let gone = false;
    (window as { __momentsManual?: boolean }).__momentsManual = true;
    import(/* webpackIgnore: true */ /* turbopackIgnore: true */ LOADER)
      .then((loaded: Moments) => {
        if (gone) return;
        kit = loaded;
        return kit.mountAll(document);
      })
      // Without the kit every section already shows its finished state.
      .catch(() => {});
    return () => {
      gone = true;
      kit?.unmountAll(document);
    };
  }, []);
}

/**
 * Book ahead or walk in: the whole product, one step each beside the real screen.
 *
 * The first section is the `pinned-chapters` moment and must stay a direct child of
 * `main` with these class names; the photograph below it is `picture-develops`. Both
 * are styled by the kit's own CSS, with its tokens mapped in
 * `app/marketing-tokens.css`. Without script, on a phone or under reduced motion
 * the steps are plain stacked rows.
 */
export function TwoWays() {
  useMoments();

  return (
    <>
      <section
        id="how-it-works"
        aria-labelledby="how-it-works-title"
        data-moment="pinned-chapters"
        className="relative scroll-mt-[var(--site-header-height)] py-14 sm:py-16 lg:py-20"
      >
        {/* Where "Live queue" in the nav and footer lands: far enough down that the
            pinned section has opened its second step. */}
        <span id="queue" className="absolute top-1/2" aria-hidden />
        <Container className="mo-pc__grid">
          <div className="mo-pc__text grid gap-10">
            <div>
              <h2
                id="how-it-works-title"
                className="text-editorial-lg font-display text-ink font-semibold"
              >
                {twoWays.title}
              </h2>
              <p className="text-body text-body-lg mt-4 max-w-[34rem]">
                {twoWays.body}
              </p>
            </div>
            <ol className="mo-pc__steps grid gap-10">
              {twoWays.options.map((option) => (
                <li key={option.title} className="mo-pc__step">
                  <h3 className="text-ink text-heading font-semibold">
                    {option.title}
                  </h3>
                  <p className="text-body text-body-md">
                    {option.body}
                    {option.points.map((point) => (
                      <span
                        key={point}
                        className="text-ink mt-2 block font-medium"
                      >
                        {point}
                      </span>
                    ))}
                  </p>
                  <figure className="mo-pc__visual">
                    <DeviceFrame
                      variant="phone"
                      src={option.screen}
                      alt={option.screenAlt}
                      className="mo-phone"
                    />
                  </figure>
                </li>
              ))}
            </ol>
          </div>
          <div className="mo-pc__visuals" />
        </Container>
      </section>

      <div className="pb-14 sm:pb-16 lg:pb-20">
        <Container className="grid gap-6 md:grid-cols-2">
          {twoWays.options.map((option, i) => (
            <figure
              key={option.image}
              // "film": the page is marked as software, where the kit would pick its
              // halftone print instead.
              {...(i === 0 && {
                "data-moment": "picture-develops",
                "data-moment-opts": '{"look":"film"}',
              })}
              className="relative aspect-[4/3] overflow-hidden rounded-lg"
            >
              <Image
                src={option.image}
                alt={option.alt}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            </figure>
          ))}
        </Container>
      </div>
    </>
  );
}
