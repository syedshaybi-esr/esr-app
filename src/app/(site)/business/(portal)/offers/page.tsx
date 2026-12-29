import Link from "next/link";
import { DataTable, StatusPill } from "@/components/DataTable";
import { OfferToggle } from "@/components/OfferToggle";
import { SectionHead } from "@/components/SectionHead";
import { requireStaff } from "@/lib/auth";
import { isOfferLive } from "@/lib/format";
import type { Offer } from "@/lib/types";

export default async function OffersPage() {
  const { supabase, restaurant } = await requireStaff();
  const { data } = await supabase.from("offers").select("*").eq("restaurant_id", restaurant.id).order("published_at", { ascending: false });
  const offers = (data ?? []) as Offer[];

  return (
    <>
      <SectionHead
        kicker="DISCOUNTS THAT BRING PEOPLE TO THE TABLE"
        title="My offers"
        action={
          <Link className="primary" href="/business/offers/new">
            ＋ Create offer
          </Link>
        }
      />
      <DataTable
        headers={["Offer", "Restaurant", "Discount", "Validity", "Status", "Actions"]}
        rows={offers.map((o) => [
          o.title,
          restaurant.name,
          `${o.discount_percent}%`,
          `${o.start_date} → ${o.end_date ?? "no end date"}`,
          <StatusPill key="s">{isOfferLive(o) ? "Live" : o.status === "paused" ? "Paused" : "Outside validity"}</StatusPill>,
          <span key="a" className="form-actions" style={{ marginTop: 0 }}>
            <Link className="outline" href={`/business/offers/${o.id}`}>
              ✎ Edit
            </Link>
            <OfferToggle id={o.id} active={o.status === "active"} />
          </span>,
        ])}
      />
    </>
  );
}
