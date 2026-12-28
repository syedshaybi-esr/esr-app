import { Discover } from "@/components/Discover";
import { requireDiner } from "@/lib/auth";
import { getDiscoverData, getSavedIds } from "@/lib/data";

export default async function SavedPage() {
  const { supabase, user } = await requireDiner("/saved");
  const [{ restaurants, offers }, savedIds] = await Promise.all([getDiscoverData(supabase), getSavedIds(supabase, user.id)]);
  return (
    <>
      <div className="sectionhead">
        <div>
          <span className="label">YOUR PERSONAL SHORTLIST</span>
          <h2>Your next favourite table.</h2>
        </div>
      </div>
      <Discover restaurants={restaurants} offers={offers} savedIds={savedIds} onlySaved />
    </>
  );
}
