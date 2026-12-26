import Link from "next/link";
import { ItemForm } from "../ItemForm";
import { createItem } from "../actions";
import { StaffNav } from "@/components/staff-nav";

export default function NewItemPage() {
  return (
    <>
      <StaffNav />
    <main className="mx-auto max-w-2xl p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-brand-heading text-3xl font-semibold text-brand-plum">Add item</h1>
        <Link href="/inventory" className="text-sm text-brand-plum/70 hover:text-brand-plum">
          ← Inventory
        </Link>
      </div>
      <ItemForm action={createItem} submitLabel="Add item" />
    </main>
    </>
  );
}
