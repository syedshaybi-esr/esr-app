import { Photo } from "@/components/Photo";
import Link from "next/link";
import { pktDate } from "@/lib/format";
import type { Offer, Rating, Restaurant, Review, View } from "@/lib/types";
import { ActivityRail, DiscoveryRail } from "./FeedRails";

function Stars({ rating }: { rating: number }) {
  const full = Math.round(rating);
  return (
    <span className="feed-stars" aria-label={`${rating} out of 5`}>
      {"★★★★★".slice(0, full)}
      <span>{"★★★★★".slice(full)}</span>
    </span>
  );
}

export function FoodieFeed({
  reviews,
  restaurants,
  offers,
  savedIds,
  views = [],
  ratings = {},
  single = false,
}: {
  reviews: Review[];
  restaurants: Restaurant[];
  offers: Offer[];
  savedIds: string[];
  views?: View[];
  ratings?: Record<string, Rating>;
  single?: boolean;
}) {
  const place = (id: string) => restaurants.find((r) => r.id === id);
  const visible = reviews.filter((r) => place(r.restaurant_id));

  return (
    <div className="feed-layout">
      <ActivityRail restaurants={restaurants} views={views} />
      <section className="foodie-feed">
        <div className="feed-title">
          <div>
            <span className="label">REAL DINERS · HONEST REVIEWS</span>
            <h1>Foodie Feed</h1>
            {!single && <p>What the ESR community is eating around Lahore.</p>}
          </div>
          {single && <Link href="/feed">← All posts</Link>}
        </div>
        <div className="feed-grid">
          {visible.length ? (
            visible.map((review, index) => {
              const p = place(review.restaurant_id)!;
              const name = review.author_name?.trim() || "Diner";
              const offer = offers.find((o) => o.restaurant_id === p.id);
              return (
                <article className="feed-review" key={review.id}>
                  <header className="feed-credit">
                    <span className="feed-initial" aria-hidden="true">
                      {name[0].toUpperCase()}
                    </span>
                    <div>
                      <strong>{name}</strong>
                      <small>
                        reviewed <Link href={`/restaurants/${p.id}`}>{p.name}</Link> · {pktDate(review.created_at, { day: "numeric", month: "short" })}
                      </small>
                    </div>
                  </header>
                  <Link className="feed-photo" href={`/restaurants/${p.id}`}>
                    {p.images[0] && (
                      <Photo src={p.images[0]} alt={`Food at ${p.name}`} width={1220} height={763} sizes="(max-width: 640px) 100vw, 610px" quality={70} loading={index < 2 ? "eager" : "lazy"} />
                    )}
                    {offer && <span className="feed-offer">{offer.discount_percent}% OFF</span>}
                  </Link>
                  <div className="feed-body">
                    <Stars rating={Number(review.rating)} />
                    {review.body?.trim() && <p className="feed-comment">{review.body}</p>}
                    {review.reply && (
                      <div className="feed-reply">
                        <b>Response from {p.name}</b>
                        <p>{review.reply}</p>
                      </div>
                    )}
                    <div className="feed-footer">
                      <span>
                        {[p.area, p.city].filter(Boolean).join(", ")}
                        {p.categories[0] ? ` · ${p.categories[0]}` : ""}
                      </span>
                      <Link href={`/restaurants/${p.id}`}>View restaurant →</Link>
                    </div>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="empty">
              {single ? "This post isn’t available." : "No reviews yet. Avail a discount at a partner restaurant and yours could be the first."}
            </div>
          )}
        </div>
      </section>
      <DiscoveryRail restaurants={restaurants} offers={offers} savedIds={savedIds} views={views} ratings={ratings} />
    </div>
  );
}
