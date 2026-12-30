"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession, getStaff } from "@/lib/auth";
import { CATEGORIES, CITIES } from "@/lib/format";
import type { ActionResult, Voucher } from "@/lib/types";

/** Every business action runs as the signed-in staff member; RLS enforces ownership too. */
async function staffContext() {
  const { supabase, user } = await getSession();
  const staff = await getStaff();
  if (!user || !staff || staff.status !== "active") return null;
  return { supabase, user, restaurantId: staff.restaurant_id };
}

const NO_ACCESS: ActionResult = { ok: false, error: "Restaurant access is unavailable. Contact your ESR administrator." };

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const int = (form: FormData, key: string) => Math.round(Number(form.get(key)));

// ---------------------------------------------------------------------------
// Restaurant profile
// ---------------------------------------------------------------------------

type StaffContext = NonNullable<Awaited<ReturnType<typeof staffContext>>>;

// Photos must be ones uploaded to this restaurant's storage folder, ESR stock photos, or ones already on the listing.
async function checkPhotos(ctx: StaffContext, images: string[]): Promise<string | null> {
  if (!images.length) return "Add at least one photo.";
  if (images.length > 10) return "You can have up to 10 photos.";
  const bucket = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/restaurant-images/`;
  const { data: current } = await ctx.supabase.from("restaurants").select("images").eq("id", ctx.restaurantId).single();
  const allowed = (x: string) =>
    x.startsWith(`${bucket}${ctx.restaurantId}/`) || x.startsWith(`${bucket}stock/`) || (current?.images ?? []).includes(x);
  return images.every(allowed) ? null : "Add photos with the upload button.";
}

/** Save just the photo list (first = cover), from the photo manager on the My restaurant page. */
export async function saveRestaurantPhotos(images: string[]): Promise<ActionResult> {
  const ctx = await staffContext();
  if (!ctx) return NO_ACCESS;
  if (!Array.isArray(images) || images.some((x) => typeof x !== "string")) return { ok: false, error: "Invalid photos." };
  const photoError = await checkPhotos(ctx, images);
  if (photoError) return { ok: false, error: photoError };
  const { error } = await ctx.supabase.from("restaurants").update({ images }).eq("id", ctx.restaurantId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true, message: "Photos saved." };
}

export async function updateRestaurant(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await staffContext();
  if (!ctx) return NO_ACCESS;

  const categories = form.getAll("categories").map(String).filter((c) => CATEGORIES.includes(c));
  if (!categories.length) return { ok: false, error: "Choose at least one restaurant category." };

  const images = str(form, "images").split("\n").map((x) => x.trim()).filter(Boolean);
  const photoError = await checkPhotos(ctx, images);
  if (photoError) return { ok: false, error: photoError };

  const latRaw = str(form, "lat");
  const lngRaw = str(form, "lng");
  if ((latRaw === "") !== (lngRaw === "")) return { ok: false, error: "Enter both latitude and longitude." };

  const city = str(form, "city");
  if (!CITIES.includes(city)) return { ok: false, error: "Choose a city." };

  const record = {
    name: str(form, "name"),
    city,
    area: str(form, "area"),
    address: str(form, "address"),
    lat: latRaw === "" ? null : Number(latRaw),
    lng: lngRaw === "" ? null : Number(lngRaw),
    phone: str(form, "phone"),
    website: str(form, "website") || null,
    verified: true, // details saved by the restaurant itself
    email: str(form, "email") || null,
    price_per_person: int(form, "price_per_person") || null,
    hours: str(form, "hours") || null,
    amenities: str(form, "amenities"),
    description: str(form, "description"),
    status: str(form, "status") === "inactive" ? "inactive" : "active",
    categories,
    images,
  };
  if (record.website && !/^https?:\/\//.test(record.website)) return { ok: false, error: "Website must begin with https://" };
  if (!record.name || !record.area || !record.address || !record.phone || !record.description) {
    return { ok: false, error: "Fill in all required fields." };
  }

  const { error } = await ctx.supabase.from("restaurants").update(record).eq("id", ctx.restaurantId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  redirect("/business/restaurant?saved=1");
}

// ---------------------------------------------------------------------------
// Offers
// ---------------------------------------------------------------------------

export async function saveOffer(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await staffContext();
  if (!ctx) return NO_ACCESS;

  const id = str(form, "id");
  const record = {
    restaurant_id: ctx.restaurantId,
    title: str(form, "title"),
    discount_percent: int(form, "discount_percent"),
    min_bill: int(form, "min_bill"),
    max_discount: int(form, "max_discount"),
    status: str(form, "status") === "paused" ? "paused" : "active",
    start_date: str(form, "start_date"),
    end_date: str(form, "end_date") || null,
    available_days: str(form, "available_days"),
    terms: str(form, "terms"),
  };
  if (!record.title || !record.terms || !record.available_days) return { ok: false, error: "Fill in all required fields." };
  if (!(record.discount_percent >= 1 && record.discount_percent <= 90)) return { ok: false, error: "Discount must be between 1% and 90%." };
  if (!(record.min_bill >= 0)) return { ok: false, error: "Minimum bill can’t be negative." };
  if (!(record.max_discount >= 1)) return { ok: false, error: "Maximum discount must be at least PKR 1." };
  if (!record.start_date) return { ok: false, error: "Choose the start date." };
  if (record.end_date && record.end_date < record.start_date) return { ok: false, error: "End date must be after the start date." };

  const { error } = id
    ? await ctx.supabase.from("offers").update(record).eq("id", id).eq("restaurant_id", ctx.restaurantId)
    : await ctx.supabase.from("offers").insert(record);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  redirect("/business/offers?saved=1");
}

export async function toggleOffer(id: string): Promise<ActionResult> {
  const ctx = await staffContext();
  if (!ctx) return NO_ACCESS;
  const { data: offer } = await ctx.supabase
    .from("offers")
    .select("status")
    .eq("id", id)
    .eq("restaurant_id", ctx.restaurantId)
    .maybeSingle();
  if (!offer) return { ok: false, error: "Offer unavailable." };

  const { error } = await ctx.supabase
    .from("offers")
    .update({ status: offer.status === "active" ? "paused" : "active" })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Menu
// ---------------------------------------------------------------------------

export async function saveDish(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await staffContext();
  if (!ctx) return NO_ACCESS;

  const id = str(form, "id");
  const price = Number(form.get("price"));
  const record = {
    restaurant_id: ctx.restaurantId,
    name: str(form, "name"),
    category: str(form, "category"),
    price: Math.round(price),
    photo_url: str(form, "photo_url") || null,
    description: str(form, "description") || null,
  };
  if (!record.name || !record.category || !Number.isFinite(price) || price < 0) {
    return { ok: false, error: "Enter a dish name, category, and valid price." };
  }
  // Dish photos must be ones this restaurant uploaded to its own storage folder.
  const ownFolder = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/restaurant-images/${ctx.restaurantId}/`;
  if (record.photo_url && !record.photo_url.startsWith(ownFolder)) return { ok: false, error: "Upload the dish photo from this form." };

  const { error } = id
    ? await ctx.supabase.from("menu_items").update(record).eq("id", id).eq("restaurant_id", ctx.restaurantId)
    : await ctx.supabase.from("menu_items").insert({ ...record, available: true });
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true, message: "Dish saved." };
}

