"use client";

import { useEffect } from "react";
import { recordView } from "@/app/actions/diner";
import type { View } from "@/lib/types";

const VISITS_KEY = "esr-recent-views";
const LEGACY_KEY = "esr-feed-visits";

/** Restaurants opened in this browser, newest first. */
export function readVisits(): View[] {
  try {
    const list = JSON.parse(localStorage.getItem(VISITS_KEY) || "[]") as View[];
    if (list.length) return list;
    // Older builds stored bare ids, newest first.
    const legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || "[]") as string[];
    return legacy.map((id, i) => ({ id, at: i === 0 ? 1 : -i }));
  } catch {
    return [];
  }
}

/** Newest view of each restaurant across this browser and the diner's account. */
export function mergeVisits(...lists: View[][]): string[] {
  const latest = new Map<string, number>();
  for (const v of lists.flat()) latest.set(v.id, Math.max(latest.get(v.id) ?? -Infinity, v.at));
  return [...latest].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

/** Remembers that the diner opened a restaurant (powers "Recently viewed" and "For you" in the feed). */
export function RememberVisit({ restaurantId, signedIn }: { restaurantId: string; signedIn: boolean }) {
  useEffect(() => {
    const history = readVisits().filter((v) => v.id !== restaurantId);
    localStorage.setItem(VISITS_KEY, JSON.stringify([{ id: restaurantId, at: Date.now() }, ...history].slice(0, 12)));
    localStorage.removeItem(LEGACY_KEY);
    if (signedIn) recordView(restaurantId).catch(() => {});
  }, [restaurantId, signedIn]);
  return null;
}
