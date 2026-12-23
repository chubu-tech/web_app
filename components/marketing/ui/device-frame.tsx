import Image from "next/image";
import { cn } from "@/lib/marketing/utils";

/** The sizes the screenshots in `public/marketing/` were captured at. */
const SCREENS = {
  phone: { width: 780, height: 1688, sizes: "18rem" },
  laptop: {
    width: 1440,
    height: 900,
    sizes: "(min-width: 1024px) 56rem, 100vw",
  },
} as const;

/**
 * A drawn phone or laptop around a screenshot of the real product.
 *
 * It is an object, not a card: an ink bezel and at most the one card shadow. The frame
 * takes its width from `className`; the screen keeps its own ratio.
 */
export function DeviceFrame({
  variant,
  src,
  alt,
  priority = false,
  className,
}: {
  variant: keyof typeof SCREENS;
  src: string;
  alt: string;
  priority?: boolean;
  className?: string;
}) {
  const screen = SCREENS[variant];
  const phone = variant === "phone";

  return (
    <div className={cn("w-full", className)}>
      <div
        className={cn(
          "bg-ink shadow-card",
          phone ? "rounded-[2.25rem] p-2" : "rounded-t-2xl p-2.5",
        )}
      >
        <Image
          src={src}
          alt={alt}
          width={screen.width}
          height={screen.height}
          sizes={screen.sizes}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          className={cn(
            "bg-canvas block h-auto w-full",
            phone ? "rounded-[1.75rem]" : "rounded-md",
          )}
        />
      </div>
      {/* The laptop's base, a shade wider than its lid. */}
      {!phone && <div className="bg-ink -mx-[3%] h-3 rounded-b-xl" aria-hidden />}
    </div>
  );
}
