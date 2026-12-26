import { NextResponse } from "next/server";
import { runReminders } from "@/lib/reminders";

// Meant to be hit by an external scheduler (Railway cron, GitHub Actions
// schedule, etc.) once a day. Safe to call more often than that — each
// reminder type has its own cooldown so it won't re-fire on every call.
export async function POST() {
  const results = await runReminders();
  return NextResponse.json({ ran: results.length, results });
}
