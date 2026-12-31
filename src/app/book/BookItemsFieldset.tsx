"use client";

import { useMemo, useState } from "react";

type BookItem = {
  id: string;
  name: string;
  category: string | null;
  qtyTotal: number;
  imageUrl: string | null;
};

export function BookItemsFieldset({ items, preselectedItemId }: { items: BookItem[]; preselectedItemId?: string }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) if (item.category) set.add(item.category);
    return Array.from(set).sort();
  }, [items]);

  const q = query.trim().toLowerCase();

  return (
    <fieldset className="space-y-3 app-card p-4">
      <legend className="px-1 text-sm font-medium text-brand-plum">Items</legend>
      <p className="text-xs text-gray-500">Enter a quantity for each item you want to request.</p>
      <div className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search items…"
          className="flex-1 rounded-lg border border-brand-plum/20 p-2 text-sm focus:border-brand-gold focus:outline-none"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-brand-plum/20 p-2 text-sm"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <div className="max-h-80 divide-y divide-brand-plum/10 overflow-y-auto">
        {items.map((item) => {
          const matches = (!q || item.name.toLowerCase().includes(q)) && (!category || item.category === category);
          return (
            <div key={item.id} className={`flex items-center justify-between gap-3 py-2 ${matches ? "" : "hidden"}`}>
              <span className="flex min-w-0 items-center gap-2.5 text-sm">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt="" className="h-9 w-9 flex-none rounded-md bg-brand-blush/30 object-contain" />
                ) : (
                  <span className="h-9 w-9 flex-none rounded-md bg-gradient-to-br from-brand-blush to-brand-gold-light/40" />
                )}
                <span className="truncate">
                  {item.name} <span className="text-gray-400">({item.qtyTotal} owned)</span>
                </span>
              </span>
              <input
                type="number"
                min={0}
                max={item.qtyTotal}
                defaultValue={preselectedItemId === item.id ? 1 : 0}
                name={`qty_${item.id}`}
                className="w-20 flex-none rounded-lg border border-brand-plum/20 p-1 text-right focus:border-brand-plum/50 focus:outline-none"
              />
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}
