"use client";

import { useEffect, useState } from "react";
import { pktDate } from "@/lib/format";
import type { Review } from "@/lib/types";

type Sort = "recent" | "highest" | "lowest";
const SORT_KEY = "esr-review-sort";

export function ReviewsSection({ reviews }: { reviews: Review[] }) {
  const [sort, setSort] = useState<Sort>("recent");
  useEffect(() => {
    const saved = localStorage.getItem(SORT_KEY) as Sort | null;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved === "highest" || saved === "lowest") setSort(saved);
  }, []);

  const count = reviews.length;
  const average = count ? (reviews.reduce((s, r) => s + Number(r.rating), 0) / count).toFixed(1) : "—";
  const sorted = [...reviews].sort((a, b) => {
    const diff = Number(b.rating) - Number(a.rating);
    const recent = Date.parse(b.created_at) - Date.parse(a.created_at);
    return (sort === "highest" ? diff : sort === "lowest" ? -diff : 0) || recent;
  });

  return (
    <section className="restaurant-reviews" aria-label="Diner reviews">
      <div className="review-summary">
        <div>
          <h2>Diner reviews</h2>
          <p>
            {count} {count === 1 ? "review" : "reviews"}
          </p>
        </div>
        {count > 0 && (
          <div className="review-average">
            <strong>★ {average}</strong>
            <span> / 5 overall</span>
          </div>
        )}
      </div>
      {count ? (
        <>
          <label className="review-sort">
            Sort by{" "}
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as Sort);
                localStorage.setItem(SORT_KEY, e.target.value);
              }}
            >
              <option value="recent">Most recent</option>
              <option value="highest">Highest rated</option>
              <option value="lowest">Lowest rated</option>
            </select>
          </label>
          <div className="review-list">
            {sorted.map((r) => (
              <ReviewCard key={r.id} review={r} />
            ))}
          </div>
        </>
      ) : (
        <p className="review-empty">Be the first to share your experience after dining here.</p>
      )}
    </section>
  );
}

export function ReviewCard({ review }: { review: Review }) {
  const name = review.author_name || "Diner";
  return (
    <article className="restaurant-review">
      <header className="review-person">
        <span className="review-avatar" aria-hidden="true">
          {name.slice(0, 1).toUpperCase()}
        </span>
        <div>
          <h3>{name}</h3>
          <time>{pktDate(review.created_at)}</time>
        </div>
        <span className="review-score" aria-label={`${review.rating} out of 5`}>
          ★ {Number(review.rating).toFixed(1)}
        </span>
      </header>
      <p className="review-text">{review.body}</p>
      {review.reply && (
        <div className="review-reply">
          <strong>Restaurant response</strong>
          <p>{review.reply}</p>
        </div>
      )}
    </article>
  );
}
