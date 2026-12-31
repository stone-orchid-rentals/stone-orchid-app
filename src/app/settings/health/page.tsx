export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { StaffNav } from "@/components/staff-nav";

const SUPABASE_FREE_DB_BYTES = 500 * 1024 * 1024;
const RENDER_FREE_RAM_BYTES = 512 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function Bar({ used, total }: { used: number; total: number }) {
  const pct = Math.min(100, (used / total) * 100);
  const color = pct > 85 ? "bg-red-500" : pct > 60 ? "bg-amber-500" : "bg-green-600";
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-brand-plum/10">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export default async function HealthPage() {
  const [dbSizeRows, counts, mem] = await Promise.all([
    prisma.$queryRaw<{ bytes: bigint }[]>`SELECT pg_database_size(current_database()) AS bytes`,
    Promise.all([
      prisma.item.count({ where: { organizationId: DEFAULT_ORG_ID } }),
      prisma.booking.count({ where: { organizationId: DEFAULT_ORG_ID } }),
      prisma.client.count({ where: { organizationId: DEFAULT_ORG_ID } }),
      prisma.proposal.count({ where: { organizationId: DEFAULT_ORG_ID } }),
    ]),
    Promise.resolve(process.memoryUsage()),
  ]);

  const dbBytes = Number(dbSizeRows[0]?.bytes ?? 0);
  const [itemCount, bookingCount, clientCount, proposalCount] = counts;

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-3xl space-y-6 p-8">
        <div className="app-gradient-plum relative overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
          <h1 className="font-brand-heading relative text-3xl font-semibold">System health</h1>
          <p className="relative text-sm text-white/70">Free-tier usage, so you can see trouble coming before a limit gets hit.</p>
        </div>

        <div className="app-card space-y-4 p-6">
          <div>
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="font-medium text-gray-800">Database size (Supabase)</span>
              <span className="text-gray-500">
                {formatBytes(dbBytes)} of {formatBytes(SUPABASE_FREE_DB_BYTES)} free
              </span>
            </div>
            <Bar used={dbBytes} total={SUPABASE_FREE_DB_BYTES} />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="font-medium text-gray-800">App memory (this instance)</span>
              <span className="text-gray-500">
                {formatBytes(mem.rss)} of {formatBytes(RENDER_FREE_RAM_BYTES)} free tier
              </span>
            </div>
            <Bar used={mem.rss} total={RENDER_FREE_RAM_BYTES} />
            <p className="mt-1 text-xs text-gray-400">
              A snapshot of this running server, not a hard ceiling — Render restarts the service if it exceeds 512MB.
            </p>
          </div>
        </div>

        <div className="app-card p-6">
          <h2 className="mb-3 font-brand-heading text-lg font-semibold text-brand-plum">Data growth</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="text-2xl font-semibold text-brand-plum">{itemCount}</p>
              <p className="text-xs text-gray-500">Inventory items</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-brand-plum">{bookingCount}</p>
              <p className="text-xs text-gray-500">Bookings</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-brand-plum">{clientCount}</p>
              <p className="text-xs text-gray-500">Clients</p>
            </div>
            <div>
              <p className="text-2xl font-semibold text-brand-plum">{proposalCount}</p>
              <p className="text-xs text-gray-500">Proposals</p>
            </div>
          </div>
        </div>

        <div className="app-card space-y-2 p-6 text-sm text-gray-600">
          <h2 className="font-brand-heading text-lg font-semibold text-brand-plum">What this page can't see</h2>
          <p>
            Render's free tier also caps <strong>instance hours</strong> (750/month, shared across your workspace),{" "}
            <strong>bandwidth</strong> (5GB/month) and <strong>build minutes</strong> (500/month) — none of those are
            visible from inside the app itself. Check them occasionally at{" "}
            <a
              href="https://dashboard.render.com"
              target="_blank"
              rel="noreferrer"
              className="text-brand-plum underline"
            >
              dashboard.render.com
            </a>
            . Supabase bandwidth/egress is similarly only visible at{" "}
            <a
              href="https://supabase.com/dashboard"
              target="_blank"
              rel="noreferrer"
              className="text-brand-plum underline"
            >
              supabase.com/dashboard
            </a>
            .
          </p>
        </div>
      </main>
    </>
  );
}
