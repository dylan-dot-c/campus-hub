"use client";

import { HouseIcon, UserIcon, UsersIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function AppNavigation({ userId }: { userId: string }) {
  const pathname = usePathname();
  const items = [
    { href: "/feed", label: "Feed", icon: HouseIcon },
    { href: `/profile/${userId}`, label: "Profile", icon: UserIcon },
    { href: "/students", label: "Students", icon: UsersIcon },
  ];

  return (
    <nav
      aria-label="Campus navigation"
      className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 gap-2 border-t bg-card px-4 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] md:sticky md:top-5 md:grid-cols-1 md:rounded-lg md:border md:p-2"
    >
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || (label === "Profile" && pathname.startsWith("/profile/"));

        return (
          <Link
            key={href}
            href={href}
            aria-current={
              pathname === href ? "page" : active ? "location" : undefined
            }
            className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold focus-visible:ring-2 focus-visible:ring-ring md:flex-row md:justify-start md:gap-3 md:text-sm ${
              active
                ? "bg-success text-success-foreground"
                : "text-secondary hover:bg-accent"
            }`}
          >
            <Icon
              aria-hidden="true"
              className="size-5"
              weight={active ? "fill" : "regular"}
            />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
