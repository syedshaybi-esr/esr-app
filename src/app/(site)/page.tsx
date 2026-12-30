import { Photo } from "@/components/Photo";
import Link from "next/link";
import { Discover } from "@/components/Discover";
import { getSession } from "@/lib/auth";
import { getDiscoverData, getSavedIds } from "@/lib/data";
import { FALLBACK_IMAGES } from "@/lib/format";

export default async function DiscoverPage() {
  const { supabase, user } = await getSession();
  const [{ restaurants, offers }, savedIds] = await Promise.all([getDiscoverData(supabase), getSavedIds(supabase, user?.id)]);

  return (
    <>
      {!user && (
        <div className="band">
          <div>
            <h3>At the restaurant? Your discount is waiting.</h3>
            <p>Review your meal and get your code. Staff verify it before applying your saving.</p>
          </div>
          <Link className="outline" href="/login">
            Get started →
          </Link>
        </div>
      )}
      <section className="hero">
        <div>
          <span className="label">PAKISTAN, LET’S EAT WELL</span>
          <h1>
            Your city.
            <br />
            Your favourites.
            <br />
            <em>More to savour.</em>
          </h1>
          <p>
            From Karachi’s best karahi to Lahore’s favourite tables — discover local restaurants, share an honest review and enjoy a discount on your
            next meal.
          </p>
        </div>
        <div className="heroimage">
          <Photo src={FALLBACK_IMAGES[0]} alt="Freshly grilled food" width={1200} height={760} sizes="(max-width: 750px) 92vw, 600px" quality={70} preload fetchPriority="high" />
          <div className="photo-tag">
            <span className="label">GOOD FOOD. GREAT COMPANY.</span>
            <strong>More flavour. More value.</strong>
          </div>
        </div>
      </section>
      <Discover restaurants={restaurants} offers={offers} savedIds={savedIds} />
    </>
  );
}
