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
import { fallbackImage, isOfferLive, money, offerLimits, pktDate, placeLabel } from "@/lib/format";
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

  // The big tile already shows the percentage, so "20% off the complete menu" becomes "On the complete menu".
  const offerScope = (o: Offer) => {
    const rest = o.title.replace(new RegExp(`^\\s*${o.discount_percent}\\s*%\\s*off\\s*(on\\s+)?`, "i"), "").trim();
    return rest && rest !== o.title.trim() ? `On ${rest}` : o.title;
  };
  const live = ((offers ?? []) as Offer[]).filter((o) => isOfferLive(o));
  const dishes = (menu ?? []) as MenuItem[];
  const hasCoords = Number.isFinite(r.lat) && Number.isFinite(r.lng) && (r.lat !== 0 || r.lng !== 0);
  const mapQuery = hasCoords ? `${r.lat},${r.lng}` : `${r.name}, ${r.address || placeLabel(r)}`;
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
  const cover = r.images[0] || fallbackImage(r);
  const logoCover = cover.includes("/logo-cover-");
  const photos = r.images.filter((u) => !u.includes("/logo-cover-")).slice(0, 5);
  const average = reviews.length ? reviews.reduce((sum, x) => sum + Number(x.rating), 0) / reviews.length : 0;

  return (
    <>
      <RememberVisit restaurantId={r.id} signedIn={!!user} />
      <Link href="/" className="rp-back">
        ← Back to restaurants
      </Link>

      <section className="rp-head">
        <div className={`rp-logo ${logoCover ? "is-logo" : ""}`}>
          <Photo src={cover} alt={`${r.name} logo`} width={256} height={256} sizes="96px" quality={70} preload fetchPriority="high" />
        </div>
        <div className="rp-title">
          <span className="label">{[...r.categories, placeLabel(r)].filter(Boolean).join(" · ")}</span>
          <h1>{r.name}</h1>
          <div className="rp-facts">
            {reviews.length > 0 ? (
              <span className="rp-rating">
                ★ {average.toFixed(1)} <small>({reviews.length} {reviews.length === 1 ? "review" : "reviews"})</small>
              </span>
            ) : (
              <span>No reviews yet</span>
            )}
            {r.price_per_person && <span>{money(r.price_per_person)} per person</span>}
            {live[0] && <span className="rp-chip">{live[0].discount_percent}% OFF with ESR</span>}
          </div>
        </div>
        <div className="rp-actions">
          <SaveButton restaurantId={r.id} initialSaved={savedIds.includes(r.id)} variant="outline" />
          <a className="outline" href={mapUrl} target="_blank" rel="noopener noreferrer">
            Directions ↗
          </a>
          {r.phone && (
            <a className="outline" href={`tel:${r.phone.replace(/[^+\d]/g, "")}`}>
              Call
            </a>
          )}
        </div>
      </section>

      <div className="rp-layout">
        <aside className="rp-side">
          {live.length ? (
            live.map((o) => (
              <div className="rp-offer" key={o.id}>
                <div className="rp-offer-top">
                  <strong>
                    {o.discount_percent}%<small>OFF</small>
                  </strong>
                  <div>
                    <span className="label">ESR DISCOUNT · {o.available_days.toUpperCase()}</span>
                    <h2>{offerScope(o)}</h2>
                  </div>
                </div>
                <ul className="rp-offer-terms">
                  {offerLimits(o) && <li>{offerLimits(o)}</li>}
                  <li>{o.end_date ? `Valid ${pktDate(o.start_date)} to ${pktDate(o.end_date)}` : `Valid from ${pktDate(o.start_date)} · no end date`}</li>
                  {o.terms && <li>{o.terms}</li>}
                </ul>
                <ClaimButton offer={o} restaurantName={r.name} signedIn={!!user} />
                <ol className="rp-steps">
                  <li>
                    <b>1</b>Review your meal
                  </li>
                  <li>
                    <b>2</b>Get your code
                  </li>
                  <li>
                    <b>3</b>Show it before you pay
                  </li>
                </ol>
              </div>
            ))
          ) : (
            <div className="rp-offer rp-offer-none">
              <span className="label">ESR DISCOUNT</span>
              <p>No ESR discount at this restaurant yet. Save it and we’ll show new offers in your notifications.</p>
            </div>
          )}

          <div className="rp-info">
            <h3>Details</h3>
            <dl>
              <div>
                <dt>Address</dt>
                <dd>
                  {r.address || placeLabel(r)}
                  <a href={mapUrl} target="_blank" rel="noopener noreferrer">
                    Open map ↗
                  </a>
                </dd>
              </div>
              {r.hours && (
                <div>
                  <dt>Hours</dt>
                  <dd>{r.hours}</dd>
                </div>
              )}
              {r.phone && (
                <div>
                  <dt>Phone</dt>
                  <dd>
                    <a href={`tel:${r.phone.replace(/[^+\d]/g, "")}`}>{r.phone}</a>
                  </dd>
                </div>
              )}
              {r.price_per_person && (
                <div>
                  <dt>Price</dt>
                  <dd>{money(r.price_per_person)} per person</dd>
                </div>
              )}
              {r.website && (
                <div>
                  <dt>Website</dt>
                  <dd>
                    <a href={r.website} target="_blank" rel="noopener noreferrer">
                      {r.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")} ↗
                    </a>
                  </dd>
                </div>
              )}
              {r.amenities && (
                <div>
                  <dt>Good to know</dt>
                  <dd>{r.amenities}</dd>
                </div>
              )}
            </dl>
          </div>
        </aside>

        <div className="rp-main">
          {photos.length > 0 && (
            <div className={`rp-photos n${photos.length}`}>
              {photos.map((src, i) => (
                <Photo key={src} src={src} alt={`${r.name} photo ${i + 1}`} width={i === 0 ? 800 : 400} height={i === 0 ? 520 : 260} sizes={i === 0 ? "(max-width: 900px) 92vw, 520px" : "(max-width: 900px) 46vw, 260px"} quality={70} />
              ))}
            </div>
          )}

          {r.description && (
            <section className="rp-section">
              <h2>About</h2>
              <p>{r.description}</p>
            </section>
          )}

          {dishes.length > 0 && (
            <section className="rp-section">
              <h2>Menu</h2>
              <div className="rp-menu">
                {dishes.map((d) => (
                  <DishCard key={d.id} dish={d} />
                ))}
              </div>
            </section>
          )}

          <ReviewsSection reviews={reviews} />
        </div>
      </div>
    </>
  );
}
