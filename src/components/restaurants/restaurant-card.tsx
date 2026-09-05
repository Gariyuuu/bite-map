import Image from "next/image";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ConsensusBadge } from "./consensus-badge";
import { QuickActions } from "./quick-actions";
import { distanceLabel } from "@/lib/geo";
import { getMarkerStatus, MARKER_STATUS_META } from "@/lib/restaurant-status";
import type { RestaurantCard as RestaurantCardData } from "@/types/ui";

export function RestaurantCard({ restaurant }: { restaurant: RestaurantCardData }) {
  const statusId = getMarkerStatus(restaurant);
  const statusMeta = MARKER_STATUS_META[statusId];
  const StatusIcon = statusMeta.icon;

  return (
    <Card className="brand-card ring-0 brand-card-interactive group gap-0 overflow-hidden py-0">
      <Link href={`/restaurant/${encodeURIComponent(restaurant.id)}`} className="block">
        {/* 3:2 is the brand's card ratio — a reserved box, so a slow photo
            never shifts the row it sits in. */}
        <div className="media media-3x2 media-zoom rounded-none">
          {restaurant.heroPhotoUrl ? (
            <Image
              src={restaurant.heroPhotoUrl}
              alt={restaurant.name}
              fill
              sizes="(max-width: 768px) 100vw, 33vw"
              className="object-cover"
            />
          ) : (
            <div className="meta media-fill flex items-center justify-center text-muted-foreground">
              No photo yet
            </div>
          )}
          <div className="meta absolute top-2 left-2 z-10 flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-white backdrop-blur">
            <StatusIcon className={`size-3 ${statusMeta.className}`} aria-hidden="true" />
            {statusMeta.label}
          </div>
          {restaurant.consensusScore != null && (
            <div className="absolute top-2 right-2 z-10">
              <ConsensusBadge score={restaurant.consensusScore} confidence={restaurant.consensusConfidence} size="sm" />
            </div>
          )}
        </div>
      </Link>

      <div className="flex flex-col gap-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/restaurant/${encodeURIComponent(restaurant.id)}`} className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate font-semibold leading-tight">{restaurant.name}</h3>
              {restaurant.isFabricated && (
                <Badge variant="outline" className="shrink-0 px-1.5 py-0 text-[10px] font-normal text-muted-foreground">
                  Demo
                </Badge>
              )}
            </div>
            <p className="meta mt-1 truncate text-muted-foreground">
              {restaurant.cuisines.slice(0, 2).join(" • ")}
              {restaurant.priceLevel ? ` • ${restaurant.priceLevel}` : ""}
            </p>
          </Link>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5 truncate">
            <MapPin className="size-3 shrink-0" aria-hidden="true" />
            {restaurant.neighborhood ?? restaurant.city ?? "Nearby"}
          </span>
          {restaurant.distanceMiles != null && (
            <span className="tnum shrink-0">{distanceLabel(restaurant.distanceMiles)}</span>
          )}
        </div>

        {restaurant.dishes[0] && (
          <Badge variant="secondary" className="w-fit text-[11px] font-normal">
            Try: {restaurant.dishes[0].name}
          </Badge>
        )}

        <div className="pt-1">
          <QuickActions
            restaurantId={restaurant.id}
            restaurantName={restaurant.name}
            cuisines={restaurant.cuisines}
            status={restaurant.status}
            size="sm"
          />
        </div>
      </div>
    </Card>
  );
}
