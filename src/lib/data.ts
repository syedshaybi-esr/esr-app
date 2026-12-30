import "server-only";
import { createClient } from "./supabase/server";
import { isOfferLive } from "./format";
import type { Offer, Restaurant, Review } from "./types";

type Client = Awaited<ReturnType<typeof createClient>>;

/** Active restaurants with their live offers (RLS hides inactive restaurants from the public). */
export async function getDiscoverData(supabase: Client) {
  const [{ data: restaurants }, { data: offers }] = await Promise.all([
    supabase
      .from("restaurants")
      // Only what the cards, search and map need: keeps the home page payload small.
      .select("id,name,city,area,address,lat,lng,categories,images,price_per_person,status")
      .eq("status", "active")
      .order("name"),
    supabase.from("offers").select("*").eq("status", "active"),
  ]);
  return {
    restaurants: (restaurants ?? []) as Restaurant[],
    offers: ((offers ?? []) as Offer[]).filter((o) => isOfferLive(o)),
  };
}

export async function getSavedIds(supabase: Client, userId: string | undefined) {
  if (!userId) return [];
  const { data } = await supabase.from("saved_restaurants").select("restaurant_id").eq("user_id", userId);
  return (data ?? []).map((r) => r.restaurant_id as string);
}

export async function getPublishedReviews(supabase: Client, restaurantId?: string, limit = 60) {
  let query = supabase
    .from("reviews")
    .select("id,restaurant_id,user_id,author_name,rating,body,reply,created_at")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (restaurantId) query = query.eq("restaurant_id", restaurantId);
  const { data } = await query;
  return ((data ?? []) as Review[]).map((r) => ({ ...r, rating: Number(r.rating) }));
}
