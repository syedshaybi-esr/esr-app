"use client";

import { useEffect } from "react";

export const VISITS_KEY = "esr-feed-visits";

export function readVisits(): string[] {
  try {
    return JSON.parse(localStorage.getItem(VISITS_KEY) || "[]");
  } catch {
    return [];
  }
}

/** Remembers that the diner opened a restaurant (powers "Recently viewed" in the feed). */
export function RememberVisit({ restaurantId }: { restaurantId: string }) {
  useEffect(() => {
    const history = readVisits().filter((id) => id !== restaurantId);
    localStorage.setItem(VISITS_KEY, JSON.stringify([restaurantId, ...history].slice(0, 12)));
  }, [restaurantId]);
  return null;
}
