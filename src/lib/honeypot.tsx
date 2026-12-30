/** Field name for the hidden honeypot input on public forms. Real visitors never see or fill it; bots that auto-fill every field do. */
export const HONEYPOT_FIELD = "company_website";

/** True if the honeypot field was filled in, meaning the submission is almost certainly automated. */
export function isBot(formData: FormData): boolean {
  return String(formData.get(HONEYPOT_FIELD) ?? "").trim().length > 0;
}

/** Hidden input to drop into a public form. Positioned off-screen rather than display:none, since some bots skip display:none fields. */
export function HoneypotField() {
  return (
    <input
      type="text"
      name={HONEYPOT_FIELD}
      tabIndex={-1}
      autoComplete="off"
      aria-hidden="true"
      className="absolute -left-[9999px] h-0 w-0 opacity-0"
    />
  );
}
