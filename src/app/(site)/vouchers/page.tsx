import Link from "next/link";
import { ShowVoucher } from "@/components/ShowVoucher";
import { requireDiner } from "@/lib/auth";
import { money, STATUS_LABEL, voucherStatus } from "@/lib/format";
import type { Voucher } from "@/lib/types";

type Row = Voucher & { restaurants: { name: string } | null };

export default async function VouchersPage() {
  const { supabase, user } = await requireDiner("/vouchers");
  const { data } = await supabase
    .from("vouchers")
    .select("*, restaurants(name)")
    .eq("user_id", user.id)
    .order("issued_at", { ascending: false });
  const vouchers = (data ?? []) as Row[];
  // eslint-disable-next-line react-hooks/purity -- request-time render; expiry is evaluated per request.
  const now = Date.now();

  return (
    <>
      <div className="sectionhead">
        <div>
          <span className="label">YOUR DINING SAVINGS</span>
          <h2>My discounts &amp; vouchers</h2>
        </div>
      </div>
      {vouchers.length ? (
        vouchers.map((v) => {
          const status = voucherStatus(v, now);
          const name = v.restaurants?.name || "Restaurant";
          return (
            <div className="panel" key={v.id}>
              <span className="label">
                {name} · {v.discount_percent}% OFF
              </span>
              <h2>{STATUS_LABEL[status]}</h2>
              {status === "awaiting" ? (
                <>
                  <div className="code">{v.code}</div>
                  <p>Show this code to the restaurant team to apply your discount. It’s valid for one hour after you claim it.</p>
                  <ShowVoucher code={v.code} restaurant={name} discount={v.discount_percent} />{" "}
                </>
              ) : (
                <p>Review submitted · {status === "verified" ? "Discount applied" : "Offer no longer available"}</p>
              )}{" "}
              <Link className="outline" href={`/restaurants/${v.restaurant_id}`}>
                View restaurant
              </Link>
              {v.saving != null && v.bill_amount != null && (
                <p>
                  Bill {money(v.bill_amount)} · You saved {money(v.saving)} · Paid {money(v.bill_amount - v.saving)}
                </p>
              )}
            </div>
          );
        })
      ) : (
        <div className="empty">
          Your next great meal is waiting. <Link href="/">Explore restaurants →</Link>
        </div>
      )}
    </>
  );
}
