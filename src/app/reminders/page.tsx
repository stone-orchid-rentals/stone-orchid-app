export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { EMAIL_CONFIGURED } from "@/lib/email";
import { runRemindersNow } from "./actions";
import { StaffNav } from "@/components/staff-nav";
import { EmptyState } from "@/components/EmptyState";

export default async function RemindersPage() {
  const reminders = await prisma.reminder.findMany({
    where: {
      OR: [
        { booking: { organizationId: DEFAULT_ORG_ID } },
        { proposal: { organizationId: DEFAULT_ORG_ID } },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { booking: { include: { client: true } }, proposal: true },
  });

  return (
    <>
      <StaffNav />
    <main className="mx-auto max-w-3xl space-y-6 p-8">
      <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <h1 className="relative font-brand-heading text-2xl font-semibold">Reminders</h1>
        <Link href="/" className="relative text-sm text-white/70 transition-colors hover:text-white">
          ← Home
        </Link>
      </div>

      <p className="text-sm text-gray-500">
        Checks for unsigned contracts (3+ days), unpaid invoices with the event within 7 days, upcoming
        deliveries (within 2 days), overdue returns, stale inquiries (2+ days with no response), and sent
        proposals the client hasn't acted on (3+ days). In production, hit{" "}
        <code className="font-mono">POST /api/reminders/run</code> from a daily scheduler (e.g. Railway cron)
        instead of clicking the button below.
      </p>

      {!EMAIL_CONFIGURED && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 shadow-sm">
          No email provider is configured (<code className="font-mono">RESEND_API_KEY</code> is unset), so
          reminders are recorded here but not actually emailed. Set that env var to send real emails via Resend.
        </div>
      )}

      <form action={runRemindersNow}>
        <button
          type="submit"
          className="rounded-full bg-brand-plum px-4 py-2 text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
        >
          Run reminders now
        </button>
      </form>

      <div>
        <h2 className="mb-2 font-brand-heading font-medium text-brand-plum">Recent reminders</h2>
        <ul className="app-card divide-y divide-brand-plum/10 overflow-hidden">
          {reminders.length === 0 && (
            <li>
              <EmptyState
                icon={
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.75}>
                    <path
                      d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                }
                title="No reminders yet"
                hint="Run the check above, or wait for the daily scheduler — nothing is due right now."
              />
            </li>
          )}
          {reminders.map((r) => (
            <li key={r.id} className="p-3 text-sm transition-colors hover:bg-brand-blush/20">
              <div className="flex items-center justify-between">
                {r.booking ? (
                  <Link href={`/bookings/${r.bookingId}`} className="text-brand-plum hover:underline">
                    {r.booking.eventName || r.booking.client.name}
                  </Link>
                ) : r.proposal ? (
                  <Link href={`/proposals/${r.proposalId}`} className="text-brand-plum hover:underline">
                    {r.proposal.eventName || r.proposal.clientName}
                  </Link>
                ) : (
                  <span className="text-gray-400">—</span>
                )}
                <span className="flex items-center gap-2">
                  <span className="rounded-full bg-brand-blush px-2 py-0.5 text-xs font-medium text-brand-plum">{r.type}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${r.wasSent ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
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
