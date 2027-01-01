import { FoodieFeed } from "@/components/FoodieFeed";
import { getSession } from "@/lib/auth";
import { getDiscoverData, getRatings, getRecentViews, getSavedIds } from "@/lib/data";
import type { Review } from "@/lib/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function FeedPostPage({ params }: PageProps<"/feed/[id]">) {
  const { id } = await params;
  const { supabase, user } = await getSession();
  const [{ restaurants, offers }, savedIds, views, ratings, { data }] = await Promise.all([
    getDiscoverData(supabase),
    getSavedIds(supabase, user?.id),
    getRecentViews(supabase, user?.id),
    getRatings(supabase),
    UUID.test(id)
      ? supabase.from("reviews").select("id,restaurant_id,user_id,author_name,rating,body,reply,created_at").eq("id", id).eq("status", "published").maybeSingle<Review>()
      : Promise.resolve({ data: null }),
  ]);
  return <FoodieFeed single reviews={data ? [data] : []} restaurants={restaurants} offers={offers} savedIds={savedIds} views={views} ratings={ratings} />;
}
