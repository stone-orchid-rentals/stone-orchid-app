"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const LOGO_URL =
  "https://images.squarespace-cdn.com/content/v1/67180d349302aa03f9d86b36/462ba248-8b88-45c7-9242-edfdde006d88/Stone_Orchid_Header_Logo_480.png?format=100w";

type IconName =
  | "dashboard"
  | "bookings"
  | "proposals"
  | "inventory"
  | "calendar"
  | "clients"
  | "deliveries"
  | "reports"
  | "expenses"
  | "reminders"
  | "bank"
  | "settings"
  | "partner"
  | "newBooking"
  | "more"
  | "health";

const ICON_PATHS: Record<IconName, string> = {
  dashboard: "M4 13h6V4H4v9zm0 7h6v-5H4v5zm10 0h6V11h-6v9zm0-16v5h6V4h-6z",
  bookings: "M8 4v2M16 4v2M4 9h16M6 6h12a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2z",
  proposals: "M9 12h6M9 16h4M8 4h8a2 2 0 012 2v14l-4-2-2 2-2-2-4 2V6a2 2 0 012-2z",
  inventory: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
  calendar: "M8 4v2M16 4v2M4 9h16M5 6h14a1 1 0 011 1v12a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1z",
  clients: "M17 20a4 4 0 00-10 0M12 13a4 4 0 100-8 4 4 0 000 8zM21 20a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75",
  deliveries: "M3 7h10v8H3V7zM13 10h4l3 3v2h-7v-5zM6 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM16.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z",
  reports: "M4 20V10m6 10V4m6 16v-7",
  expenses: "M12 2v2m0 16v2M5 7h11a3 3 0 010 6H8a3 3 0 000 6h11",
  reminders: "M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9",
  bank: "M3 10l9-6 9 6M5 10v9M19 10v9M9 10v9M15 10v9M3 21h18",
  settings:
    "M10.3 3.3a1 1 0 011.4 0l.6.6a1 1 0 00.9.3l.8-.2a1 1 0 011.2.7l.2.8a1 1 0 00.6.7l.8.3a1 1 0 01.5 1.4l-.4.7a1 1 0 000 .9l.4.7a1 1 0 01-.5 1.4l-.8.3a1 1 0 00-.6.7l-.2.8a1 1 0 01-1.2.7l-.8-.2a1 1 0 00-.9.3l-.6.6a1 1 0 01-1.4 0l-.6-.6a1 1 0 00-.9-.3l-.8.2a1 1 0 01-1.2-.7l-.2-.8a1 1 0 00-.6-.7l-.8-.3a1 1 0 01-.5-1.4l.4-.7a1 1 0 000-.9l-.4-.7a1 1 0 01.5-1.4l.8-.3a1 1 0 00.6-.7l.2-.8a1 1 0 011.2-.7l.8.2a1 1 0 00.9-.3l.6-.6zM12 15a3 3 0 100-6 3 3 0 000 6z",
  partner: "M12 3c-2.5 2-4 4-4 6.5a4 4 0 008 0C16 7 14.5 5 12 3zM12 14v7M8 18c0-2.2 1.8-4 4-4s4 1.8 4 4",
  newBooking: "M12 4v16m-8-8h16",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  health: "M22 12h-4l-3 9L9 3l-3 9H2",
};

function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.75}>
      <path d={ICON_PATHS[name]} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const PRIMARY_LINKS: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/bookings", label: "Bookings", icon: "bookings" },
  { href: "/proposals", label: "Proposals", icon: "proposals" },
  { href: "/inventory", label: "Inventory", icon: "inventory" },
  { href: "/calendar", label: "Calendar", icon: "calendar" },
  { href: "/clients", label: "Clients", icon: "clients" },
];

const MORE_LINKS: { href: string; label: string; icon: IconName }[] = [
  { href: "/partner", label: "G&G Corner", icon: "partner" },
  { href: "/deliveries", label: "Deliveries", icon: "deliveries" },
  { href: "/reports/items", label: "Reports", icon: "reports" },
  { href: "/expenses", label: "Expenses", icon: "expenses" },
  { href: "/reminders", label: "Reminders", icon: "reminders" },
  { href: "/bank", label: "Bank", icon: "bank" },
  { href: "/settings/contract-template", label: "Settings", icon: "settings" },
  { href: "/settings/health", label: "System health", icon: "health" },
];

const ALL_LINKS = [...PRIMARY_LINKS, ...MORE_LINKS];

function isActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Shared top nav for staff (internal) pages — brand accents, not the full client-facing treatment. */
export function StaffNav() {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <header className="app-gradient-plum sticky top-0 z-20 shadow-[0_4px_20px_-8px_rgba(54,23,34,0.5)]">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-6 py-3">
        <Link href="/" className="mr-2 flex shrink-0 items-center gap-2.5">
          <img
            src={LOGO_URL}
            alt="Stone Orchid Rentals"
            className="h-9 w-9 rounded-full object-cover ring-2 ring-brand-gold-light/60"
          />
          <span className="font-brand-heading text-lg font-semibold tracking-wide text-white">
            Stone Orchid
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 md:flex">
          {PRIMARY_LINKS.map((l) => {
            const active = isActive(pathname, l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/8 hover:text-white"
                }`}
              >
                <Icon name={l.icon} className="h-4 w-4" />
                {l.label}
              </Link>
            );
          })}

          <div className="relative" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                MORE_LINKS.some((l) => isActive(pathname, l.href)) || moreOpen
                  ? "bg-white/15 text-white"
                  : "text-white/70 hover:bg-white/8 hover:text-white"
              }`}
            >
              <Icon name="more" className="h-4 w-4" />
              More
            </button>
            {moreOpen && (
              <div className="absolute left-0 top-full mt-2 w-48 overflow-hidden rounded-xl border border-brand-plum/10 bg-white py-1.5 shadow-[0_20px_40px_-16px_rgba(54,23,34,0.4)]">
                {MORE_LINKS.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setMoreOpen(false)}
                    className={`flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors ${
                      isActive(pathname, l.href)
                        ? "bg-brand-blush font-medium text-brand-plum"
                        : "text-brand-plum/70 hover:bg-brand-blush/60 hover:text-brand-plum"
                    }`}
                  >
                    <Icon name={l.icon} className="h-4 w-4" />
                    {l.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        <Link
          href="/book"
          className="ml-auto hidden items-center gap-1.5 rounded-full bg-brand-gold px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-brand-gold-light hover:shadow-md md:flex"
        >
          <Icon name="newBooking" className="h-4 w-4" />
          New booking
        </Link>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg text-white md:hidden"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2}>
            {open ? (
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            ) : (
              <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
            )}
          </svg>
        </button>
      </div>

      {open && (
        <nav className="flex flex-col border-t border-white/10 px-6 py-3 text-sm md:hidden">
          {ALL_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-2.5 rounded-lg px-2 py-2.5 ${
                isActive(pathname, l.href) ? "bg-white/15 font-medium text-white" : "text-white/80 hover:text-white"
              }`}
            >
              <Icon name={l.icon} className="h-4 w-4" />
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
