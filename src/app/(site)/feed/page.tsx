import { FoodieFeed } from "@/components/FoodieFeed";
import { getSession } from "@/lib/auth";
import { getDiscoverData, getPublishedReviews, getSavedIds } from "@/lib/data";

export default async function FeedPage() {
  const { supabase, user } = await getSession();
  const [{ restaurants, offers }, reviews, savedIds] = await Promise.all([
    getDiscoverData(supabase),
    getPublishedReviews(supabase),
    getSavedIds(supabase, user?.id),
  ]);
  return <FoodieFeed reviews={reviews} restaurants={restaurants} offers={offers} savedIds={savedIds} />;
}
