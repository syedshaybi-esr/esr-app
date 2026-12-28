"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { googleSignInEnabled } from "@/lib/providers";
import { createAdminClient } from "@/lib/supabase/admin";
import { safeNext, siteUrl } from "@/lib/format";
import type { ActionResult } from "@/lib/types";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function callback(next: string) {
  return `${siteUrl()}/auth/callback?next=${encodeURIComponent(next)}`;
}

/** Diner sign-in / sign-up by email magic link. */
export async function sendDinerMagicLink(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const email = String(form.get("email") || "").trim().toLowerCase();
  if (!EMAIL.test(email)) return { ok: false, error: "Enter a valid email address." };
  const next = safeNext(String(form.get("next") || ""), "/");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, emailRedirectTo: callback(next) },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, message: email };
}

/** Diner sign-in with Google. */
export async function signInWithGoogle(form: FormData) {
  const next = safeNext(String(form.get("next") || ""), "/");
  if (!(await googleSignInEnabled())) {
    redirect(`/login?error=${encodeURIComponent("Google sign-in isn’t available yet. Use an email link instead.")}`);
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callback(next) },
  });
  if (error || !data.url) redirect(`/login?error=${encodeURIComponent(error?.message || "Google sign-in failed.")}`);
  redirect(data.url);
}

/** Restaurant team sign-in: only emails registered by an ESR admin receive a link. */
export async function sendBusinessMagicLink(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const email = String(form.get("email") || "").trim().toLowerCase();
  if (!EMAIL.test(email)) return { ok: false, error: "Enter a valid email address." };

  const admin = createAdminClient();
  const { data: allowed, error: lookupError } = await admin.rpc("is_active_staff_email", { p_email: email });
  if (lookupError) return { ok: false, error: "We couldn’t check this email right now. Please try again." };
  if (!allowed) return { ok: false, error: "Use an active registered business account. Contact ESR for access." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, emailRedirectTo: callback("/business/overview") },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true, message: email };
}
