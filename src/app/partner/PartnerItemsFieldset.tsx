"use client";

import { useMemo, useState } from "react";

type PartnerItem = {
  id: string;
  name: string;
  category: string | null;
  imageUrl: string | null;
  available: number;
};

export function PartnerItemsFieldset({ items }: { items: PartnerItem[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [selected, setSelected] = useState<PartnerItem | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) if (item.category) set.add(item.category);
    return Array.from(set).sort();
  }, [items]);

  const q = query.trim().toLowerCase();
  const filtered = items.filter((item) => {
    if (category && item.category !== category) return false;
    if (q && !item.name.toLowerCase().includes(q)) return false;
    return true;
  });

  if (selected) {
    const soldOut = selected.available <= 0;
    return (
      <div className="flex items-center gap-2.5">
        <input type="hidden" name="itemId" value={selected.id} />
        {selected.imageUrl ? (
          <img src={selected.imageUrl} alt="" className="h-10 w-10 flex-none rounded-md bg-brand-blush/40 object-contain" />
        ) : (
          <span className="h-10 w-10 flex-none rounded-md bg-gradient-to-br from-brand-blush to-brand-gold-light/40" />
        )}
        <span className="flex-1 text-sm text-brand-plum">
          {selected.name}{" "}
          <span className={soldOut ? "text-red-500" : "text-gray-400"}>({selected.available} available)</span>
        </span>
        <button type="button" onClick={() => setSelected(null)} className="text-xs text-gray-400 hover:underline">
          Change
        </button>
        <input
          name="quantity"
          type="number"
          defaultValue={1}
          min={1}
          max={Math.max(selected.available, 1)}
          className="w-20 rounded-lg border border-brand-plum/20 p-2 text-sm"
        />
        <button
          type="submit"
          disabled={soldOut}
          className="rounded-full border border-brand-plum/20 px-3.5 py-2 text-sm text-brand-plum hover:bg-brand-blush/40 disabled:opacity-40"
        >
          Add
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search items…"
          className="flex-1 rounded-lg border border-brand-plum/20 p-2 text-sm focus:border-brand-gold focus:outline-none"
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border border-brand-plum/20 p-2 text-sm">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto rounded-lg border border-brand-plum/10 p-2 sm:grid-cols-4 md:grid-cols-5">
        {filtered.length === 0 && <p className="col-span-full p-3 text-center text-sm text-gray-400">No items match.</p>}
        {filtered.map((item) => {
          const soldOut = item.available <= 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelected(item)}
              className="app-card-hover flex flex-col items-center gap-1 rounded-lg border border-brand-plum/10 bg-white p-2 text-center transition-all hover:border-brand-gold/40"
            >
              {item.imageUrl ? (
                <img src={item.imageUrl} alt="" className="h-14 w-14 rounded-md bg-brand-blush/30 object-contain" />
              ) : (
                <span className="h-14 w-14 rounded-md bg-gradient-to-br from-brand-blush to-brand-gold-light/40" />
              )}
              <span className="line-clamp-2 text-[11px] leading-tight text-brand-plum">{item.name}</span>
              <span className={`text-[10px] ${soldOut ? "text-red-500" : "text-gray-400"}`}>{item.available} avail.</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
