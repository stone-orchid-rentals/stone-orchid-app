export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";

// Public page — no staff login required. Meant to be linked from the
// Squarespace site (e.g. in a post-event email, or a "Leave a review /
// refer a friend" button) so past clients have one simple place to do both.
export default async function ReferPage() {
  const org = await prisma.organization.findUniqueOrThrow({ where: { id: DEFAULT_ORG_ID } });

  const shareText = encodeURIComponent(
    `I used ${org.name} for my event and loved them — thought you might too!`
  );
  const shareUrl = encodeURIComponent("https://stoneorchidrentals.com");

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-8 p-8 text-center">
      <div>
        <h1 className="font-brand-heading text-3xl font-semibold text-brand-plum">Thank you!</h1>
        <p className="mt-2 text-gray-600">
          It means a lot that you chose {org.name}. A couple small ways to help us out, if you have a minute:
        </p>
      </div>

      {org.reviewLink && (
        <a
          href={org.reviewLink}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full rounded-full bg-brand-plum px-6 py-3 font-medium text-white shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg"
        >
          ⭐ Leave us a review
        </a>
      )}

      <div className="w-full space-y-3 rounded-2xl border border-brand-plum/10 bg-brand-blush/20 p-5">
        <p className="font-brand-heading font-medium text-brand-plum">Know someone getting married or planning an event?</p>
        <p className="text-sm text-gray-600">Send them our way — we'd love to help them too.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <a
            href={`mailto:?subject=${encodeURIComponent(`Check out ${org.name}`)}&body=${shareText}%20${shareUrl}`}
            className="rounded-full border border-brand-plum/20 px-4 py-2 text-sm font-medium text-brand-plum transition-colors hover:bg-brand-blush/40"
          >
            Email a friend
          </a>
          <a
            href={`sms:?body=${shareText}%20${shareUrl}`}
            className="rounded-full border border-brand-plum/20 px-4 py-2 text-sm font-medium text-brand-plum transition-colors hover:bg-brand-blush/40"
          >
            Text a friend
          </a>
        </div>
      </div>
    </main>
  );
}
