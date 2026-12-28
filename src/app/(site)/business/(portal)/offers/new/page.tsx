import { OfferForm } from "@/components/OfferForm";
import { SectionHead } from "@/components/SectionHead";
import { requireStaff } from "@/lib/auth";

export default async function NewOfferPage() {
  const { restaurant } = await requireStaff();
  return (
    <>
      <SectionHead kicker="BUILD A CLEAR, REDEEMABLE DEAL" title="Create a new offer" />
      <OfferForm restaurantName={restaurant.name} />
    </>
  );
}
