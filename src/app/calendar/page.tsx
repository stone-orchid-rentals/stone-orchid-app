export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { StaffNav } from "@/components/staff-nav";

const STATUS_ACCENT: Record<string, string> = {
  INQUIRY: "#b8894f",
  CONTRACT_SENT: "#c9a86a",
  CONTRACT_SIGNED: "#7a8c6f",
  PAID: "#4a2230",
  DELIVERED: "#361722",
  RETURNED: "#9ca3af",
};

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function monthLabel(year: number, month: number): string {
  return new Date(Date.UTC(year, month, 1)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month: monthParam } = await searchParams;

  const now = new Date();
  let year = now.getUTCFullYear();
  let month = now.getUTCMonth();
  if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
    const [y, m] = monthParam.split("-").map(Number);
    year = y;
    month = m - 1;
  }

  const gridStart = new Date(Date.UTC(year, month, 1));
  const startWeekday = gridStart.getUTCDay();
  gridStart.setUTCDate(gridStart.getUTCDate() - startWeekday);

  const gridEnd = new Date(gridStart);
  gridEnd.setUTCDate(gridEnd.getUTCDate() + 41); // 6 rows x 7 days - 1

  const bookings = await prisma.booking.findMany({
    where: {
      organizationId: DEFAULT_ORG_ID,
      status: { not: "CANCELLED" },
      startDate: { lte: gridEnd },
      endDate: { gte: gridStart },
    },
    include: { client: true },
    orderBy: { startDate: "asc" },
  });

  const partnerBookings = await prisma.partnerBooking.findMany({
    where: {
      organizationId: DEFAULT_ORG_ID,
      startDate: { lte: gridEnd },
      endDate: { gte: gridStart },
    },
    orderBy: { startDate: "asc" },
  });

  const days: Date[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setUTCDate(d.getUTCDate() + i);
    days.push(d);
  }

  const prevMonth = new Date(Date.UTC(year, month - 1, 1));
  const nextMonth = new Date(Date.UTC(year, month + 1, 1));
  const prevParam = `${prevMonth.getUTCFullYear()}-${String(prevMonth.getUTCMonth() + 1).padStart(2, "0")}`;
  const nextParam = `${nextMonth.getUTCFullYear()}-${String(nextMonth.getUTCMonth() + 1).padStart(2, "0")}`;
  const todayKey = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString().slice(0, 10);

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-5xl space-y-6 p-8">
        <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
          <Link href={`/calendar?month=${prevParam}`} className="relative text-sm text-white/70 transition-colors hover:text-white">
            ← Prev
          </Link>
          <h1 className="relative font-brand-heading text-2xl font-semibold">{monthLabel(year, month)}</h1>
          <Link href={`/calendar?month=${nextParam}`} className="relative text-sm text-white/70 transition-colors hover:text-white">
            Next →
          </Link>
        </div>

        <div className="app-card overflow-hidden">
          <div className="grid grid-cols-7 bg-gradient-to-r from-brand-blush to-brand-blush/40 text-center text-xs font-medium uppercase tracking-wide text-brand-plum/70">
            {WEEKDAY_LABELS.map((d) => (
              <div key={d} className="p-2">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((day) => {
              const dayKey = day.toISOString().slice(0, 10);
              const inMonth = day.getUTCMonth() === month;
              const dayBookings = bookings.filter((b) => b.startDate <= day && b.endDate >= day);
              const dayPartnerBookings = partnerBookings.filter((b) => b.startDate <= day && b.endDate >= day);
              const isToday = dayKey === todayKey;

              return (
                <div
                  key={dayKey}
                  className={`min-h-[100px] border-b border-r border-brand-plum/10 p-1.5 text-xs ${
                    inMonth ? "bg-white" : "bg-brand-cream/30 text-gray-400"
                  }`}
                >
                  <div className={`mb-1 text-right ${isToday ? "font-semibold text-brand-gold" : ""}`}>
                    {day.getUTCDate()}
                  </div>
                  <div className="space-y-1">
                    {dayBookings.slice(0, 3).map((b) => (
                      <Link
                        key={b.id}
                        href={`/bookings/${b.id}`}
                        className="block truncate rounded px-1.5 py-0.5 text-white shadow-sm"
                        style={{ backgroundColor: STATUS_ACCENT[b.status] ?? "#9ca3af" }}
                        title={`${b.eventName || b.client.name} (${b.status.replace(/_/g, " ")})`}
                      >
                        {b.eventName || b.client.name}
                      </Link>
                    ))}
                    {dayBookings.length > 3 && (
                      <div className="text-[10px] text-gray-400">+{dayBookings.length - 3} more</div>
                    )}
                    {dayPartnerBookings.map((b) => (
                      <Link
                        key={b.id}
                        href={`/partner/${b.id}`}
                        className={`block truncate rounded border px-1.5 py-0.5 text-brand-plum ${
                          b.status === "FINAL" ? "border-brand-gold bg-brand-gold-light/30" : "border-dashed border-brand-gold/60 bg-brand-blush/40"
                        }`}
                        title={`${b.eventName || b.clientName} — G&G Corner (${b.status})`}
                      >
                        🌸 {b.eventName || b.clientName}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 text-xs text-gray-500">
          {Object.entries(STATUS_ACCENT).map(([status, color]) => (
            <span key={status} className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded" style={{ backgroundColor: color }} />
              {status.replace(/_/g, " ")}
            </span>
          ))}
          <span className="flex items-center gap-1.5">
            🌸 G&amp;G Corner (dashed = tentative)
          </span>
        </div>
      </main>
    </>
  );
}
