import { Photo } from "@/components/Photo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClaimButton } from "@/components/ClaimButton";
import { DishCard } from "@/components/DishCard";
import { RememberVisit } from "@/components/RecentVisits";
import { ReviewsSection } from "@/components/ReviewsSection";
import { SaveButton } from "@/components/SaveButton";
import { getSession } from "@/lib/auth";
import { getPublishedReviews, getSavedIds } from "@/lib/data";
import { fallbackImage, isOfferLive, money, offerLimits, placeLabel } from "@/lib/format";
import type { MenuItem, Offer, Restaurant } from "@/lib/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function RestaurantPage({ params }: PageProps<"/restaurants/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase, user } = await getSession();

  const [{ data: r }, { data: offers }, { data: menu }, reviews, savedIds] = await Promise.all([
    supabase.from("restaurants").select("*").eq("id", id).maybeSingle<Restaurant>(),
    supabase.from("offers").select("*").eq("restaurant_id", id).eq("status", "active").order("published_at", { ascending: false }),
    supabase.from("menu_items").select("*").eq("restaurant_id", id).eq("available", true).order("category").order("name"),
    getPublishedReviews(supabase, id, 200),
    getSavedIds(supabase, user?.id),
  ]);
  if (!r) return <div className="empty">Restaurant not found.</div>;

  const live = ((offers ?? []) as Offer[]).filter((o) => isOfferLive(o));
  const dishes = (menu ?? []) as MenuItem[];
  const hasCoords = Number.isFinite(r.lat) && Number.isFinite(r.lng) && (r.lat !== 0 || r.lng !== 0);
  const mapQuery = hasCoords ? `${r.lat},${r.lng}` : `${r.name}, ${r.address || placeLabel(r)}`;

  return (
    <>
      <RememberVisit restaurantId={r.id} signedIn={!!user} />
      <Link href="/">← Back to restaurants</Link>
      <section className="hero">
        <div>
          <span className="label">{[r.city, ...r.categories].join(" · ")}</span>
          <h1 style={{ fontSize: 46 }}>{r.name}</h1>
          <p>{r.description}</p>
          <p>
            {[
              `📍 ${r.address || placeLabel(r)}`,
              r.phone && `☎ ${r.phone}`,
              r.hours && `Hours: ${r.hours}`,
              r.price_per_person && `${money(r.price_per_person)} per person`,
            ]
              .filter(Boolean)
              .map((line) => (
                <span key={String(line)} style={{ display: "block" }}>
                  {line}
                </span>
              ))}
            {r.website && (
              <a href={r.website} target="_blank" rel="noopener noreferrer">
                Website ↗
              </a>
            )}
          </p>
          <SaveButton restaurantId={r.id} initialSaved={savedIds.includes(r.id)} variant="outline" />
        </div>
        <Photo src={r.images[0] || fallbackImage(r)} alt={r.name} width={1200} height={760} sizes="(max-width: 750px) 92vw, 600px" quality={70} preload fetchPriority="high" />
      </section>
      {r.images.length > 1 && (
        <div className="gallery">
          {r.images.slice(1).map((src) => (
            <Photo key={src} src={src} alt="Restaurant gallery" width={220} height={160} quality={70} />
          ))}
        </div>
      )}
      <p>{r.amenities}</p>
      <p>
        {r.categories.join(", ")}
        {mapQuery && (
          <>
            {r.categories.length > 0 && " · "}
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`} target="_blank" rel="noopener noreferrer">
              Open map ↗
            </a>
          </>
        )}
      </p>

      <div className="sectionhead">
        <div>
          <span className="label">A LITTLE EXTRA VALUE</span>
          <h2>Offers at this restaurant</h2>
        </div>
      </div>
      {live.length ? (
        live.map((o) => (
          <div className="band" key={o.id}>
            <div>
              <span className="label">
                {o.discount_percent}% OFF · {o.available_days}
              </span>
              <h3>{o.title}</h3>
              <p>
                {offerLimits(o) && (
                  <>
                    {offerLimits(o)}
                    <br />
                  </>
                )}
                {o.end_date ? `Valid ${o.start_date} to ${o.end_date}` : `Valid from ${o.start_date} · No end date`}
                <br />
                {o.terms}
              </p>
            </div>
            <ClaimButton offer={o} restaurantName={r.name} signedIn={!!user} />
          </div>
        ))
      ) : (
        <p>No ESR discount at this restaurant yet.</p>
      )}

      {dishes.length > 0 && (
        <>
          <div className="sectionhead">
            <div>
              <span className="label">WHAT’S ON THE MENU</span>
              <h2>Menu</h2>
            </div>
          </div>
          <div className="cards">
            {dishes.map((d) => (
              <DishCard key={d.id} dish={d} />
            ))}
          </div>
        </>
      )}

      <ReviewsSection reviews={reviews} />
    </>
  );
}
