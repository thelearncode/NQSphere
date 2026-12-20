"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { LogOut, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** The photo (initials for now) at the top right, with who is logged in and Log out. */
export function AvatarMenu({
  initials,
  name,
  email,
  roles,
  adminMode = false,
}: {
  initials: string;
  name: string;
  email: string | null;
  roles: string[];
  /** Admin mode of a person who is also Coordinator: a ring in the accent colour around the photo. */
  adminMode?: boolean;
}) {
  const [loggingOut, setLoggingOut] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  // The server logs out (app/auth/logout/route.ts) and answers with the login page, loaded from scratch.
  function logOut() {
    setLoggingOut(true);
    form.current?.requestSubmit();
  }

  return (
    <>
      <form ref={form} method="post" action="/auth/logout" className="hidden" />
      <DropdownMenu>
        <DropdownMenuTrigger
          className={cn(
            "flex size-[34px] items-center justify-center rounded-full bg-[#EDECE7] text-[13px] text-nq-ink outline-none focus-visible:ring-2 focus-visible:ring-nq-acc",
            adminMode && "bg-nq-accbg text-nq-acc ring-2 ring-nq-acc ring-offset-2 ring-offset-white",
          )}
          aria-label="Your account"
        >
          {initials}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="font-normal">
            <p className="font-medium">{name}</p>
            {email && <p className="truncate text-xs text-muted-foreground">{email}</p>}
            {roles.length > 0 && <p className="mt-1 text-xs text-muted-foreground">{roles.join(", ")}</p>}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href="/profile">
              <UserRound />
              My profile
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={logOut} disabled={loggingOut}>
            <LogOut />
            {loggingOut ? "Logging out..." : "Log out"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
