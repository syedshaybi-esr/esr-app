import { Photo } from "@/components/Photo";
import Link from "next/link";
import { fallbackImage, money, placeLabel } from "@/lib/format";
import type { Offer, Restaurant } from "@/lib/types";
import { SaveButton } from "./SaveButton";

export function RestaurantCard({ r, offer, saved }: { r: Restaurant; offer?: Offer; saved: boolean }) {
  return (
    <article className="card">
      <div className="pic">
        <Link href={`/restaurants/${r.id}`}>
          <Photo src={r.images[0] || fallbackImage(r)} alt={r.name} width={760} height={370} sizes="(max-width: 750px) 92vw, 400px" quality={70} />
        </Link>
        <SaveButton restaurantId={r.id} initialSaved={saved} />
        {offer && <span className="badge">{offer.discount_percent}% OFF · DINE-IN</span>}
      </div>
      <div className="cardcontent">
        <h3>
          <Link href={`/restaurants/${r.id}`}>{r.name}</Link>
        </h3>
        <p className="meta">
          {[r.categories.join(", "), placeLabel(r)].filter(Boolean).join(" · ")}
        </p>
        <div className="offer">
          <span>
            {r.price_per_person
              ? `Approx. ${money(r.price_per_person)} / person`
              : offer
                ? `${offer.discount_percent}% off with your ESR code`
                : "No ESR discount yet"}
          </span>
          <Link href={`/restaurants/${r.id}`}>Explore ↗</Link>
        </div>
      </div>
    </article>
  );
}
