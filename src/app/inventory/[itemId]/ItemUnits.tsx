import { addItemUnit, updateItemUnit, retireItemUnit } from "../actions";

type Unit = {
  id: string;
  tag: string;
  condition: string;
  conditionNotes: string | null;
};

const CONDITION_STYLES: Record<string, string> = {
  GOOD: "bg-green-100 text-green-700",
  NEEDS_CLEANING: "bg-amber-100 text-amber-700",
  NEEDS_REPAIR: "bg-red-100 text-red-700",
  RETIRED: "bg-gray-100 text-gray-500",
};

export function ItemUnits({ itemId, units }: { itemId: string; units: Unit[] }) {
  return (
    <div>
      <h2 className="mb-2 flex items-center gap-2 font-brand-heading font-medium text-brand-plum">
        Individual units
        <span className="rounded-full bg-brand-blush px-2 py-0.5 text-xs font-medium text-brand-plum">
          {units.length}
        </span>
      </h2>
      <div className="app-card overflow-hidden">
        {units.length === 0 ? (
          <p className="p-5 text-sm text-gray-400">
            No individually-tagged units yet. Tag specific pieces (e.g. &quot;Chair #14&quot;) to track condition and
            damage history per unit instead of just the item total.
          </p>
        ) : (
          <ul className="divide-y divide-brand-plum/10 text-sm">
            {units.map((unit) => (
              <li key={unit.id} className="flex items-center justify-between gap-3 p-3">
                <form
                  action={updateItemUnit.bind(null, itemId, unit.id)}
                  className="flex flex-1 flex-wrap items-center gap-2"
                >
                  <span className="font-medium text-brand-plum">{unit.tag}</span>
                  <select
                    name="condition"
                    defaultValue={unit.condition}
                    className={`rounded-full border-0 px-2 py-0.5 text-xs font-medium ${
                      CONDITION_STYLES[unit.condition] ?? "bg-gray-100 text-gray-600"
                    }`}
                  >
                    <option value="GOOD">Good</option>
                    <option value="NEEDS_CLEANING">Needs cleaning</option>
                    <option value="NEEDS_REPAIR">Needs repair</option>
                    <option value="RETIRED">Retired</option>
                  </select>
                  <input
                    name="conditionNotes"
                    defaultValue={unit.conditionNotes ?? ""}
                    placeholder="Notes (optional)"
                    className="min-w-0 flex-1 rounded-lg border border-brand-plum/20 p-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded-full border border-brand-plum/20 px-2.5 py-1 text-xs text-brand-plum hover:bg-brand-blush/40"
                  >
                    Save
                  </button>
                </form>
                <form action={retireItemUnit.bind(null, itemId, unit.id)}>
                  <button type="submit" className="text-xs text-gray-400 hover:underline">
                    Retire
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
      <form action={addItemUnit.bind(null, itemId)} className="mt-2 flex gap-2">
        <input
          name="tag"
          required
          placeholder="Tag (e.g. Chair #14, Serial ABC-001)"
          className="flex-1 rounded-lg border border-brand-plum/20 p-2 text-sm focus:border-brand-gold focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-full border border-brand-plum/20 px-3.5 py-2 text-sm text-brand-plum hover:bg-brand-blush/40"
        >
          + Add unit
        </button>
      </form>
    </div>
  );
}
