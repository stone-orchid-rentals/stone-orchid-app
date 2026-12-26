"use server";

import { prisma } from "@/lib/prisma";
import { DEFAULT_ORG_ID } from "@/lib/org";
import { parseCsv } from "@/lib/csv";
import { applyInvoicePayment } from "../bookings/[bookingId]/invoice-actions";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

/**
 * Imports a bank statement CSV export (date, description, amount columns —
 * column names are matched case-insensitively so most bank exports work
 * as-is). No live bank connection: staff download the CSV from their bank
 * and upload it here periodically.
 */
export async function importBankCsv(formData: FormData) {
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) {
    redirect("/bank?error=no-file");
  }

  const text = await file.text();
  const rows = parseCsv(text);
  if (rows.length < 2) {
    redirect("/bank?error=empty");
  }

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const dateCol = header.findIndex((h) => h.includes("date"));
  const descCol = header.findIndex((h) => h.includes("desc") || h.includes("memo") || h.includes("payee"));
  const amountCol = header.findIndex((h) => h.includes("amount"));

  if (dateCol === -1 || amountCol === -1) {
    redirect("/bank?error=columns");
  }

  const importBatch = `${new Date().toISOString()}-${file.name}`;
  let imported = 0;

  for (const row of rows.slice(1)) {
    const dateRaw = row[dateCol]?.trim();
    const amountRaw = row[amountCol]?.trim().replace(/[$,]/g, "");
    if (!dateRaw || !amountRaw) continue;

    const date = new Date(dateRaw);
    const amount = parseFloat(amountRaw);
    if (Number.isNaN(date.getTime()) || Number.isNaN(amount)) continue;

    await prisma.bankTransaction.create({
      data: {
        organizationId: DEFAULT_ORG_ID,
        date,
        description: descCol !== -1 ? row[descCol]?.trim() || "" : "",
        amount,
        importBatch,
      },
    });
    imported++;
  }

  redirect(`/bank?success=1&imported=${imported}`);
}

export async function matchTransaction(transactionId: string, formData: FormData) {
  const invoiceId = String(formData.get("invoiceId") ?? "");
  if (!invoiceId) return;

  const txn = await prisma.bankTransaction.update({
    where: { id: transactionId },
    data: { matchedInvoiceId: invoiceId },
  });

  await applyInvoicePayment(invoiceId, Number(txn.amount));
  revalidatePath("/bank");
}

export async function unmatchTransaction(transactionId: string) {
  // Only clears the match link — does not reverse the payment already
  // applied to the invoice, since that may have since been spent/reconciled
  // elsewhere. Staff should adjust the invoice directly if the match was wrong.
  await prisma.bankTransaction.update({ where: { id: transactionId }, data: { matchedInvoiceId: null } });
  revalidatePath("/bank");
}

export async function deleteTransaction(transactionId: string) {
  await prisma.bankTransaction.delete({ where: { id: transactionId } });
  revalidatePath("/bank");
}
