import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { CatalogClient } from "./CatalogClient";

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
    include: { images: { orderBy: { sortOrder: "asc" } } },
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
            Browse our pieces, add what catches your eye to your request, or{" "}
            <Link href="/inquire" className="underline hover:text-brand-plum">
              submit a general inquiry
            </Link>{" "}
            instead.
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

        <CatalogClient
          items={items.map((item) => ({
            id: item.id,
            name: item.name,
            category: item.category,
            description: item.description,
            dailyRate: item.dailyRate ? item.dailyRate.toString() : null,
            images: item.images.map((img) => img.url),
          }))}
        />

        <p className="mt-14 text-center text-xs tracking-wide text-brand-plum/50">
          Stone Orchid Rentals · Orlando &amp; Central Florida
        </p>
      </div>
    </div>
  );
}
