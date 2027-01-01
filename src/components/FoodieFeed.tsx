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
                <article className="feed-review feed-compact" key={review.id}>
                  <div className="feed-place">
                    <Link className="feed-thumb" href={`/restaurants/${p.id}`} aria-hidden="true" tabIndex={-1}>
                      {p.images[0] && <Photo src={p.images[0]} alt="" width={112} height={112} sizes="56px" quality={70} loading={index < 6 ? "eager" : "lazy"} />}
                    </Link>
                    <div className="feed-place-text">
                      <Link className="feed-place-name" href={`/restaurants/${p.id}`}>
                        {p.name}
                      </Link>
                      <small>
                        {[p.area, p.categories[0]].filter(Boolean).join(" · ")}
                        {offer && <b className="feed-chip">{offer.discount_percent}% OFF</b>}
                      </small>
                    </div>
                    <div className="feed-score">
                      <Stars rating={Number(review.rating)} />
                      <small>{pktDate(review.created_at, { day: "numeric", month: "short" })}</small>
                    </div>
                  </div>
                  {review.body?.trim() && <p className="feed-comment">{review.body}</p>}
                  {review.reply && (
                    <div className="feed-reply">
                      <b>Response from {p.name}</b>
                      <p>{review.reply}</p>
                    </div>
                  )}
                  <div className="feed-author">
                    <span className="feed-initial" aria-hidden="true">
                      {name[0].toUpperCase()}
                    </span>
                    <span>{name}</span>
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
