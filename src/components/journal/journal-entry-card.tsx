import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import type { JournalEntryData } from "@/lib/queries/journal";

function StarRow({ rating }: { rating: number | null }) {
  if (rating == null) return null;
  const filled = Math.round(rating / 2);
  return (
    // the numeric rating is the accessible value; the stars are its picture
    <div className="flex gap-0.5 text-amber-500" role="img" aria-label={`${filled} out of 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          aria-hidden="true"
          className={i < filled ? "size-3.5 fill-current" : "size-3.5 text-muted-foreground/30"}
        />
      ))}
    </div>
  );
}

export function JournalEntryCard({ entry }: { entry: JournalEntryData }) {
  const date = new Date(entry.visit?.visitedAt ?? entry.createdAt);

  return (
    <div
      className="brand-card group flex gap-4 p-4 shadow-[var(--elev-1)]"
      style={{ "--brand-card-border": "color-mix(in oklch, var(--journal-accent) 20%, transparent)" } as React.CSSProperties}
    >
      <div className="media media-1x1 media-zoom size-20 shrink-0 sm:size-24">
        {entry.restaurant?.heroPhotoUrl && (
          <Image src={entry.restaurant.heroPhotoUrl} alt={entry.restaurant.name} fill className="object-cover" />
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="meta text-[var(--journal-accent)]">
          {date.toLocaleDateString("en-US", { month: "long", day: "numeric" })}
        </p>
        {entry.restaurant ? (
          <Link
            href={`/restaurant/${encodeURIComponent(entry.restaurant.id)}`}
            className="u-link font-serif text-lg font-semibold"
            style={{ "--brand-accent": "var(--journal-accent)" } as React.CSSProperties}
          >
            {entry.restaurant.name}
          </Link>
        ) : (
          <p className="font-serif text-lg font-semibold">{entry.title}</p>
        )}
        <StarRow rating={entry.overallRating} />
        {entry.visit?.companions && entry.visit.companions.length > 0 && (
          <p className="text-xs italic text-muted-foreground">With {entry.visit.companions.join(", ")}</p>
        )}
        {entry.body && <p className="text-sm text-foreground/80">{entry.body}</p>}
        {entry.visit?.costTotal != null && (
          <p className="meta-md text-xs text-muted-foreground">Total: ${entry.visit.costTotal.toFixed(0)}</p>
        )}
      </div>
    </div>
  );
}
