// No email provider account was available while building this. When
// RESEND_API_KEY is set, this sends a real email via Resend's REST API;
// otherwise it's a no-op that callers treat as "simulated" (see
// reminders.ts), so the rest of the reminder pipeline is still testable.
//
// Deliverability note: sending from an unverified domain is the single
// biggest reason transactional email lands in spam. RESEND_FROM_EMAIL must
// be an address on a domain verified in Resend (SPF/DKIM/DMARC records
// added at the registrar) — see README "Email deliverability" — otherwise
// Resend will either reject the send or it will land in junk regardless of
// how the message itself is written.
export async function sendEmail(opts: {
  to: string;
  subject: string;
  body: string;
  html?: string;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;

  const fromAddress = process.env.REMINDER_FROM_EMAIL ?? "noreply@stoneorchidrentals.com";
  const replyTo = process.env.REMINDER_REPLY_TO ?? "contact@stoneorchidrentals.com";

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `Stone Orchid Rentals <${fromAddress}>`,
      reply_to: replyTo,
      to: opts.to,
      subject: opts.subject,
      text: opts.body,
      html: opts.html ?? undefined,
    }),
  });

  return res.ok;
}

export const EMAIL_CONFIGURED = Boolean(process.env.RESEND_API_KEY);

const BRAND_PLUM = "#361722";
const BRAND_GOLD = "#b8894f";
const LOGO_URL =
  "https://images.squarespace-cdn.com/content/v1/67180d349302aa03f9d86b36/462ba248-8b88-45c7-9242-edfdde006d88/Stone_Orchid_Header_Logo_480.png?format=100w";

/**
 * Shared branded HTML wrapper for client-facing transactional emails
 * (invoice sent, payment received). Plain, simple table-based layout —
 * email clients render inline styles far more reliably than modern CSS.
 */
export function brandedEmailHtml(opts: { heading: string; bodyHtml: string; ctaLabel?: string; ctaUrl?: string }) {
  const { heading, bodyHtml, ctaLabel, ctaUrl } = opts;
  return `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:0;background-color:#f8edf8;font-family:Georgia,'Times New Roman',serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8edf8;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" style="max-width:480px;background-color:#ffffff;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="background-color:${BRAND_PLUM};padding:28px 32px;text-align:center;">
                <img src="${LOGO_URL}" width="56" height="56" alt="Stone Orchid Rentals" style="border-radius:50%;display:block;margin:0 auto 10px;" />
                <span style="color:#ffffff;font-size:18px;letter-spacing:0.02em;">Stone Orchid Rentals</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <h1 style="margin:0 0 16px;color:${BRAND_PLUM};font-size:22px;">${heading}</h1>
                <div style="color:#333333;font-size:15px;line-height:1.6;font-family:Arial,Helvetica,sans-serif;">
                  ${bodyHtml}
                </div>
                ${
                  ctaLabel && ctaUrl
                    ? `<div style="text-align:center;margin-top:28px;">
                        <a href="${ctaUrl}" style="display:inline-block;background-color:${BRAND_PLUM};color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:999px;font-family:Arial,Helvetica,sans-serif;font-size:15px;">${ctaLabel}</a>
                      </div>`
                    : ""
                }
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px 28px;text-align:center;">
                <span style="color:${BRAND_GOLD};font-size:12px;font-family:Arial,Helvetica,sans-serif;">Stone Orchid Rentals · Orlando &amp; Central Florida</span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
