import type { LucideIcon } from "lucide-react";
import { RestaurantCard } from "./restaurant-card";
import type { RestaurantCard as RestaurantCardData } from "@/types/ui";

export function SectionRow({
  title,
  icon: Icon,
  restaurants,
}: {
  title: string;
  /** Lucide only — section headings never use emoji as an icon. */
  icon?: LucideIcon;
  restaurants: RestaurantCardData[];
}) {
  if (restaurants.length === 0) return null;

  return (
    <section className="space-y-2">
      <h2 className="meta flex items-center gap-1.5 px-1 text-muted-foreground">
        {Icon && <Icon className="size-3.5 text-accent" strokeWidth={2} aria-hidden="true" />}
        {title}
      </h2>
      <div className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {restaurants.map((r) => (
          <div key={r.id} className="w-64 shrink-0 snap-start">
            <RestaurantCard restaurant={r} />
          </div>
        ))}
      </div>
    </section>
  );
}
