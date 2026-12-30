import { Photo } from "@/components/Photo";
import Link from "next/link";
import type { Offer, Restaurant, Review } from "@/lib/types";
import { ActivityRail, DiscoveryRail } from "./FeedRails";

export function FoodieFeed({
  reviews,
  restaurants,
  offers,
  savedIds,
  single = false,
}: {
  reviews: Review[];
  restaurants: Restaurant[];
  offers: Offer[];
  savedIds: string[];
  single?: boolean;
}) {
  const place = (id: string) => restaurants.find((r) => r.id === id);
  const visible = reviews.filter((r) => place(r.restaurant_id));

  return (
    <div className="feed-layout">
      <ActivityRail restaurants={restaurants} />
      <section className="foodie-feed">
        <div className="feed-title">
          <h1>Foodie Feed</h1>
          {single && <Link href="/feed">View all posts →</Link>}
        </div>
        <div className="feed-grid">
          {visible.length ? (
            visible.map((review, index) => {
              const p = place(review.restaurant_id)!;
              return (
                <article className="feed-review" key={review.id}>
                  <div className="feed-credit">
                    <strong>{review.author_name?.trim() || "Diner"}</strong>
                    <Link className="feed-location" href={`/restaurants/${p.id}`}>
                      {p.name}
                    </Link>
                  </div>
                  <Link className="feed-photo" href={`/feed/${review.id}`}>
                    {p.images[0] && <Photo src={p.images[0]} alt={`Food at ${p.name}`} width={1220} height={915} sizes="(max-width: 640px) 100vw, 610px" quality={70} loading={index === 0 ? "eager" : "lazy"} />}
                    <span className="feed-rating">★ {Number(review.rating).toFixed(1)}</span>
                  </Link>
                  {review.body?.trim() && <p className="feed-comment">{review.body}</p>}
                  {review.reply && (
                    <details className="feed-reply" style={{ padding: "0 15px 15px" }}>
                      <summary>Restaurant response</summary>
                      <p>{review.reply}</p>
                    </details>
                  )}
                </article>
              );
            })
          ) : (
            <p className="empty">{single ? "This post isn’t available." : "No reviews yet."}</p>
          )}
        </div>
      </section>
      <DiscoveryRail restaurants={restaurants} offers={offers} savedIds={savedIds} />
    </div>
  );
}
