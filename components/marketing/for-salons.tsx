import { forSalons } from "@/lib/marketing/content";
import { Button } from "./ui/button";
import { DeviceFrame } from "./ui/device-frame";
import { Container, Section } from "./ui/section";

/**
 * The owner side of the homepage, in one screen: the real calendar, four plain points
 * and the way to the owner page, where the detail and the sign-up live.
 */
export function ForSalons() {
  return (
    <Section id="for-salons" aria-labelledby="for-salons-title">
      <Container>
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <h2
              id="for-salons-title"
              className="text-editorial-lg font-display text-ink font-semibold text-balance"
            >
              {forSalons.title}
            </h2>
            <p className="text-body text-body-lg mt-4 max-w-[34rem]">
              {forSalons.body}
            </p>

            <ul className="border-hairline-soft mt-8 border-t">
              {forSalons.features.map((feature) => (
                <li
                  key={feature.title}
                  className="border-hairline-soft border-b py-4"
                >
                  <h3 className="text-ink text-subheading font-semibold">
                    {feature.title}
                  </h3>
                  <p className="text-body text-body-md mt-1">{feature.body}</p>
                </li>
              ))}
            </ul>

            <Button
              href={forSalons.cta.href}
              size="lg"
              variant="ghost"
              className="mt-8"
            >
              {forSalons.cta.label}
            </Button>
          </div>

          {/* The side padding is the room the laptop's wider base takes. */}
          <div className="px-[3%] lg:col-span-7">
            <DeviceFrame
              variant="laptop"
              src={forSalons.screen}
              alt={forSalons.screenAlt}
            />
          </div>
        </div>
      </Container>
    </Section>
  );
}
