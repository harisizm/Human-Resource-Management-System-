"use client";

import { Activity, CalendarClock, LayoutDashboard, LogOut, Sparkles, Target, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions";
import type { Role } from "@/lib/types";
import { Avatar } from "./avatar";

const LINKS = {
  hr: [
    { href: "/hr", label: "Overview", Icon: LayoutDashboard },
    { href: "/hr/live", label: "Live", Icon: Activity },
    { href: "/hr/standards", label: "Standards", Icon: Target },
    { href: "/hr/people", label: "People", Icon: Users },
    { href: "/hr/cycles", label: "Cycles", Icon: CalendarClock },
  ],
  manager: [{ href: "/team", label: "My team", Icon: Users }],
  employee: [{ href: "/me", label: "My year", Icon: Sparkles }],
};

export function Nav({ name, jobTitle, role }: { name: string; jobTitle: string; role: Role }) {
  const pathname = usePathname();
  const links = LINKS[role];
  // A review or a team member's page belongs to the first link.
  const active = Math.max(0, links.findIndex((link) => link.href === pathname));

  return (
    <>
      <header className="flex items-center justify-between bg-brand px-4 py-2 text-white lg:fixed lg:inset-y-4 lg:left-4 lg:w-56 lg:flex-col lg:items-stretch lg:justify-start lg:rounded-3xl lg:p-4">
        <Link href="/" className="flex min-h-11 items-center px-2 font-display text-2xl font-bold tracking-tight lg:mb-6">
          HR-ish
        </Link>

        {/* On a phone the menu is a bar at the bottom, within reach of a thumb. */}
        <nav className="fixed inset-x-0 bottom-0 z-20 flex bg-brand p-2 lg:relative lg:flex-col lg:p-0">
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-0 hidden h-12 rounded-xl bg-lime transition-transform duration-500 ease-spring lg:block"
            style={{ transform: `translateY(${active * 3}rem)` }}
          />
          {links.map(({ href, label, Icon }, i) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className={`relative flex h-14 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-sm font-semibold transition-colors duration-300 lg:h-12 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-base ${
                i === active ? "bg-lime text-brand lg:bg-transparent" : "text-white/80 hover:text-white"
              }`}
            >
              <Icon size={20} aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3 lg:mt-auto">
          <Avatar name={name} />
          <div className="hidden min-w-0 flex-1 text-sm lg:block">
            <p className="truncate font-semibold">{name}</p>
            <p className="truncate text-white/80">{jobTitle}</p>
          </div>
          <form action={logout}>
            <button aria-label="Sign out" title="Sign out" className="grid size-11 place-items-center rounded-xl transition hover:bg-white/15 active:scale-90">
              <LogOut size={20} aria-hidden="true" />
            </button>
          </form>
        </div>
      </header>
    </>
  );
}
