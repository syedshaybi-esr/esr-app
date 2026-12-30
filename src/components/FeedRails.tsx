"use client";

import { Photo } from "@/components/Photo";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Offer, Restaurant } from "@/lib/types";
import { readVisits } from "./RecentVisits";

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

function useVisits() {
  const [visits, setVisits] = useState<string[]>([]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setVisits(readVisits()), []);
  return visits;
}

export function ActivityRail({ restaurants }: { restaurants: Restaurant[] }) {
  const visits = useVisits();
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

export function DiscoveryRail({ restaurants, offers, savedIds }: { restaurants: Restaurant[]; offers: Offer[]; savedIds: string[] }) {
  const visits = useVisits();
  const byId = (id: string) => restaurants.find((r) => r.id === id);
  const interests = [...new Set([...visits, ...savedIds])].map(byId).filter(Boolean) as Restaurant[];
  const sortedOffers = [...offers].sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at));

  const scored = restaurants
    .map((place) => {
      const related = interests.find(
        (i) => i.id !== place.id && (i.city === place.city || i.categories.some((c) => place.categories.includes(c))),
      );
      const score =
        (related ? 4 : 0) + (offers.some((o) => o.restaurant_id === place.id) ? 1 : 0) - (visits.includes(place.id) || savedIds.includes(place.id) ? 2 : 0);
      return { place, related, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const deals = [...new Set(sortedOffers.map((o) => o.restaurant_id))]
    .map((id) => ({ place: byId(id), offer: sortedOffers.find((o) => o.restaurant_id === id)! }))
    .filter((d) => d.place)
    .slice(0, 3);

  return (
    <aside className="feed-rail feed-discovery-rail" aria-label="Restaurant recommendations">
      <div className="feed-rail-card">
        <h2>{interests.length ? "For you" : "Worth exploring"}</h2>
        {scored.length ? (
          scored.map(({ place, related }) => <RailPlace key={place.id} place={place} detail={related ? `Similar to ${related.name}` : ""} />)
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
