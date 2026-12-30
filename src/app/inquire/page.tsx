import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { toDateOnly } from "@/lib/availability";
import { redirect } from "next/navigation";
import { ClientBrandShell, BrandHeading, brandButtonClass, brandInputClass } from "@/components/client-brand";
import { HoneypotField, isBot } from "@/lib/honeypot";

// Public-facing lead form meant to be linked from the Squarespace "Inquire"
// page (Squarespace's own form webhooks are limited/third-party-dependent,
// so this page lives on our own domain instead). It only captures the lead
// as an INQUIRY booking with no items yet — staff pick items internally.
async function submitInquiry(formData: FormData) {
  "use server";

  if (isBot(formData)) {
    redirect("/inquire/thanks");
  }

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const eventName = String(formData.get("eventName") ?? "").trim();
  const venue = String(formData.get("venue") ?? "").trim();
  const startRaw = String(formData.get("startDate") ?? "");
  const notes = String(formData.get("notes") ?? "").trim();

  if (!name || !email || !startRaw) {
    redirect("/inquire?error=1");
  }

  const start = toDateOnly(startRaw);

  const client = await prisma.client.create({
    data: { organizationId: DEFAULT_ORG_ID, name, email, phone: phone || undefined },
  });

  await prisma.booking.create({
    data: {
      organizationId: DEFAULT_ORG_ID,
      clientId: client.id,
      eventName: eventName || undefined,
      venue: venue || undefined,
      startDate: start,
      endDate: start,
      status: "INQUIRY",
      notes: notes || undefined,
    },
  });

  redirect(`/inquire/thanks?name=${encodeURIComponent(name)}`);
}

export default async function InquirePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <ClientBrandShell>
      <div className="space-y-2 text-center">
        <BrandHeading>Request a Quote</BrandHeading>
        <p className="text-sm text-brand-plum/70">
          Tell us about your event and we&apos;ll follow up with availability and pricing.
        </p>
      </div>

      {error && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          Please fill in your name, email, and event date.
        </div>
      )}

      <form action={submitInquiry} className="mt-8 space-y-4">
        <HoneypotField />
        <label className="block text-sm text-brand-plum/70">
          Your name
          <input name="name" required placeholder="Jane Smith" className={`mt-1 ${brandInputClass}`} />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm text-brand-plum/70">
            Email
            <input name="email" type="email" required placeholder="you@email.com" className={`mt-1 ${brandInputClass}`} />
          </label>
          <label className="block text-sm text-brand-plum/70">
            Phone
            <input name="phone" placeholder="(555) 555-5555" className={`mt-1 ${brandInputClass}`} />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm text-brand-plum/70">
            Event type
            <input name="eventName" placeholder="e.g. Wedding" className={`mt-1 ${brandInputClass}`} />
          </label>
          <label className="block text-sm text-brand-plum/70">
            Event date
            <input name="startDate" type="date" required className={`mt-1 ${brandInputClass}`} />
          </label>
        </div>

        <label className="block text-sm text-brand-plum/70">
          Venue / location
          <input name="venue" placeholder="Where's it happening?" className={`mt-1 ${brandInputClass}`} />
        </label>

        <label className="block text-sm text-brand-plum/70">
          Tell us about your vision
          <textarea
            name="notes"
            placeholder="Colors, style, guest count, anything that helps us plan..."
            className={`mt-1 ${brandInputClass}`}
            rows={3}
          />
        </label>

        <button type="submit" className={`${brandButtonClass} w-full`}>
          Send Inquiry
        </button>
      </form>
    </ClientBrandShell>
  );
}
