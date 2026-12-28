import { Dashboard } from "@/components/Dashboard";
import { requireStaff } from "@/lib/auth";
import { firstName, isOfferLive } from "@/lib/format";
import type { Offer, Voucher } from "@/lib/types";

export default async function OverviewPage() {
  const { supabase, staff, restaurant, profile } = await requireStaff();
  // eslint-disable-next-line react-hooks/purity -- request-time render.
  const now = Date.now();
  const since = new Date(now - 90 * 86_400_000).toISOString();

  const [{ data: vouchers }, { data: reviews }, { data: offers }] = await Promise.all([
    supabase.from("vouchers").select("*").eq("restaurant_id", restaurant.id).gte("issued_at", since).order("issued_at", { ascending: false }),
    supabase.from("reviews").select("created_at").eq("restaurant_id", restaurant.id).gte("created_at", since),
    supabase.from("offers").select("status,start_date,end_date").eq("restaurant_id", restaurant.id),
  ]);

  return (
    <Dashboard
      restaurantName={restaurant.name}
      firstName={firstName(staff.full_name || profile?.full_name || staff.email)}
      vouchers={(vouchers ?? []) as Voucher[]}
      reviewDates={(reviews ?? []).map((r) => r.created_at as string)}
      liveOffers={((offers ?? []) as Offer[]).filter((o) => isOfferLive(o)).length}
      now={now}
    />
  );
}
