// No email provider account was available while building this. When
// RESEND_API_KEY is set, this sends a real email via Resend's REST API;
// otherwise it's a no-op that callers treat as "simulated" (see
// reminders.ts), so the rest of the reminder pipeline is still testable.
export async function sendEmail(opts: { to: string; subject: string; body: string }): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.REMINDER_FROM_EMAIL ?? "noreply@stoneorchidrentals.com",
      to: opts.to,
      subject: opts.subject,
      text: opts.body,
    }),
  });

  return res.ok;
}

export const EMAIL_CONFIGURED = Boolean(process.env.RESEND_API_KEY);
