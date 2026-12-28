import Link from "next/link";
import { requireDiner } from "@/lib/auth";
import type { Review } from "@/lib/types";

type Row = Review & { restaurants: { name: string } | null };

export default async function MyReviewsPage() {
  const { supabase, user } = await requireDiner("/my-reviews");
  const { data } = await supabase
    .from("reviews")
    .select("id,restaurant_id,user_id,author_name,rating,body,reply,created_at, restaurants(name)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  const reviews = (data ?? []) as unknown as Row[];

  return (
    <>
      <div className="sectionhead">
        <div>
          <span className="label">YOUR FOOD JOURNAL</span>
          <h2>My reviews</h2>
        </div>
      </div>
      {reviews.length ? (
        reviews.map((r) => (
          <article className="post" key={r.id}>
            <span className="label">
              <Link href={`/restaurants/${r.restaurant_id}`}>{r.restaurants?.name}</Link> · ★ {Number(r.rating).toFixed(1)}
            </span>
            <h3>{r.author_name}</h3>
            <p>{r.body}</p>
            {r.reply && (
              <div className="notice">
                <strong>Restaurant response</strong>
                <br />
                {r.reply}
              </div>
            )}
          </article>
        ))
      ) : (
        <div className="empty">Your reviews will appear here after your next meal.</div>
      )}
    </>
  );
}
