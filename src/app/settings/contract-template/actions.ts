"use server";

import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { revalidatePath } from "next/cache";

export async function saveContractTemplate(formData: FormData) {
  const template = String(formData.get("template") ?? "");
  await prisma.organization.update({
    where: { id: DEFAULT_ORG_ID },
    data: { contractTemplate: template },
  });
  revalidatePath("/settings/contract-template");
}

export async function resetContractTemplate() {
  await prisma.organization.update({
    where: { id: DEFAULT_ORG_ID },
    data: { contractTemplate: null },
  });
  revalidatePath("/settings/contract-template");
}
