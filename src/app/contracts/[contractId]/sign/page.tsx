import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { signContract } from "../../../bookings/[bookingId]/contract-actions";
import { ClientBrandShell, BrandHeading, brandButtonClass, brandInputClass, brandCardClass } from "@/components/client-brand";
import { ClientJourney } from "@/components/ClientJourney";

export default async function SignContractPage({
  params,
  searchParams,
}: {
  params: Promise<{ contractId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { contractId } = await params;
  const { error } = await searchParams;
  const contract = await prisma.contract.findUnique({ where: { id: contractId } });
  if (!contract) notFound();

  const [docTitle, ...docRest] = contract.content.split("\n");
  const docBody = docRest.join("\n").replace(/^\n+/, "");

  if (contract.status === "SIGNED") {
    return (
      <ClientBrandShell maxWidthClassName="max-w-2xl">
        <div className="space-y-5 text-center">
          <ClientJourney current="Payment" />
          <BrandHeading>Already Signed</BrandHeading>
          <p className="text-brand-plum/70">
            This agreement was signed by {contract.signerName} on {contract.signedAt?.toISOString().slice(0, 10)}.
          </p>
        </div>
        <div className={`mt-6 ${brandCardClass}`}>
          <p className="mb-3 text-center font-brand-heading text-lg font-semibold text-brand-plum">{docTitle}</p>
          <div className="max-h-80 overflow-y-auto rounded-lg border border-brand-plum/10 bg-white p-4">
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-brand-plum/90">{docBody}</pre>
          </div>
        </div>
      </ClientBrandShell>
    );
  }

  return (
    <ClientBrandShell maxWidthClassName="max-w-2xl">
      <div className="space-y-5">
        <ClientJourney current="Contract" />
        <div className="text-center">
          <BrandHeading>Review &amp; Sign Agreement</BrandHeading>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          Please type your full name to sign.
        </div>
      )}

      <div className={`mt-6 ${brandCardClass}`}>
        <p className="mb-3 text-center font-brand-heading text-lg font-semibold text-brand-plum">{docTitle}</p>
        <div className="max-h-80 overflow-y-auto rounded-lg border border-brand-plum/10 bg-white p-4 shadow-inner">
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-brand-plum/90">{docBody}</pre>
        </div>
      </div>

      <form action={signContract} className="mt-6 space-y-3">
        <input type="hidden" name="contractId" value={contract.id} />
        <label className="block text-sm text-brand-plum/70">
          Type your full legal name to sign
          <input name="signerName" required placeholder="Full name" className={`mt-1 ${brandInputClass}`} />
        </label>
        <p className="text-xs text-brand-plum/50">
          By typing your name and clicking below, you agree to the terms above. This counts as your electronic
          signature.
        </p>
        <button type="submit" className={`${brandButtonClass} w-full`}>
          Sign Agreement
        </button>
      </form>
    </ClientBrandShell>
  );
}
