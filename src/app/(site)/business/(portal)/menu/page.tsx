import { MenuManager } from "@/components/MenuManager";
import { requireStaff } from "@/lib/auth";
import type { MenuItem } from "@/lib/types";

export default async function MenuPage() {
  const { supabase, restaurant } = await requireStaff();
  const { data } = await supabase.from("menu_items").select("*").eq("restaurant_id", restaurant.id).order("category").order("name");
  return <MenuManager dishes={(data ?? []) as MenuItem[]} restaurantId={restaurant.id} />;
}
