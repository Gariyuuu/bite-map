"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "./nav-items";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const pathname = usePathname();
  const items = NAV_ITEMS.filter((i) => i.mobile);

  return (
    /* the bottom offset clears the home indicator on gesture-nav phones */
    <nav
      aria-label="Primary"
      className="glass-panel fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex items-stretch justify-around rounded-2xl py-1.5 shadow-lg md:hidden"
    >
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "pressable relative flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[11px] font-medium",
              active ? "text-accent" : "text-muted-foreground"
            )}
          >
            {/* the active tab is marked by a rail, not by colour alone */}
            <span
              aria-hidden="true"
              className={cn(
                "absolute -top-0.5 h-[2px] w-7 rounded-full bg-accent transition-[opacity,transform] duration-[var(--brand-dur-base)] ease-[var(--brand-ease-out)] motion-reduce:transition-none",
                active ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
              )}
            />
            <item.icon className="size-5" aria-hidden="true" />
            {item.label === "Photo Journal" ? "Photos" : item.label}
          </Link>
        );
      })}
    </nav>
  );
}
