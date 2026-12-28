import { RestaurantForm } from "@/components/RestaurantForm";
import { SectionHead } from "@/components/SectionHead";
import { requireStaff } from "@/lib/auth";

export default async function EditRestaurantPage() {
  const { restaurant } = await requireStaff();
  return (
    <>
      <SectionHead kicker="RESTAURANT DETAILS" title={`Edit ${restaurant.name}`} />
      <RestaurantForm r={restaurant} />
    </>
  );
}
