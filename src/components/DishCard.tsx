import { Photo } from "@/components/Photo";
import { money } from "@/lib/format";
import type { MenuItem } from "@/lib/types";

export function DishCard({ dish }: { dish: MenuItem }) {
  return (
    <article className="panel">
      {dish.photo_url && <Photo src={dish.photo_url} alt="" width={800} height={360} sizes="(max-width: 750px) 92vw, 420px" quality={70} className="dish-thumb" />}
      <span className="label">{dish.category}</span>
      <h3>
        {dish.name} · {money(dish.price)}
      </h3>
      {dish.description && <p>{dish.description}</p>}
    </article>
  );
}
