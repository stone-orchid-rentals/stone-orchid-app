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
    <main className="mx-auto max-w-2xl space-y-6 p-8">
      <div className="app-gradient-plum relative flex items-center justify-between overflow-hidden rounded-2xl p-6 text-white shadow-[0_20px_40px_-20px_rgba(54,23,34,0.6)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-brand-gold-light/20 blur-2xl" />
        <h1 className="relative font-brand-heading text-2xl font-semibold">Contract template</h1>
        <Link href="/" className="relative text-sm text-white/70 transition-colors hover:text-white">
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
          className="app-card w-full p-3 font-mono text-sm focus:border-brand-gold focus:outline-none"
        />
        <div className="flex gap-2">
          <button
            type="submit"
            className="rounded-full bg-brand-plum px-4 py-2 text-sm text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg"
          >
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
