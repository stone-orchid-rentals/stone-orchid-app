export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { EMAIL_CONFIGURED } from "@/lib/email";
import { runRemindersNow } from "./actions";
import { StaffNav } from "@/components/staff-nav";

export default async function RemindersPage() {
  const reminders = await prisma.reminder.findMany({
    where: { booking: { organizationId: DEFAULT_ORG_ID } },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { booking: { include: { client: true } } },
  });

  return (
    <>
      <StaffNav />
    <main className="mx-auto max-w-3xl p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Reminders</h1>
        <Link href="/" className="text-sm text-gray-500 hover:underline">
          ← Home
        </Link>
      </div>

      <p className="text-sm text-gray-500">
        Checks for unsigned contracts (3+ days), unpaid invoices with the event within 7 days, upcoming
        deliveries (within 2 days), and overdue returns. In production, hit{" "}
        <code className="font-mono">POST /api/reminders/run</code> from a daily scheduler (e.g. Railway cron)
        instead of clicking the button below.
      </p>

      {!EMAIL_CONFIGURED && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          No email provider is configured (<code className="font-mono">RESEND_API_KEY</code> is unset), so
          reminders are recorded here but not actually emailed. Set that env var to send real emails via Resend.
        </div>
      )}

      <form action={runRemindersNow}>
        <button type="submit" className="rounded-lg bg-brand-plum px-4 py-2 text-white">
          Run reminders now
        </button>
      </form>

      <div>
        <h2 className="mb-2 font-medium">Recent reminders</h2>
        <ul className="divide-y rounded-lg border">
          {reminders.length === 0 && <li className="p-3 text-gray-500 text-sm">None yet.</li>}
          {reminders.map((r) => (
            <li key={r.id} className="p-3 text-sm">
              <div className="flex items-center justify-between">
                <Link href={`/bookings/${r.bookingId}`} className="hover:underline">
                  {r.booking.eventName || r.booking.client.name}
                </Link>
                <span className="flex items-center gap-2">
                  <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-medium">{r.type}</span>
                  <span className={`rounded px-2 py-0.5 text-xs font-medium ${r.wasSent ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                    {r.wasSent ? "emailed" : "simulated"}
                  </span>
                </span>
              </div>
              <p className="mt-1 text-gray-500">{r.subject}</p>
              <p className="text-xs text-gray-400">{r.createdAt.toISOString().slice(0, 19).replace("T", " ")}</p>
            </li>
          ))}
        </ul>
      </div>
    </main>
    </>
  );
}
