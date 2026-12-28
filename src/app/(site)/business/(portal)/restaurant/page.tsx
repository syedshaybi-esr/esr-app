import Link from "next/link";
import { RestaurantForm } from "@/components/RestaurantForm";
import { SectionHead } from "@/components/SectionHead";
import { requireStaff } from "@/lib/auth";

export default async function MyRestaurantPage() {
  const { restaurant } = await requireStaff();
  return (
    <>
      <SectionHead
        kicker="RESTAURANT DETAILS"
        title={restaurant.name}
        action={
          <span className="form-actions" style={{ marginTop: 0 }}>
            <Link className="outline" href={`/restaurants/${restaurant.id}`}>
              View public page ↗
            </Link>
            <Link className="outline" href="/business/restaurant/edit">
              ✎ Edit restaurant
            </Link>
          </span>
        }
      />
      <RestaurantForm r={restaurant} readonly />
    </>
  );
}
