import Link from "next/link";

const TABS = [
  { href: "/reports/revenue", label: "Revenue & tax" },
  { href: "/reports/pnl", label: "Profit & loss" },
  { href: "/reports/items", label: "Item performance" },
  { href: "/reports/trends", label: "Trends" },
];

export function ReportsNav({ active }: { active: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
            tab.href === active
              ? "bg-brand-plum text-white"
              : "border border-brand-plum/20 text-brand-plum hover:bg-brand-blush/40"
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