export async function toggleDish(id: string): Promise<ActionResult> {
  const ctx = await staffContext();
  if (!ctx) return NO_ACCESS;
  const { data: dish } = await ctx.supabase
    .from("menu_items")
    .select("available")
    .eq("id", id)
    .eq("restaurant_id", ctx.restaurantId)
    .maybeSingle();
  if (!dish) return { ok: false, error: "Dish unavailable." };
  const { error } = await ctx.supabase.from("menu_items").update({ available: !dish.available }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Voucher verification
// ---------------------------------------------------------------------------

export type VoucherLookup = {
  id: string;
  code: string;
  diner_name: string;
  restaurant_name: string;
  status: Voucher["status"];
  discount_percent: number;
  max_discount: number;
  min_bill: number;
};

export async function lookupVoucher(code: string): Promise<{ ok: true; voucher: VoucherLookup } | { ok: false; error: string }> {
  const ctx = await staffContext();
  if (!ctx) return NO_ACCESS as { ok: false; error: string };
  const clean = code.trim().toUpperCase();
  if (!clean) return { ok: false, error: "Enter a voucher code." };

  const { data, error } = await ctx.supabase.rpc("lookup_voucher", { p_code: clean });
  if (error) return { ok: false, error: error.message };
  const voucher = (data as VoucherLookup[] | null)?.[0];
  if (!voucher) return { ok: false, error: "Code not found for your restaurant. Check the code and try again." };
  if (voucher.status === "verified") return { ok: false, error: "This code was already verified. It cannot be used again." };
  if (voucher.status === "expired") return { ok: false, error: "This code has expired. Ask the diner to start a new claim." };
  return { ok: true, voucher };
}

export async function verifyVoucher(
  voucherId: string,
  bill: number,
): Promise<{ ok: true; bill: number; saving: number } | { ok: false; error: string }> {
  const ctx = await staffContext();
  if (!ctx) return NO_ACCESS as { ok: false; error: string };
  const { data, error } = await ctx.supabase.rpc("verify_voucher", { p_voucher_id: voucherId, p_bill: Math.round(bill) });
  if (error) return { ok: false, error: error.message };
  const v = data as Voucher;
  revalidatePath("/business", "layout");
  return { ok: true, bill: v.bill_amount ?? bill, saving: v.saving ?? 0 };
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

export async function replyToReview(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const ctx = await staffContext();
  if (!ctx) return NO_ACCESS;
  const reply = str(form, "reply");
  if (!reply) return { ok: false, error: "Write a response first." };

  const { error } = await ctx.supabase
    .from("reviews")
    .update({ reply })
    .eq("id", str(form, "id"))
    .eq("restaurant_id", ctx.restaurantId);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true, message: "Response published." };
}
