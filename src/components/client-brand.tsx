import type { ReactNode } from "react";

const LOGO_URL =
  "https://images.squarespace-cdn.com/content/v1/67180d349302aa03f9d86b36/462ba248-8b88-45c7-9242-edfdde006d88/Stone_Orchid_Header_Logo_480.png?format=500w";

/**
 * Page shell for every client-facing page (inquiry form, contract signing,
 * invoice payment) — matches stoneorchidrentals.com: blush background, the
 * real header logo, Cormorant Garamond headings over DM Sans body text.
 */
export function ClientBrandShell({
  children,
  maxWidthClassName = "max-w-lg",
}: {
  children: ReactNode;
  maxWidthClassName?: string;
}) {
  return (
    <div className="min-h-screen bg-brand-blush font-brand-body text-brand-plum">
      <div className="flex flex-col items-center px-4 py-14 sm:py-20">
        <img
          src={LOGO_URL}
          alt="Stone Orchid Rentals"
          className="mb-8 h-28 w-28 rounded-full object-cover shadow-sm"
        />
        <div className={`w-full ${maxWidthClassName} rounded-2xl border border-brand-plum/10 bg-white p-8 shadow-sm sm:p-10`}>
          {children}
        </div>
        <p className="mt-10 text-xs tracking-wide text-brand-plum/50">
          Stone Orchid Rentals · Orlando &amp; Central Florida
        </p>
      </div>
    </div>
  );
}

export function BrandHeading({ children }: { children: ReactNode }) {
  return <h1 className="font-brand-heading text-3xl font-semibold text-brand-plum sm:text-4xl">{children}</h1>;
}

export const brandButtonClass =
  "inline-flex items-center justify-center rounded-full bg-brand-plum px-8 py-3 font-brand-heading text-lg text-white transition-colors hover:bg-brand-plum-light disabled:opacity-50";

export const brandInputClass =
  "w-full rounded-lg border border-brand-plum/20 bg-white px-4 py-3 text-brand-plum placeholder:text-brand-plum/40 focus:border-brand-plum/50 focus:outline-none";

export const brandCardClass = "rounded-xl border border-brand-plum/10 bg-brand-cream/60 p-4";
