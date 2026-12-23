import Image from "next/image";
import { brand, download, findSalon, waitlist } from "@/lib/marketing/content";
import { Button } from "./ui/button";
import { QrCode } from "./ui/qr-code";
import { Container } from "./ui/section";
import { StoreBadges } from "./ui/store-badges";

/**
 * Where the QR points. An absolute URL because the whole point is that it is read by
 * a camera on a different device, which has no origin to resolve against — and
 * `?src=qr` is what makes a scan distinguishable from a click in
 * `app_waitlist.source`.
 */
const QR_TARGET = `https://${brand.domain}/waitlist?src=qr`;

/**
 * The close: the same one action as the first screen, then the app.
 *
 * The scannable QR sits here rather than in the hero because somebody at the bottom
 * of the page has read the argument, and they are the ones who will pick up a phone.
 * It resolves to `/waitlist`, a real route, because a camera cannot open a modal.
 */
export function DownloadBand() {
  return (
    <section
      id="download"
      aria-labelledby="download-title"
      className="scroll-mt-[calc(var(--site-header-height)+1.5rem)] py-14 sm:py-16 lg:py-20"
    >
      <Container>
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h2
              id="download-title"
              className="text-editorial-lg font-display text-ink font-semibold text-balance"
            >
              {download.title}
            </h2>
            {/* 32rem written out, not `max-w-lg` — that resolves to
                `--spacing-lg`, 24px. See `components/ui/sheet.tsx`. */}
            <p className="text-body text-body-lg mt-4 max-w-[32rem]">
              {download.body}
            </p>

            <div className="mt-8">
              <Button href={findSalon.href} size="lg">
                {findSalon.label}
              </Button>
            </div>
            <StoreBadges className="mt-4" />

            {/* The scan route, offered beside the tap route rather than instead of
                it: a laptop reader scans with the phone in their other hand. */}
            <div className="mt-8 flex items-center gap-4">
              {/* The white square is the quiet zone (`qr-code.tsx` bakes `margin: 0`
                  into the SVG), and a camera needs its corners square. */}
              <div className="rounded-none bg-white">
                <QrCode
                  value={QR_TARGET}
                  label={`QR code — scan to ${waitlist.cta.toLowerCase()} for ${brand.appName}`}
                  className="size-20"
                />
              </div>
              <span>
                <span className="text-ink text-title block font-semibold">
                  {waitlist.qr.caption}
                </span>
                <span className="text-muted text-caption block">
                  {waitlist.qr.sub}
                </span>
              </span>
            </div>
          </div>

          <Image
            src={download.image}
            alt={download.alt}
            width={1280}
            height={717}
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="aspect-[4/3] w-full rounded-lg object-cover"
          />
        </div>
      </Container>
    </section>
  );
}
