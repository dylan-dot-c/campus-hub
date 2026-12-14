"use client";

import { HouseIcon, UserCircleIcon, UserIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRef } from "react";
import SignOutButton from "@/components/SignOutButton";
import { buttonVariants } from "@/components/ui/button";

export function AccountMenu({
  userId,
  profileUrl,
}: {
  userId: string;
  profileUrl: string | null;
}) {
  const disclosure = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);

  function close() {
    if (disclosure.current) disclosure.current.open = false;
  }

  return (
    <details
      ref={disclosure}
      className="relative"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !disclosure.current?.open) return;
        close();
        trigger.current?.focus();
      }}
    >
      <summary
        ref={trigger}
        aria-label="Profile menu"
        className={buttonVariants({
          variant: "outline",
          size: "icon",
          className:
            "cursor-pointer list-none text-brand [&::-webkit-details-marker]:hidden",
        })}
      >
        {profileUrl ? (
          <img
            src={profileUrl}
            alt=""
            aria-hidden="true"
            className="size-5 rounded-full object-contain"
          />
        ) : (
          <UserCircleIcon aria-hidden="true" weight="fill" className="size-5" />
        )}
      </summary>
      <nav
        aria-label="Profile menu"
        className="absolute right-0 z-30 mt-2 grid w-40 gap-1 rounded-lg border bg-card p-2 shadow-sm"
      >
        <Link
          href="/feed"
          onClick={close}
          className={buttonVariants({
            variant: "ghost",
            className: "justify-start",
          })}
        >
          <HouseIcon aria-hidden="true" />
          Feed
        </Link>
        <Link
          href={`/profile/${userId}`}
          onClick={close}
          className={buttonVariants({
            variant: "ghost",
            className: "justify-start",
          })}
        >
          <UserIcon aria-hidden="true" />
          Profile
        </Link>
        <SignOutButton />
      </nav>
    </details>
  );
}
