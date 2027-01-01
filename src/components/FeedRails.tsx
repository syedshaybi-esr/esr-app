"use client";

import { Photo } from "@/components/Photo";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Offer, Rating, Restaurant, View } from "@/lib/types";
import { mergeVisits, readVisits } from "./RecentVisits";

function RailPlace({ place, detail }: { place: Restaurant; detail?: string }) {
  return (
    <Link className="feed-rail-place" href={`/restaurants/${place.id}`}>
      {place.images[0] ? <Photo src={place.images[0]} alt="" width={78} height={78} quality={70} /> : <span className="feed-rail-placeholder" />}
      <span>
        <strong>{place.name}</strong>
        <small>{detail || [place.area, place.city].filter(Boolean).join(", ")}</small>
      </span>
    </Link>
  );
}

/** Recently opened restaurants: this browser merged with the signed-in diner's account history. */
function useVisits(accountViews: View[]) {
  const [local, setLocal] = useState<View[]>([]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setLocal(readVisits()), []);
  return mergeVisits(accountViews, local);
}

export function ActivityRail({ restaurants, views }: { restaurants: Restaurant[]; views: View[] }) {
  const visits = useVisits(views);
  const recent = visits.map((id) => restaurants.find((r) => r.id === id)).filter(Boolean).slice(0, 3) as Restaurant[];
  return (
    <aside className="feed-rail" aria-label="Your dining activity">
      <div className="feed-rail-card">
        <h2>Recently viewed</h2>
        {recent.length ? (
          recent.map((p) => <RailPlace key={p.id} place={p} />)
        ) : (
          <>
            <p>Restaurants you open will appear here.</p>
            <Link className="feed-rail-link" href="/">
              Explore restaurants →
            </Link>
          </>
        )}
      </div>
    </aside>
  );
}

const stars = (r: Rating) => `★ ${r.avg.toFixed(1)} · ${r.count} review${r.count === 1 ? "" : "s"}`;

export function DiscoveryRail({
  restaurants,
  offers,
  savedIds,
  views,
  ratings,
}: {
  restaurants: Restaurant[];
  offers: Offer[];
  savedIds: string[];
  views: View[];
  ratings: Record<string, Rating>;
}) {
  const visits = useVisits(views);
  const byId = (id: string) => restaurants.find((r) => r.id === id);
  const bestOffer = (id: string) => Math.max(0, ...offers.filter((o) => o.restaurant_id === id).map((o) => o.discount_percent));
  // Most recent interests first, so "Similar to" names the place the diner looked at last.
  const interests = [...new Set([...visits, ...savedIds])].map(byId).filter(Boolean) as Restaurant[];
  const seen = new Set(interests.map((r) => r.id));

  // 1. For you: restaurants sharing a cuisine with ones the diner viewed or saved.
  const similar = restaurants
    .filter((place) => !seen.has(place.id))
    .map((place) => {
      const related = interests.find((i) => i.categories.some((c) => place.categories.includes(c)));
      const shared = interests.reduce((n, i) => n + i.categories.filter((c) => place.categories.includes(c)).length, 0);
      const rating = ratings[place.id];
      return { place, related, score: shared * 2 + (rating ? rating.avg / 5 : 0) + (bestOffer(place.id) ? 0.5 : 0) };
    })
    .filter((x) => x.related)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ place, related }) => ({ place, detail: `Similar to ${related!.name}` }));

  // 2. Top rated by diners, then the biggest discounts, to fill any remaining slots.
  const taken = new Set(similar.map((x) => x.place.id));
  const fill = restaurants
    .filter((place) => !seen.has(place.id) && !taken.has(place.id))
    .map((place) => {
      const rating = ratings[place.id];
      return { place, rating, score: rating ? rating.avg * Math.log2(rating.count + 1) : 0, offer: bestOffer(place.id) };
    })
    .sort((a, b) => b.score - a.score || b.offer - a.offer)
    .slice(0, 3 - similar.length)
    .map(({ place, rating, offer }) => ({ place, detail: rating ? stars(rating) : offer ? `${offer}% off with ESR` : "" }));

  const picks = [...similar, ...fill];
  const sortedOffers = [...offers].sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at));
  const deals = [...new Set(sortedOffers.map((o) => o.restaurant_id))]
    .map((id) => ({ place: byId(id), offer: sortedOffers.find((o) => o.restaurant_id === id)! }))
    .filter((d) => d.place)
    .slice(0, 3);

  return (
    <aside className="feed-rail feed-discovery-rail" aria-label="Restaurant recommendations">
      <div className="feed-rail-card">
        <h2>{similar.length ? "For you" : "Top rated"}</h2>
        {picks.length ? (
          picks.map(({ place, detail }) => <RailPlace key={place.id} place={place} detail={detail} />)
        ) : (
          <p>Explore restaurants to start discovering new places.</p>
        )}
        <Link className="feed-rail-link" href="/">
          Explore all restaurants →
        </Link>
      </div>
      <div className="feed-rail-card">
        <h2>Latest discounts</h2>
        {deals.length ? (
          deals.map(({ place, offer }) => <RailPlace key={place!.id} place={place!} detail={`${offer.discount_percent}% off`} />)
        ) : (
          <p>New offers will appear here.</p>
        )}
        <Link className="feed-rail-link" href="/" onClick={() => localStorage.setItem("esr-discovery-mode", "latest")}>
          Browse discounts →
        </Link>
      </div>
    </aside>
  );
}
