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

  return (
    <>
      <StaffNav />
      <main className="mx-auto max-w-2xl p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Contract</h1>
        <Link href={`/bookings/${contract.bookingId}`} className="text-sm text-gray-500 hover:underline">
          ← Booking
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-medium">{contract.status}</span>
        {contract.status === "SIGNED" && contract.signedAt && (
          <span className="text-sm text-gray-500">
            Signed by {contract.signerName} on {contract.signedAt.toISOString().slice(0, 10)}
          </span>
        )}
        <a href={`/contracts/${contract.id}/pdf`} target="_blank" className="ml-auto text-sm text-brand-plum hover:underline">
          Download PDF
        </a>
      </div>

      {contract.status === "DRAFT" && (
        <form action={sendContract.bind(null, contract.id)}>
          <button type="submit" className="rounded-lg bg-brand-plum px-4 py-2 text-white">
            Mark as sent to client
          </button>
        </form>
      )}

      {(contract.status === "SENT" || contract.status === "DRAFT") && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm">
          Client signing link: <Link href={signLink} className="font-mono text-brand-plum hover:underline">{signLink}</Link>
          {EMAIL_CONFIGURED && contract.booking.client.email ? (
            <p className="mt-1 text-gray-500">
              Marking this as sent emails this link to {contract.booking.client.email} automatically.
            </p>
          ) : (
            <p className="mt-1 text-gray-500">
              {EMAIL_CONFIGURED
                ? "This client has no email on file — copy this link to them manually."
                : "No email provider configured yet — copy this link to the client manually (see README)."}
            </p>
          )}
        </div>
      )}

      <pre className="whitespace-pre-wrap rounded-lg border bg-gray-50 p-4 text-sm font-sans">{contract.content}</pre>
      </main>
    </>
  );
}
