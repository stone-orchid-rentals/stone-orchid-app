"use server";

import { runReminders } from "@/lib/reminders";
import { revalidatePath } from "next/cache";

export async function runRemindersNow() {
  await runReminders();
  revalidatePath("/reminders");
}
