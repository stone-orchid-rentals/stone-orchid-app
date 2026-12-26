import { ClientBrandShell, BrandHeading } from "@/components/client-brand";

export default function ThanksPage() {
  return (
    <ClientBrandShell>
      <div className="space-y-3 text-center">
        <BrandHeading>Thank You!</BrandHeading>
        <p className="text-brand-plum/70">We received your inquiry and will be in touch soon.</p>
      </div>
    </ClientBrandShell>
  );
}
