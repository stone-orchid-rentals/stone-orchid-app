import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { addClientNote, updateClientInfo, mergeClient } from "./actions";
import { StaffNav } from "@/components/staff-nav";
import { initialsOf } from "@/lib/initials";

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const { clientId } = await params;
  const client = await prisma.client.findUnique({
    where: { id: clientId },
    include: {
      bookings: {
        orderBy: { startDate: "desc" },
        include: { invoices: true },
      },
      notesLog: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!client) notFound();

  const otherClients = await prisma.client.findMany({
    where: { organizationId: DEFAULT_ORG_ID, id: { not: client.id } },
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true },
  });

  const lifetimeValue = client.bookings
    .flatMap((b) => b.invoices)
    .reduce((sum, inv) => sum + Number(inv.amountPaid), 0);
  const lastBooking = client.bookings[0];

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-2xl space-y-6 p-8">
      <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 font-brand-heading text-base font-semibold text-brand-gold-light ring-2 ring-white/20">
            {initialsOf(client.name)}
          </div>
          <h1 className="font-brand-heading text-2xl font-semibold">{client.name}</h1>
        </div>
        <Link href="/clients" className="relative text-sm text-white/70 transition-colors hover:text-white">
          ← All clients
        </Link>
      </div>

      <details className="app-card p-4 text-sm">
        <summary className="cursor-pointer font-medium text-brand-plum">
          Contact info {client.email ? `· ${client.email}` : ""} {client.phone ? `· ${client.phone}` : ""}
        </summary>
        <form action={updateClientInfo.bind(null, client.id)} className="mt-3 space-y-2">
          <input
            name="name"
            defaultValue={client.name}
            placeholder="Name"
            className="w-full rounded-lg border border-brand-plum/15 p-2 focus:border-brand-gold focus:outline-none"
          />
          <input
            name="email"
            defaultValue={client.email ?? ""}
            placeholder="Email"
            className="w-full rounded-lg border border-brand-plum/15 p-2 focus:border-brand-gold focus:outline-none"
          />
          <input
            name="phone"
            defaultValue={client.phone ?? ""}
            placeholder="Phone"
            className="w-full rounded-lg border border-brand-plum/15 p-2 focus:border-brand-gold focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-full bg-brand-plum px-4 py-2 text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
          >
            Save contact info
          </button>
        </form>
      </details>

      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="app-card app-card-hover p-4">
          <div className="font-brand-heading text-xl font-semibold text-brand-plum">{client.bookings.length}</div>
          <div className="text-xs font-medium uppercase tracking-wide text-brand-gold">Bookings</div>
        </div>
        <div className="app-card app-card-hover p-4">
          <div className="font-brand-heading text-xl font-semibold text-brand-plum">${lifetimeValue.toFixed(2)}</div>
          <div className="text-xs font-medium uppercase tracking-wide text-brand-gold">Lifetime value</div>
        </div>
        <div className="app-card app-card-hover p-4">
          <div className="font-brand-heading text-xl font-semibold text-brand-plum">
            {lastBooking?.startDate.toISOString().slice(0, 10) ?? "—"}
          </div>
          <div className="text-xs font-medium uppercase tracking-wide text-brand-gold">Last event</div>
        </div>
      </div>

      <div>
        <h2 className="mb-2 font-brand-heading font-medium text-brand-plum">Booking history</h2>
        <ul className="app-card divide-y divide-brand-plum/10 overflow-hidden">
          {client.bookings.length === 0 && <li className="p-3 text-sm text-gray-500">No bookings yet.</li>}
          {client.bookings.map((b) => (
            <li key={b.id} className="flex justify-between p-3 text-sm">
              <Link href={`/bookings/${b.id}`} className="text-brand-plum hover:underline">
                {b.eventName || "Booking"}
              </Link>
              <span className="text-gray-500">
                {b.startDate.toISOString().slice(0, 10)} → {b.endDate.toISOString().slice(0, 10)} · {b.status}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h2 className="mb-2 font-brand-heading font-medium text-brand-plum">Notes</h2>
        <form action={addClientNote.bind(null, client.id)} className="mb-3 flex gap-2">
          <input
            name="body"
            placeholder="Add a note (call, email, preference, etc.)"
            className="flex-1 rounded-lg border border-brand-plum/15 p-2 text-sm focus:border-brand-gold focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-full bg-brand-plum px-4 py-2 text-sm text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
          >
            Add
          </button>
        </form>
        <ul className="space-y-2">
          {client.notesLog.length === 0 && <li className="text-sm text-gray-500">No notes yet.</li>}
          {client.notesLog.map((n) => (
            <li key={n.id} className="app-card p-3 text-sm">
              <p>{n.body}</p>
              <p className="mt-1 text-xs text-gray-400">{n.createdAt.toISOString().slice(0, 19).replace("T", " ")}</p>
            </li>
          ))}
        </ul>
      </div>

      {otherClients.length > 0 && (
        <details className="app-card p-4 text-sm">
          <summary className="cursor-pointer font-medium text-brand-plum">
            Merge a duplicate client into this one
          </summary>
          <p className="mt-2 text-xs text-gray-500">
            Moves the other client&apos;s bookings and notes onto {client.name}, then deletes the duplicate record.
            This can&apos;t be undone.
          </p>
          <form action={mergeClient.bind(null, client.id)} className="mt-3 flex gap-2">
            <select name="sourceClientId" className="flex-1 rounded-lg border border-brand-plum/15 p-2">
              {otherClients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.email ? `(${c.email})` : ""}
                </option>
              ))}
            </select>
            <button type="submit" className="rounded-full border border-red-300 px-4 py-2 text-red-700 hover:bg-red-50">
              Merge into {client.name}
            </button>
          </form>
        </details>
      )}
      </main>
    </>
  );
}
