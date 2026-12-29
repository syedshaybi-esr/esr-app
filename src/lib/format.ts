import type { Offer, Voucher, VoucherStatus } from "./types";

export const CITIES = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta"];
export const CATEGORIES = ["Pakistani", "BBQ", "Burgers", "Pizza", "Continental", "Chinese", "Seafood", "Buffet", "Cafés"];

export const FALLBACK_IMAGES = [
  "photo-1555939594-58d7cb561ad1",
  "photo-1568901346375-23c9450c58cd",
  "photo-1579751626657-72bc17010498",
  "photo-1513104890138-7c749659a591",
].map((id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=85`);

/** A stock photo that fits the restaurant's food, for restaurants without their own photos. */
export function fallbackImage(r: { categories: string[] }) {
  if (r.categories.includes("Burgers")) return FALLBACK_IMAGES[1];
  if (r.categories.includes("Pizza")) return FALLBACK_IMAGES[3];
  if (r.categories.some((c) => c === "BBQ" || c === "Seafood")) return FALLBACK_IMAGES[0];
  return FALLBACK_IMAGES[2];
}

/** "Area, City" without dangling commas when the area is unknown. */
export const placeLabel = (r: { area: string; city: string }) => [r.area, r.city].filter(Boolean).join(", ");

export const money = (n: number | null | undefined) =>
  "PKR " + Number(n ?? 0).toLocaleString("en-PK");

/** Today's date in Pakistan as YYYY-MM-DD. */
export function todayPKT() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());
}

export function isOfferLive(o: Pick<Offer, "status" | "start_date" | "end_date">, today = todayPKT()) {
  return o.status === "active" && o.start_date <= today && (o.end_date === null || o.end_date >= today);
}

/** An awaiting voucher past its expiry is shown as expired. */
export function voucherStatus(v: Pick<Voucher, "status" | "expires_at">, now = Date.now()): VoucherStatus {
  return v.status === "awaiting" && Date.parse(v.expires_at) <= now ? "expired" : v.status;
}

export const STATUS_LABEL: Record<VoucherStatus, string> = {
  awaiting: "Awaiting verification",
  verified: "Verified",
  expired: "Expired",
};

export function pktDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  return new Date(iso).toLocaleDateString("en-PK", { timeZone: "Asia/Karachi", ...opts });
}

export function pktDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-PK", { timeZone: "Asia/Karachi" });
}

export function firstName(name: string | null | undefined) {
  return (name || "").trim().split(/\s+/)[0] || "Account";
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** Only allow same-site relative redirects. */
export function safeNext(next: string | null | undefined, fallback = "/") {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

/** Offers imported from the partner list have no maximum saving; they store this sentinel instead. */
export const NO_CAP = 1_000_000;

/** "Minimum bill PKR 500 · Maximum saving PKR 2,500", leaving out the parts that don't apply. */
export function offerLimits(o: { min_bill: number; max_discount: number }, cap = "Maximum saving") {
  const parts = [];
  if (o.min_bill > 0) parts.push(`Minimum bill ${money(o.min_bill)}`);
  if (o.max_discount < NO_CAP) parts.push(`${cap} ${money(o.max_discount)}`);
  return parts.join(" · ");
}
