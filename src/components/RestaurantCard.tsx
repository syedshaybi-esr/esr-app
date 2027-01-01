import { Photo } from "@/components/Photo";
import Link from "next/link";
import { fallbackImage, placeLabel } from "@/lib/format";
import type { Offer, Restaurant } from "@/lib/types";
import { SaveButton } from "./SaveButton";

export function RestaurantCard({ r, offer, saved }: { r: Restaurant; offer?: Offer; saved: boolean }) {
  return (
    <article className="card">
      <div className="pic">
        <Photo src={r.images[0] || fallbackImage(r)} alt="" width={760} height={370} sizes="(max-width: 750px) 92vw, 400px" quality={70} />
        {offer && <span className="badge">{offer.discount_percent}% OFF · DINE-IN</span>}
      </div>
      <div className="cardcontent">
        <h3>
          {/* Stretched over the whole card, so the card itself is the link. */}
          <Link href={`/restaurants/${r.id}`} className="card-link">
            {r.name}
          </Link>
        </h3>
        <p className="meta">{[r.categories.join(", "), placeLabel(r)].filter(Boolean).join(" · ")}</p>
      </div>
      <SaveButton restaurantId={r.id} initialSaved={saved} />
    </article>
  );
}
