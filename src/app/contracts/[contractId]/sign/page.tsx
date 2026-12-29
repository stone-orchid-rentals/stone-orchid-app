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
        <pre className={`mt-6 whitespace-pre-wrap text-sm font-sans text-brand-plum/90 ${brandCardClass}`}>
          {contract.content}
        </pre>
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

      <pre className={`mt-6 whitespace-pre-wrap text-sm font-sans text-brand-plum/90 ${brandCardClass}`}>
        {contract.content}
      </pre>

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
