import type { useRouter } from "next/navigation";
import { homeForRole, type Role } from "@/lib/auth";
import { saveContactPhone } from "@/lib/contact-phone";
import { DEFAULT_NEXT } from "@/lib/next-path";
import { createClient } from "@/lib/supabase/client";

/**
 * Where a freshly signed-in user belongs.
 *
 * **An explicit `?next=` wins; the role decides the default.** Someone who signed in
 * halfway through a booking gets their booking back, whatever their role — that is the
 * whole reason `next` exists, and an owner who followed a link to a salon page meant to
 * go there. Only when `next` is the bare default does the role choose, which is what
 * makes a plain sign-in land an owner on `/business` instead of Discover.
 *
 * `router.refresh()` is required either way: role resolution happens in a server
 * component (`lib/session.ts`), so the shell has to re-render against the new cookie
 * before the navigation, or the owner nav renders for the previous session.
 */
export async function landAfterAuth(
  router: ReturnType<typeof useRouter>,
  target: string,
  /** The mobile this page's form holds, if it is a sign-up. */
  typedPhone?: string,
) {
  const supabase = createClient();
  await saveContactPhone(supabase, typedPhone);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let destination = target;
  if (user && target === DEFAULT_NEXT) {
    const { data } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    destination = homeForRole((data?.role as Role | undefined) ?? "customer");
  }

  router.refresh();
  router.replace(destination);
}
