"use client";

import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, CITIES } from "@/lib/format";
import type { Offer, Restaurant } from "@/lib/types";
import { RestaurantCard } from "./RestaurantCard";
import { useToast } from "./Toast";

type Mode = "all" | "nearby" | "latest";
const MODE_KEY = "esr-discovery-mode";
const PAGE = 12;

function hasCoordinates(r: Restaurant) {
  return Number.isFinite(r.lat) && Number.isFinite(r.lng) && (r.lat !== 0 || r.lng !== 0);
}

function distanceKm(r: Restaurant, pos: GeolocationCoordinates) {
  const rad = Math.PI / 180;
  const dLat = (r.lat! - pos.latitude) * rad;
  const dLng = (r.lng! - pos.longitude) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(r.lat! * rad) * Math.cos(pos.latitude * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, a)));
}

export function Discover({
  restaurants,
  offers,
  savedIds,
  onlySaved = false,
}: {
  restaurants: Restaurant[];
  offers: Offer[];
  savedIds: string[];
  onlySaved?: boolean;
}) {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [city, setCity] = useState("All cities");
  const [category, setCategory] = useState("All");
  const [mode, setMode] = useState<Mode>("all");
  const [position, setPosition] = useState<GeolocationCoordinates | null>(null);
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    // Restore the last discovery sort (client-only preference).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (localStorage.getItem(MODE_KEY) === "latest") setMode("latest");
  }, []);

  const latestFor = useMemo(() => {
    const map = new Map<string, number>();
    offers.forEach((o) => map.set(o.restaurant_id, Math.max(map.get(o.restaurant_id) ?? 0, Date.parse(o.published_at) || 1)));
    return map;
  }, [offers]);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let list = restaurants.filter(
      (r) =>
        (!onlySaved || savedIds.includes(r.id)) &&
        (city === "All cities" || r.city === city) &&
        (category === "All" || r.categories.includes(category)) &&
        [r.name, r.city, r.area, r.address, r.categories.join(" ")].join(" ").toLowerCase().includes(needle),
    );
    // Featured: restaurants with an ESR discount come first (stable sort keeps alphabetical order otherwise)
    if (mode === "all") list = [...list].sort((a, b) => Number(latestFor.has(b.id)) - Number(latestFor.has(a.id)));
    if (mode === "latest") list = list.filter((r) => latestFor.has(r.id)).sort((a, b) => latestFor.get(b.id)! - latestFor.get(a.id)!);
    if (mode === "nearby" && position)
      list = list.filter((r) => hasCoordinates(r) && distanceKm(r, position) <= 25).sort((a, b) => distanceKm(a, position) - distanceKm(b, position));
    return list;
  }, [restaurants, onlySaved, savedIds, city, category, q, mode, latestFor, position]);

  function chooseMode(next: Mode) {
    setLimit(PAGE);
    if (next === "nearby") {
      if (!navigator.geolocation) return toast("Location is unavailable. Try the city filter.");
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          setPosition(coords);
          setMode("nearby");
          localStorage.removeItem(MODE_KEY);
        },
        () => toast("Location is unavailable. Try the city filter."),
        { timeout: 8000 },
      );
      return;
    }
    setMode(next);
    localStorage.setItem(MODE_KEY, next);
  }

  const offerFor = (id: string) => offers.find((o) => o.restaurant_id === id);

  return (
    <>
      <div className="subnav" aria-label="Discovery filters">
        {(
          [
            ["all", "Featured"],
            ["nearby", "Near me"],
            ["latest", "Latest discounts"],
          ] as [Mode, string][]
        ).map(([key, label]) => (
          <button key={key} type="button" className={`chip ${mode === key ? "active" : ""}`} aria-pressed={mode === key} onClick={() => chooseMode(key)}>
            {label}
          </button>
        ))}
      </div>
      <div className="search">
        <input aria-label="Search restaurants" placeholder="Restaurant, cuisine or area — e.g. Gulberg" value={q} onChange={(e) => (setQ(e.target.value), setLimit(PAGE))} />
        <select className="outline" aria-label="City" value={city} onChange={(e) => (setCity(e.target.value), setLimit(PAGE))}>
          {["All cities", ...CITIES].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <div className="subnav">
        {["All", ...CATEGORIES].map((c) => (
          <button key={c} type="button" className={`chip ${c === category ? "active" : ""}`} onClick={() => (setCategory(c), setLimit(PAGE))}>
            {c}
          </button>
        ))}
      </div>
      {!onlySaved && (
        <div className="sectionhead">
          <div>
            <span className="label">LOCAL FLAVOURS, LOVELY SAVINGS</span>
            <h2>Find a table worth sharing.</h2>
          </div>
        </div>
      )}
      {results.length ? (
        <>
          <div className="cards">
            {results.slice(0, limit).map((r) => (
              <RestaurantCard key={r.id} r={r} offer={offerFor(r.id)} saved={savedIds.includes(r.id)} />
            ))}
          </div>
          {results.length > limit && (
            <div className="show-more">
              <small>
                Showing {limit} of {results.length} restaurants
              </small>
              <button type="button" className="outline" onClick={() => setLimit((n) => n + PAGE)}>
                Show more restaurants
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="empty">{onlySaved && !savedIds.length ? "Tap ♡ on a restaurant to save it here." : "No restaurants match. Try another city or cuisine."}</div>
      )}
    </>
  );
}
