import { proof } from "@/lib/marketing/content";
import type { SalonIndex } from "@/lib/marketing/salons";

/**
 * What is live on Tho today, as one line: salons, treatments, stylists and towns.
 *
 * All four are counted from the same prerendered index the finder searches, so they
 * cannot disagree with the salons under them. There are no testimonials here and there
 * deliberately are none; see `proof` in `lib/marketing/content.ts`.
 *
 * A count of zero is left out, so a platform with no towns recorded never prints "0".
 */
export function proofLine(index: SalonIndex): string {
  const treatments = new Set(
    index.groups.flatMap((group) => group.treatments.map((t) => t.name)),
  ).size;

  return (
    [
      [index.salons.length, proof.stats.salons],
      [treatments, proof.stats.treatments],
      [index.professionals, proof.stats.professionals],
      [index.cities.length, proof.stats.towns],
    ] as const
  )
    .filter(([value]) => value > 0)
    .map(([value, [one, many]]) => `${value} ${value === 1 ? one : many}`)
    .join(" · ");
}
