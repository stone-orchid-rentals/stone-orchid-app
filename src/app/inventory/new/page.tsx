import Link from "next/link";
import { ItemForm } from "../ItemForm";
import { createItem } from "../actions";
import { StaffNav } from "@/components/staff-nav";

export default function NewItemPage() {
  return (
    <>
      <StaffNav />
    <main className="mx-auto max-w-2xl space-y-6 p-8">
      <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <h1 className="relative font-brand-heading text-3xl font-semibold">Add item</h1>
        <Link href="/inventory" className="relative text-sm text-white/70 transition-colors hover:text-white">
          ← Inventory
        </Link>
      </div>
      <ItemForm action={createItem} submitLabel="Add item" />
    </main>
    </>
  );
}
