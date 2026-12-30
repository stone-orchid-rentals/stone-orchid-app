export const dynamic = "force-dynamic";

import { ClientBrandShell, BrandHeading } from "@/components/client-brand";

export default async function ThanksPage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string }>;
}) {
  const { name } = await searchParams;
  const firstName = name?.split(/[\s&,]+/)[0];

  return (
    <ClientBrandShell>
      <div className="space-y-4 text-center">
        <BrandHeading>{firstName ? `Thank you, ${firstName}!` : "Thank You!"}</BrandHeading>
        <p className="text-brand-plum/70">
          We received your request and are already checking availability for your date.
        </p>
        <ul className="mx-auto mt-2 max-w-xs space-y-2 text-left text-sm text-brand-plum/70">
          <li className="flex gap-2">
            <span className="text-brand-gold">1.</span>
            We&apos;ll confirm availability and pricing for everything you selected.
          </li>
          <li className="flex gap-2">
            <span className="text-brand-gold">2.</span>
            You&apos;ll get a personalized proposal by email, usually within 1 business day.
          </li>
          <li className="flex gap-2">
            <span className="text-brand-gold">3.</span>
            Pick your package, sign, and pay online — no account needed.
          </li>
        </ul>
      </div>
    </ClientBrandShell>
  );
}
