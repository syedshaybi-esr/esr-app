import { money } from "@/lib/format";
import type { MenuItem } from "@/lib/types";

export function DishCard({ dish }: { dish: MenuItem }) {
  return (
    <article className="panel">
      {dish.photo_url && <img src={dish.photo_url} alt="" loading="lazy" className="dish-thumb" />}
      <span className="label">{dish.category}</span>
      <h3>
        {dish.name} · {money(dish.price)}
      </h3>
      {dish.description && <p>{dish.description}</p>}
    </article>
  );
}
