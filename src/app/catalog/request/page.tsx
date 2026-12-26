export const dynamic = "force-dynamic";

import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { ClientBrandShell } from "@/components/client-brand";
import { RequestClient } from "./RequestClient";

export default async function CatalogRequestPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  const items = await prisma.item.findMany({
    where: { organizationId: DEFAULT_ORG_ID, active: true },
    select: { id: true, name: true, dailyRate: true, imageUrl: true },
  });

  return (
    <ClientBrandShell maxWidthClassName="max-w-xl">
      <RequestClient
        items={items.map((i) => ({
          id: i.id,
          name: i.name,
          dailyRate: i.dailyRate ? i.dailyRate.toString() : null,
          imageUrl: i.imageUrl,
        }))}
        error={Boolean(error)}
      />
    </ClientBrandShell>
  );
}
