export const dynamic = "force-dynamic";

import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { DEFAULT_CONTRACT_TEMPLATE } from "@/lib/contract";
import { saveContractTemplate, resetContractTemplate } from "./actions";
import { StaffNav } from "@/components/staff-nav";

export default async function ContractTemplatePage() {
  const org = await prisma.organization.findUniqueOrThrow({ where: { id: DEFAULT_ORG_ID } });
  const isCustom = org.contractTemplate !== null;

  return (
    <>
      <StaffNav />
    <main className="mx-auto max-w-2xl p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Contract template</h1>
        <Link href="/" className="text-sm text-gray-500 hover:underline">
          ← Home
        </Link>
      </div>

      <p className="text-sm text-gray-500">
        Edit the rental agreement text new contracts are generated from. Available placeholders:{" "}
        <code className="font-mono text-xs">
          {"{{organizationName}} {{clientName}} {{eventName}} {{venue}} {{startDate}} {{endDate}} {{items}}"}
        </code>
        . Existing contracts already generated are unaffected — each one stores its own text snapshot.
      </p>

      <form action={saveContractTemplate} className="space-y-3">
        <textarea
          name="template"
          defaultValue={org.contractTemplate ?? DEFAULT_CONTRACT_TEMPLATE}
          rows={20}
          className="w-full rounded border p-3 font-mono text-sm"
        />
        <div className="flex gap-2">
          <button type="submit" className="rounded-lg bg-brand-plum px-4 py-2 text-sm text-white">
            Save template
          </button>
        </div>
      </form>

      {isCustom && (
        <form action={resetContractTemplate}>
          <button type="submit" className="text-sm text-gray-500 hover:underline">
            Reset to default template
          </button>
        </form>
      )}
    </main>
    </>
  );
}
