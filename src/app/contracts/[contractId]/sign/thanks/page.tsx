import { ClientBrandShell, BrandHeading } from "@/components/client-brand";

export default function SignedThanksPage() {
  return (
    <ClientBrandShell>
      <div className="space-y-3 text-center">
        <BrandHeading>Signed!</BrandHeading>
        <p className="text-brand-plum/70">Thanks — your signed agreement has been recorded.</p>
      </div>
    </ClientBrandShell>
  );
}
