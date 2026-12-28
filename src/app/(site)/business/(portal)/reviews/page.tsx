import { ReplyButton } from "@/components/ReplyButton";
import { ReviewCard } from "@/components/ReviewsSection";
import { SectionHead } from "@/components/SectionHead";
import { requireStaff } from "@/lib/auth";
import type { Review } from "@/lib/types";

export default async function ReviewsPage() {
  const { supabase, restaurant } = await requireStaff();
  const { data } = await supabase
    .from("reviews")
    .select("id,restaurant_id,user_id,author_name,rating,body,reply,created_at")
    .eq("restaurant_id", restaurant.id)
    .order("created_at", { ascending: false });
  const reviews = (data ?? []) as Review[];

  return (
    <>
      <SectionHead kicker="LISTEN TO YOUR DINERS" title="Reviews & responses" />
      {reviews.length ? (
        <div className="review-list">
          {reviews.map((r) => (
            <div key={r.id}>
              <ReviewCard review={r} />
              <div className="subnav" style={{ margin: "10px 0 0" }}>
                <ReplyButton id={r.id} name={r.author_name} reply={r.reply} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty">Reviews appear here after diners complete the discount flow.</div>
      )}
    </>
  );
}
