"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { brand, nav } from "@/lib/marketing/content";
import { cn } from "@/lib/marketing/utils";
import { Button } from "./ui/button";

/**
 * The public top bar: a solid canvas bar with a bottom hairline, the same at every
 * scroll position. No pill morph, no blur, no magnetic button, no progress line.
 *
 * The one action is **Find a salon**, a plain link to the product's discover page
 * (`brand.appPaths.discover`). The waitlist now opens from the store badges and
 * `/waitlist`, not from here.
 *
 * The mobile menu is a real dialog: full screen, Escape closes it, focus moves to the
 * close button on open and returns to the hamburger on close.
 *
 * `--site-header-height` still reserves the page's top gutter (hero, `/privacy`, every
 * scroll margin); the bar is fixed over it.
 */
const FIND_SALON = "Find a salon";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const hamburger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  // Lock the page, take focus in, and hand it back on the way out.
  useEffect(() => {
    if (!open) return;

    const opener = hamburger.current;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [open]);

  return (
    <>
      <header className="bg-canvas border-hairline fixed inset-x-0 top-0 z-50 border-b">
        <div className="mx-auto flex h-[var(--site-header-height)] max-w-[82rem] items-center justify-between gap-3 px-5 sm:px-8 lg:px-10">
          <Link
            href="/#top"
            className="flex shrink-0 items-center gap-2.5"
            aria-label={`${brand.name} home`}
          >
            <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full">
              <Image
                src="/tho-logo.webp"
                alt=""
                width={36}
                height={36}
                priority
                className="size-full object-cover"
              />
            </span>
            <span className="text-ink text-body-lg font-semibold tracking-tight">
              {brand.name}
            </span>
          </Link>

          <nav
            aria-label="Sections"
            className="hidden items-center gap-1 lg:flex"
          >
            {nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-title text-body hover:text-ink hover:bg-surface-soft rounded-control px-3.5 py-2 font-medium transition-colors duration-200"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Button
              href={brand.appPaths.discover}
              className="hidden sm:inline-flex"
            >
              {FIND_SALON}
            </Button>

            <button
              ref={hamburger}
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              aria-expanded={open}
              className="text-ink ring-control hover:bg-surface-soft rounded-control grid size-10 shrink-0 place-items-center ring-1 ring-inset transition-colors lg:hidden"
            >
              <Menu className="size-5" strokeWidth={2} />
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="bg-canvas fixed inset-0 z-70 lg:hidden"
        >
          <div className="flex h-full flex-col overflow-y-auto px-6 py-6">
            <div className="flex shrink-0 items-center justify-between">
              <span className="flex items-center gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full">
                  <Image
                    src="/tho-logo.webp"
                    alt=""
                    width={36}
                    height={36}
                    className="size-full object-cover"
                  />
                </span>
                <span className="text-body-lg font-semibold tracking-tight">
                  {brand.name}
                </span>
              </span>
              <button
                ref={closeButton}
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="text-ink ring-control rounded-control grid size-10 shrink-0 place-items-center ring-1 ring-inset"
              >
                <X className="size-5" strokeWidth={2} />
              </button>
            </div>

            <nav aria-label="Sections" className="mt-10 flex flex-col">
              {nav.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "border-hairline-soft text-editorial-md border-b py-5",
                    "font-sans font-semibold",
                  )}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="mt-auto flex flex-col gap-3 pt-8">
              <Button
                href={brand.appPaths.discover}
                size="lg"
                className="w-full"
              >
                {FIND_SALON}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
