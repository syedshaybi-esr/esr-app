import { FoodieFeed } from "@/components/FoodieFeed";
import { getSession } from "@/lib/auth";
import { getDiscoverData, getPublishedReviews, getRatings, getRecentViews, getSavedIds } from "@/lib/data";

export default async function FeedPage() {
  const { supabase, user } = await getSession();
  const [{ restaurants, offers }, reviews, savedIds, views, ratings] = await Promise.all([
    getDiscoverData(supabase),
    getPublishedReviews(supabase),
    getSavedIds(supabase, user?.id),
    getRecentViews(supabase, user?.id),
    getRatings(supabase),
  ]);
  return <FoodieFeed reviews={reviews} restaurants={restaurants} offers={offers} savedIds={savedIds} views={views} ratings={ratings} />;
}
