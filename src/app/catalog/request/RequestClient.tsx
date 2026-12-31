"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { submitCatalogRequest } from "./actions";
import { brandButtonClass, brandInputClass } from "@/components/client-brand";
import { HoneypotField } from "@/lib/honeypot";

type ItemInfo = { id: string; name: string; dailyRate: string | null; imageUrl: string | null };
const CART_KEY = "stoneOrchidCart";

export function RequestClient({ items, error }: { items: ItemInfo[]; error?: boolean }) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CART_KEY);
      setCart(raw ? JSON.parse(raw) : {});
    } catch {
      setCart({});
    }
    setLoaded(true);
  }, []);

  function setQty(itemId: string, qty: number) {
    setCart((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[itemId];
      else next[itemId] = qty;
      window.localStorage.setItem(CART_KEY, JSON.stringify(next));
      return next;
    });
  }

  const itemById = new Map(items.map((i) => [i.id, i]));
  const rows = Object.entries(cart)
    .map(([itemId, quantity]) => ({ item: itemById.get(itemId), quantity }))
    .filter((r) => r.item);
  const dailyEstimate = rows.reduce((sum, r) => sum + r.quantity * Number(r.item!.dailyRate ?? 0), 0);

  if (!loaded) return null;

  return (
    <>
      <div className="space-y-2 text-center">
        <h1 className="font-brand-heading text-3xl font-semibold text-brand-plum sm:text-4xl">Your Request</h1>
        <p className="text-sm text-brand-plum/70">Review your selections, then tell us about your event.</p>
      </div>

      {error && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          Please fill in your name, email, and event date.
        </div>
      )}

      {rows.length === 0 ? (
        <p className="mt-8 text-center text-sm text-brand-plum/60">
          You haven&apos;t selected any items yet.{" "}
          <Link href="/catalog" className="underline hover:text-brand-plum">
            Browse the collection
          </Link>
          .
        </p>
      ) : (
        <div className="mt-8 space-y-2">
          {rows.map(({ item, quantity }) => (
            <div
              key={item!.id}
              className="flex items-center justify-between rounded-xl border border-brand-plum/10 bg-brand-cream/60 p-3"
            >
              <div className="flex items-center gap-3">
                {item!.imageUrl ? (
                  <img src={item!.imageUrl} alt={item!.name} className="h-10 w-10 rounded-lg bg-brand-blush/30 object-contain" />
                ) : (
                  <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-brand-blush to-brand-gold-light/40" />
                )}
                <div>
                  <div className="text-sm font-medium text-brand-plum">{item!.name}</div>
                  {item!.dailyRate && <div className="text-xs text-brand-plum/60">${item!.dailyRate}/day</div>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQty(item!.id, quantity - 1)}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-brand-plum/20 text-brand-plum hover:bg-white"
                >
                  −
                </button>
                <span className="w-5 text-center text-sm">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQty(item!.id, quantity + 1)}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-brand-plum/20 text-brand-plum hover:bg-white"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => setQty(item!.id, 0)}
                  className="ml-2 text-xs text-brand-plum/50 hover:underline"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
          <div className="flex items-center justify-between rounded-xl bg-brand-blush/50 px-3 py-2 text-sm">
            <span className="text-brand-plum/70">Estimated daily rate</span>
            <span className="font-medium text-brand-plum">${dailyEstimate.toFixed(2)}/day</span>
          </div>
          <p className="text-center text-xs text-brand-plum/40">
            Final pricing depends on your rental dates — we&apos;ll confirm the full total in your proposal.
          </p>
        </div>
      )}

      <form
        action={submitCatalogRequest}
        onSubmit={() => window.localStorage.removeItem(CART_KEY)}
        className="mt-8 space-y-4"
      >
        <input type="hidden" name="cartJson" value={JSON.stringify(rows.map((r) => ({ itemId: r.item!.id, quantity: r.quantity })))} />
        <HoneypotField />
        <label className="block text-sm text-brand-plum/70">
          Your name
          <input name="name" required placeholder="Jane Smith" className={`mt-1 ${brandInputClass}`} />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm text-brand-plum/70">
            Email
            <input name="email" type="email" required placeholder="you@email.com" className={`mt-1 ${brandInputClass}`} />
          </label>
          <label className="block text-sm text-brand-plum/70">
            Phone
            <input name="phone" placeholder="(555) 555-5555" className={`mt-1 ${brandInputClass}`} />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm text-brand-plum/70">
            Event type
            <input name="eventName" placeholder="e.g. Wedding" className={`mt-1 ${brandInputClass}`} />
          </label>
          <label className="block text-sm text-brand-plum/70">
            Event date
            <input name="startDate" type="date" required className={`mt-1 ${brandInputClass}`} />
          </label>
        </div>

        <label className="block text-sm text-brand-plum/70">
          Venue / location
          <input name="venue" placeholder="Where's it happening?" className={`mt-1 ${brandInputClass}`} />
        </label>

        <label className="block text-sm text-brand-plum/70">
          Tell us about your vision
          <textarea
            name="notes"
            placeholder="Colors, style, guest count, anything that helps us plan..."
            className={`mt-1 ${brandInputClass}`}
            rows={3}
          />
        </label>

        <button type="submit" className={`${brandButtonClass} w-full`}>
          Send Request
        </button>
      </form>
    </>
  );
}
