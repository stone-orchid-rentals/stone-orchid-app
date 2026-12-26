import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";

export const dynamic = "force-dynamic";

const LOGO_URL =
  "https://images.squarespace-cdn.com/content/v1/67180d349302aa03f9d86b36/462ba248-8b88-45c7-9242-edfdde006d88/Stone_Orchid_Header_Logo_480.png?format=500w";

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;

  const items = await prisma.item.findMany({
    where: {
      organizationId: DEFAULT_ORG_ID,
      active: true,
      ...(category ? { category } : {}),
    },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const categories = [...new Set(items.map((i) => i.category).filter(Boolean))] as string[];

  return (
    <div className="min-h-screen bg-brand-blush font-brand-body text-brand-plum">
      <div className="mx-auto max-w-5xl px-4 py-14 sm:py-20">
        <div className="mb-10 flex flex-col items-center text-center">
          <img
            src={LOGO_URL}
            alt="Stone Orchid Rentals"
            className="mb-6 h-24 w-24 rounded-full object-cover shadow-sm"
          />
          <h1 className="font-brand-heading text-3xl font-semibold sm:text-4xl">Our Rental Collection</h1>
          <p className="mt-2 max-w-xl text-brand-plum/70">
            Browse our pieces, then{" "}
            <Link href="/inquire" className="underline hover:text-brand-plum">
              submit an inquiry
            </Link>{" "}
            with what catches your eye.
          </p>
        </div>

        {categories.length > 0 && (
          <div className="mb-8 flex flex-wrap justify-center gap-2">
            <Link
              href="/catalog"
              className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
                !category ? "bg-brand-plum text-white" : "bg-white text-brand-plum hover:bg-brand-blush"
              }`}
            >
              All
            </Link>
            {categories.map((c) => (
              <Link
                key={c}
                href={`/catalog?category=${encodeURIComponent(c)}`}
                className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
                  category === c ? "bg-brand-plum text-white" : "bg-white text-brand-plum hover:bg-brand-blush"
                }`}
              >
                {c}
              </Link>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="overflow-hidden rounded-2xl border border-brand-plum/10 bg-white shadow-sm transition-transform hover:-translate-y-1 hover:shadow-md"
            >
              {item.imageUrl ? (
                <img src={item.imageUrl} alt={item.name} className="h-48 w-full object-cover" />
              ) : (
                <div className="flex h-48 w-full items-center justify-center bg-gradient-to-br from-brand-blush to-brand-gold-light/40 text-sm text-brand-plum/40">
                  No photo yet
                </div>
              )}
              <div className="p-4">
                <h2 className="font-brand-heading text-lg font-medium">{item.name}</h2>
                {item.category && <p className="text-xs uppercase tracking-wide text-brand-gold">{item.category}</p>}
                {item.description && <p className="mt-2 text-sm text-brand-plum/70">{item.description}</p>}
                {item.dailyRate && (
                  <p className="mt-2 text-sm font-medium text-brand-plum">${item.dailyRate.toString()}/day</p>
                )}
              </div>
            </div>
          ))}
        </div>

        {items.length === 0 && (
          <p className="text-center text-brand-plum/60">Nothing in this category yet — check back soon.</p>
        )}

        <p className="mt-14 text-center text-xs tracking-wide text-brand-plum/50">
          Stone Orchid Rentals · Orlando &amp; Central Florida
        </p>
      </div>
    </div>
  );
}
