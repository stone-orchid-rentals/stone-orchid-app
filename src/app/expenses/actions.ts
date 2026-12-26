"use server";

import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { toDateOnly } from "@/lib/availability";
import { revalidatePath } from "next/cache";

export async function addExpense(formData: FormData) {
  const dateRaw = String(formData.get("date") ?? "");
  const category = String(formData.get("category") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const amountRaw = String(formData.get("amount") ?? "");
  const amount = parseFloat(amountRaw);

  if (!dateRaw || !category || !Number.isFinite(amount) || amount <= 0) return;

  await prisma.expense.create({
    data: {
      organizationId: DEFAULT_ORG_ID,
      date: toDateOnly(dateRaw),
      category,
      description: description || undefined,
      amount,
    },
  });
  revalidatePath("/expenses");
  revalidatePath("/reports/pnl");
}

export async function deleteExpense(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await prisma.expense.delete({ where: { id } });
  revalidatePath("/expenses");
  revalidatePath("/reports/pnl");
}
