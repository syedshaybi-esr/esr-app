import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { Profile, Restaurant, StaffMembership } from "./types";

export type SessionUser = { id: string; email?: string };

export const getSession = cache(async () => {
  const supabase = await createClient();
  // getClaims verifies the session token locally against the project's signing key (ES256), so pages don't wait on a
  // round trip to Supabase Auth. The proxy has already refreshed the session cookie.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const user: SessionUser | null = claims?.sub ? { id: claims.sub, email: typeof claims.email === "string" ? claims.email : undefined } : null;
  if (!user) return { supabase, user: null, profile: null };
  const { data: profile } = await supabase
    .from("profiles")
    .select("id,email,full_name,phone,role,status")
    .eq("id", user.id)
    .maybeSingle<Profile>();
  return { supabase, user, profile };
});

export async function requireDiner(next = "/") {
  const session = await getSession();
  if (!session.user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return session as typeof session & { user: NonNullable<typeof session.user> };
}

export const getStaff = cache(async () => {
  const { supabase, user } = await getSession();
  if (!user?.email) return null;
  const { data } = await supabase
    .from("restaurant_staff")
    .select("id,restaurant_id,email,full_name,status")
    .eq("email", user.email.toLowerCase())
    .maybeSingle<StaffMembership>();
  return data;
});

/** For restaurant portal pages: the signed-in staff member and their restaurant. */
export async function requireStaff() {
  const session = await getSession();
  if (!session.user) redirect("/business");
  const staff = await getStaff();
  if (!staff || staff.status !== "active") redirect("/business?error=no-access");
  const { data: restaurant } = await session.supabase
    .from("restaurants")
    .select("*")
    .eq("id", staff.restaurant_id)
    .maybeSingle<Restaurant>();
  if (!restaurant) redirect("/business?error=no-access");
  return { ...session, user: session.user!, staff, restaurant };
}
