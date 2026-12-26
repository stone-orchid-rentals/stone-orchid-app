"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ImageCarousel } from "@/components/ImageCarousel";

export type CatalogItem = {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
  dailyRate: string | null;
  images: string[];
};

const CART_KEY = "stoneOrchidCart";

type Cart = Record<string, number>;

function readCart(): Cart {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeCart(cart: Cart) {
  window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

export function CatalogClient({ items }: { items: CatalogItem[] }) {
  const [cart, setCart] = useState<Cart>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setCart(readCart());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) writeCart(cart);
  }, [cart, loaded]);

  const totalCount = Object.values(cart).reduce((sum, q) => sum + q, 0);

  function setQty(itemId: string, qty: number) {
    setCart((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[itemId];
      else next[itemId] = qty;
      return next;
    });
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const qty = cart[item.id] ?? 0;
          return (
            <div
              key={item.id}
              className="overflow-hidden rounded-2xl border border-brand-plum/10 bg-white shadow-sm transition-all hover:-translate-y-1.5 hover:shadow-xl"
            >
              <ImageCarousel images={item.images} alt={item.name} className="h-64" />
              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-brand-heading text-lg font-medium leading-snug">{item.name}</h2>
                  {item.dailyRate && (
                    <span className="shrink-0 whitespace-nowrap font-brand-heading text-base font-semibold text-brand-plum">
                      ${item.dailyRate}<span className="text-xs font-normal text-brand-plum/50">/day</span>
                    </span>
                  )}
                </div>
                {item.category && <p className="mt-1 text-xs uppercase tracking-wide text-brand-gold">{item.category}</p>}
                {item.description && <p className="mt-2 text-sm text-brand-plum/70">{item.description}</p>}

                <div className="mt-4 flex items-center justify-between rounded-full border border-brand-plum/15 p-1">
                  <button
                    type="button"
                    onClick={() => setQty(item.id, qty - 1)}
                    disabled={qty === 0}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-brand-plum transition-colors hover:bg-brand-blush disabled:opacity-30"
                  >
                    −
                  </button>
                  <span className="text-sm font-medium text-brand-plum">{qty > 0 ? qty : "Add"}</span>
                  <button
                    type="button"
                    onClick={() => setQty(item.id, qty + 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-brand-plum transition-colors hover:bg-brand-blush"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {items.length === 0 && (
        <p className="text-center text-brand-plum/60">Nothing in this category yet — check back soon.</p>
      )}

      {loaded && totalCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-4">
          <div className="flex items-center gap-4 rounded-full bg-brand-plum px-6 py-3 text-white shadow-[0_15px_30px_-10px_rgba(54,23,34,0.6)]">
            <span className="text-sm">
              {totalCount} item{totalCount === 1 ? "" : "s"} selected
            </span>
            <Link
              href="/catalog/request"
              className="rounded-full bg-white px-4 py-1.5 text-sm font-medium text-brand-plum transition-transform hover:-translate-y-0.5"
            >
              Review &amp; send request →
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
