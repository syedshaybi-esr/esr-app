import { OfferForm } from "@/components/OfferForm";
import { SectionHead } from "@/components/SectionHead";
import { requireStaff } from "@/lib/auth";
import type { Offer } from "@/lib/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditOfferPage({ params }: PageProps<"/business/offers/[id]">) {
  const { id } = await params;
  const { supabase, restaurant } = await requireStaff();
  const { data: offer } = UUID.test(id)
    ? await supabase.from("offers").select("*").eq("id", id).eq("restaurant_id", restaurant.id).maybeSingle<Offer>()
    : { data: null };
  if (!offer) return <p className="notice">Offer unavailable.</p>;
  return (
    <>
      <SectionHead kicker="BUILD A CLEAR, REDEEMABLE DEAL" title="Edit offer" />
      <OfferForm offer={offer} restaurantName={restaurant.name} />
    </>
  );
}
