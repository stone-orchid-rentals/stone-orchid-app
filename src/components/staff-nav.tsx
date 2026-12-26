"use client";

import Link from "next/link";
import { useState } from "react";

const LOGO_URL =
  "https://images.squarespace-cdn.com/content/v1/67180d349302aa03f9d86b36/462ba248-8b88-45c7-9242-edfdde006d88/Stone_Orchid_Header_Logo_480.png?format=100w";

const LINKS = [
  { href: "/inventory", label: "Inventory" },
  { href: "/book", label: "New Booking" },
  { href: "/bookings", label: "Bookings" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/reminders", label: "Reminders" },
  { href: "/clients", label: "Clients" },
  { href: "/bank", label: "Bank" },
  { href: "/settings/contract-template", label: "Settings" },
];

/** Shared top nav for staff (internal) pages — brand accents, not the full client-facing treatment. */
export function StaffNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="border-b border-brand-plum/10 bg-white">
      <div className="mx-auto flex max-w-5xl items-center gap-6 px-6 py-3">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <img src={LOGO_URL} alt="Stone Orchid Rentals" className="h-9 w-9 rounded-full object-cover" />
          <span className="font-brand-heading text-lg font-semibold text-brand-plum">Stone Orchid Rentals</span>
        </Link>

        <nav className="hidden flex-wrap gap-x-4 gap-y-1 text-sm md:flex">
          {LINKS.slice(0, -1).map((l) => (
            <Link key={l.href} href={l.href} className="text-brand-plum/70 hover:text-brand-plum">
              {l.label}
            </Link>
          ))}
        </nav>
        <Link
          href="/settings/contract-template"
          className="ml-auto hidden text-xs text-brand-plum/50 hover:text-brand-plum md:block"
        >
          Settings
        </Link>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg text-brand-plum md:hidden"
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
        <nav className="flex flex-col border-t border-brand-plum/10 px-6 py-3 text-sm md:hidden">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="py-2 text-brand-plum/80 hover:text-brand-plum"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
