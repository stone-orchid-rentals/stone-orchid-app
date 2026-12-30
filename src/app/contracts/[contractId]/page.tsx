import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { sendContract } from "../../bookings/[bookingId]/contract-actions";
import { EMAIL_CONFIGURED } from "@/lib/email";
import { StaffNav } from "@/components/staff-nav";

export default async function ContractPage({
  params,
}: {
  params: Promise<{ contractId: string }>;
}) {
  const { contractId } = await params;
  const contract = await prisma.contract.findUnique({
    where: { id: contractId },
    include: { booking: { include: { client: true } } },
  });
  if (!contract) notFound();

  const signLink = `/contracts/${contract.id}/sign`;
  const STATUS_STYLES: Record<string, string> = {
    DRAFT: "bg-gray-100 text-gray-600",
    SENT: "bg-brand-blush text-brand-plum",
    SIGNED: "bg-green-100 text-green-700",
  };
  const [docTitle, ...docRest] = contract.content.split("\n");
  const docBody = docRest.join("\n").replace(/^\n+/, "");

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-2xl space-y-6 p-8">
        <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
          <h1 className="relative font-brand-heading text-2xl font-semibold">Contract</h1>
          <Link href={`/bookings/${contract.bookingId}`} className="relative text-sm text-white/70 transition-colors hover:text-white">
            ← Booking
          </Link>
        </div>

        <div className="flex items-center gap-3 text-sm">
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium shadow-sm ${STATUS_STYLES[contract.status]}`}>
            {contract.status}
          </span>
          {contract.status === "SIGNED" && contract.signedAt && (
            <span className="text-gray-500">
              Signed by {contract.signerName} on {contract.signedAt.toISOString().slice(0, 10)}
            </span>
          )}
          <a
            href={`/contracts/${contract.id}/pdf`}
            target="_blank"
            className="ml-auto text-brand-plum hover:underline"
          >
            Download PDF
          </a>
        </div>

        {contract.status === "DRAFT" && (
          <form action={sendContract.bind(null, contract.id)}>
            <button
              type="submit"
              className="rounded-full bg-brand-plum px-5 py-2.5 text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
            >
              Mark as sent to client
            </button>
          </form>
        )}

        {(contract.status === "SENT" || contract.status === "DRAFT") && (
          <div className="app-card space-y-1 border-l-4 border-l-brand-gold p-5 text-sm">
            <p>
              Client signing link:{" "}
              <Link href={signLink} className="font-mono text-brand-plum hover:underline">
                {signLink}
              </Link>
            </p>
            {EMAIL_CONFIGURED && contract.booking.client.email ? (
              <p className="text-gray-500">
                Marking this as sent emails this link to {contract.booking.client.email} automatically.
              </p>
            ) : (
              <p className="text-amber-700">
                {EMAIL_CONFIGURED
                  ? "This client has no email on file — copy this link to them manually."
                  : "No email provider configured yet — copy this link to the client manually (see README)."}
              </p>
            )}
          </div>
        )}

        <div className="app-card p-5">
          <p className="mb-3 text-center font-brand-heading text-lg font-semibold text-brand-plum">{docTitle}</p>
          <div className="max-h-80 overflow-y-auto rounded-lg border border-brand-plum/10 bg-brand-cream/30 p-4">
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-gray-700">{docBody}</pre>
          </div>
        </div>
      </main>
    </>
  );
}
