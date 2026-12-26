import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ItemForm } from "../../ItemForm";
import { updateItem, deactivateItem } from "../../actions";
import { StaffNav } from "@/components/staff-nav";
import { ImageGallery } from "../ImageGallery";

export default async function EditItemPage({ params }: { params: Promise<{ itemId: string }> }) {
  const { itemId } = await params;
  const item = await prisma.item.findUnique({
    where: { id: itemId },
    include: { images: { orderBy: { sortOrder: "asc" } } },
  });
  if (!item) notFound();

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-2xl space-y-6 p-8">
      <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <h1 className="relative font-brand-heading text-2xl font-semibold">Edit {item.name}</h1>
        <Link href={`/inventory/${item.id}`} className="relative text-sm text-white/70 transition-colors hover:text-white">
          ← Item
        </Link>
      </div>
      <ImageGallery itemId={item.id} images={item.images} />

      <ItemForm item={item} action={updateItem.bind(null, item.id)} submitLabel="Save changes" />

      <form action={deactivateItem.bind(null, item.id)} className="border-t border-brand-plum/10 pt-4">
        <p className="mb-2 text-xs text-gray-500">
          Removes this item from the active inventory list and booking form. Past bookings that used it are
          unaffected.
        </p>
        <button type="submit" className="rounded-full border border-red-300 px-4 py-2 text-sm text-red-700 hover:bg-red-50">
          Deactivate item
        </button>
      </form>
      </main>
    </>
  );
}
