"use client";

import Link from "next/link";
import { useState } from "react";

const LOGO_URL =
  "https://images.squarespace-cdn.com/content/v1/67180d349302aa03f9d86b36/462ba248-8b88-45c7-9242-edfdde006d88/Stone_Orchid_Header_Logo_480.png?format=100w";

const LINKS = [
  { href: "/inventory", label: "Inventory" },
  { href: "/book", label: "New Booking" },
  { href: "/proposals", label: "Proposals" },
  { href: "/bookings", label: "Bookings" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/calendar", label: "Calendar" },
  { href: "/reports/items", label: "Reports" },
  { href: "/expenses", label: "Expenses" },
  { href: "/reminders", label: "Reminders" },
  { href: "/clients", label: "Clients" },
  { href: "/bank", label: "Bank" },
  { href: "/settings/contract-template", label: "Settings" },
];

/** Shared top nav for staff (internal) pages — brand accents, not the full client-facing treatment. */
export function StaffNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="app-gradient-plum sticky top-0 z-20 shadow-[0_4px_20px_-8px_rgba(54,23,34,0.5)]">
      <div className="mx-auto flex max-w-5xl items-center gap-6 px-6 py-3.5">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <img
            src={LOGO_URL}
            alt="Stone Orchid Rentals"
            className="h-9 w-9 rounded-full object-cover ring-2 ring-brand-gold-light/60"
          />
          <span className="font-brand-heading text-lg font-semibold tracking-wide text-white">
            Stone Orchid Rentals
          </span>
        </Link>

        <nav className="hidden flex-wrap gap-x-5 gap-y-1 text-sm md:flex">
          {LINKS.slice(0, -1).map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="app-gold-underline text-white/75 transition-colors hover:text-white"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/settings/contract-template"
          className="ml-auto hidden text-xs text-white/50 transition-colors hover:text-white md:block"
        >
          Settings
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
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="py-2 text-white/80 hover:text-white"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
