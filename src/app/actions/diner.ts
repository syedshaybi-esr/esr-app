"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import type { ActionResult } from "@/lib/types";

export async function toggleSaved(restaurantId: string): Promise<ActionResult & { saved?: boolean }> {
  const { supabase, user } = await getSession();
  if (!user) return { ok: false, error: "login" };

  const { data: existing } = await supabase
    .from("saved_restaurants")
    .select("restaurant_id")
    .eq("user_id", user.id)
    .eq("restaurant_id", restaurantId)
    .maybeSingle();

  const { error } = existing
    ? await supabase.from("saved_restaurants").delete().eq("user_id", user.id).eq("restaurant_id", restaurantId)
    : await supabase.from("saved_restaurants").insert({ user_id: user.id, restaurant_id: restaurantId });
  if (error) return { ok: false, error: error.message };

  revalidatePath("/saved");
  return { ok: true, saved: !existing };
}

export type ClaimResult = { ok: true; code: string; message?: string } | { ok: false; error: string };

export async function claimOffer(_: ClaimResult | null, form: FormData): Promise<ClaimResult> {
  const { supabase, user } = await getSession();
  if (!user) return { ok: false, error: "Sign in as a diner to avail a discount." };

  const rating = Number(form.get("rating"));
  const body = String(form.get("body") || "").trim();
  if (![1, 2, 3, 4, 5].includes(rating)) return { ok: false, error: "Choose an overall rating." };
  if (body.length < 10) return { ok: false, error: "Tell other diners a little more (at least 10 characters)." };

  const { data, error } = await supabase.rpc("claim_offer", {
    p_offer_id: String(form.get("offerId")),
    p_rating: rating,
    p_body: body,
  });
  if (error) return { ok: false, error: error.message };

  revalidatePath("/vouchers");
  revalidatePath("/feed");
  const voucher = (Array.isArray(data) ? data[0] : data) as { code?: string } | null;
  return { ok: true, code: voucher?.code ?? "" };
}

export async function updateProfile(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const { supabase, user } = await getSession();
  if (!user) return { ok: false, error: "Please sign in again." };

  const fullName = String(form.get("full_name") || "").trim();
  if (!fullName) return { ok: false, error: "Enter your name." };
  const phone = String(form.get("phone") || "").trim();

  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, phone: phone || null })
    .eq("id", user.id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true, message: "Profile saved" };
}

/** Remembers that a signed-in diner opened a restaurant (feeds "Recently viewed" on every device). */
export async function recordView(restaurantId: string): Promise<void> {
  if (!/^[0-9a-f-]{36}$/i.test(restaurantId)) return;
  const { supabase, user } = await getSession();
  if (!user) return;
  await supabase
    .from("restaurant_views")
    .upsert({ user_id: user.id, restaurant_id: restaurantId, viewed_at: new Date().toISOString() }, { onConflict: "user_id,restaurant_id" });
}
