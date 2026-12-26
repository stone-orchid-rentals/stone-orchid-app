import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ItemForm } from "../../ItemForm";
import { updateItem, deactivateItem } from "../../actions";
import { StaffNav } from "@/components/staff-nav";

export default async function EditItemPage({ params }: { params: Promise<{ itemId: string }> }) {
  const { itemId } = await params;
  const item = await prisma.item.findUnique({ where: { id: itemId } });
  if (!item) notFound();

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-2xl p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Edit {item.name}</h1>
        <Link href={`/inventory/${item.id}`} className="text-sm text-gray-500 hover:underline">
          ← Item
        </Link>
      </div>
      <ItemForm item={item} action={updateItem.bind(null, item.id)} submitLabel="Save changes" />

      <form action={deactivateItem.bind(null, item.id)} className="border-t pt-4">
        <p className="mb-2 text-xs text-gray-500">
          Removes this item from the active inventory list and booking form. Past bookings that used it are
          unaffected.
        </p>
        <button type="submit" className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700">
          Deactivate item
        </button>
      </form>
      </main>
    </>
  );
}
