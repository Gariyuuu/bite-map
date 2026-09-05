import Link from "next/link";
import { Sparkles, Map as MapIcon, Heart, BookHeart, ArrowRight } from "lucide-react";
import { getCurrentUserId, getCurrentUserProfile } from "@/lib/auth";
import { getNearbyRestaurants } from "@/lib/queries/restaurants";
import { getJournalEntries } from "@/lib/queries/journal";
import { getProfileStats } from "@/lib/queries/stats";
import { DEFAULT_LOCATION } from "@/lib/neighborhoods";
import { DATABASE_ENABLED } from "@/db";
import { SectionRow } from "@/components/restaurants/section-row";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { IntroSplash } from "@/components/shared/intro-splash";

export default async function DashboardPage() {
  const userId = await getCurrentUserId();
  const [profile, nearby, entries, stats] = await Promise.all([
    getCurrentUserProfile(),
    getNearbyRestaurants({
      latitude: DEFAULT_LOCATION.latitude,
      longitude: DEFAULT_LOCATION.longitude,
      radiusMiles: 8,
      userId,
      limit: 12,
    }),
    getJournalEntries(userId),
    getProfileStats(userId),
  ]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const recentEntry = entries[0];
  const trending = [...nearby].sort((a, b) => (b.trendingScore ?? 0) - (a.trendingScore ?? 0)).slice(0, 6);

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-4">
      <IntroSplash />
      <header className="brand-rise">
        <p className="meta text-accent">
          <span className="status-dot mr-2 align-middle" aria-hidden="true" />
          Bite Map
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.02em] md:text-4xl">
          {greeting}
          {profile?.displayName ? `, ${profile.displayName}` : ""}.
        </h1>
        <p className="mt-1.5 max-w-[58ch] text-lg text-muted-foreground">Where are we eating next?</p>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(
          [
            ["Visited", stats.restaurantsVisited],
            ["Cuisines", stats.cuisinesTried],
            ["Cities", stats.cities],
            ["Avg Rating", stats.averageRating ?? "—"],
          ] as const
        ).map(([label, value], i) => (
          <Card
            key={label}
            className="brand-card ring-0 brand-rise p-4 text-center"
            style={{ "--i": i } as React.CSSProperties}
          >
            <p className="tnum text-3xl font-semibold tracking-[-0.02em]">{value}</p>
            <p className="meta mt-1 text-muted-foreground">{label}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Link href="/ai-guide" className="group block">
          <Card className="brand-card ring-0 brand-card-interactive flex h-full flex-col justify-between gap-3 p-4">
            <Sparkles className="size-5 text-accent" aria-hidden="true" />
            <div>
              <p className="flex items-center gap-1.5 font-medium">
                Tonight&apos;s YUU Pick
                <ArrowRight
                  className="size-3.5 text-muted-foreground transition-transform duration-[var(--brand-dur-base)] ease-[var(--brand-ease-out)] group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                  aria-hidden="true"
                />
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">Ask YUU where to eat tonight.</p>
            </div>
          </Card>
        </Link>
        <Link href="/map" className="group block">
          <Card className="brand-card ring-0 brand-card-interactive flex h-full flex-col justify-between gap-3 p-4">
            <MapIcon className="size-5 text-accent" aria-hidden="true" />
            <div>
              <p className="flex items-center gap-1.5 font-medium">
                Explore the Map
                <ArrowRight
                  className="size-3.5 text-muted-foreground transition-transform duration-[var(--brand-dur-base)] ease-[var(--brand-ease-out)] group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                  aria-hidden="true"
                />
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">See everywhere you&apos;ve been and haven&apos;t.</p>
            </div>
          </Card>
        </Link>
        <Link href="/shared" className="group block">
          <Card className="brand-card ring-0 brand-card-interactive flex h-full flex-col justify-between gap-3 p-4">
            <Heart className="size-5 text-accent" aria-hidden="true" />
            <div>
              <p className="flex items-center gap-1.5 font-medium">
                Our Food Map
                <ArrowRight
                  className="size-3.5 text-muted-foreground transition-transform duration-[var(--brand-dur-base)] ease-[var(--brand-ease-out)] group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                  aria-hidden="true"
                />
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">Shared wishlist and stats with your partner.</p>
            </div>
          </Card>
        </Link>
      </div>

      {!DATABASE_ENABLED && (
        <Card className="brand-card ring-0 border-dashed p-4 text-sm text-muted-foreground">
          You&apos;re running Bite Map with mock data only. Add DATABASE_URL to unlock saved visits, journals, and
          collections — see .env.example.
        </Card>
      )}

      {recentEntry && (
        <Link href="/journal" className="group block">
          <Card className="brand-card ring-0 brand-card-interactive flex flex-row items-center gap-3 p-4">
            <BookHeart className="size-5 shrink-0 text-[var(--journal-accent)]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="meta text-muted-foreground">Recent meal</p>
              <p className="mt-0.5 truncate font-medium">{recentEntry.restaurant?.name ?? recentEntry.title}</p>
            </div>
            <ArrowRight
              className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform duration-[var(--brand-dur-base)] ease-[var(--brand-ease-out)] group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
              aria-hidden="true"
            />
          </Card>
        </Link>
      )}

      <SectionRow title="Trending Near You" restaurants={trending} />

      <div className="flex justify-center pt-2">
        <Button render={<Link href="/discover" />} nativeButton={false} variant="outline">
          See everything nearby
        </Button>
      </div>
    </div>
  );
}
