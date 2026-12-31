# Stone Orchid Rentals — build plan

## Phase 0 (done): inventory + availability-aware booking
- Data model: Organization, Item, Client, Booking, BookingItem, plus
  placeholder Contract/Invoice models for later phases.
- Inventory list + per-item 90-day availability calendar (`/inventory`).
- Internal booking request form (`/book`) that blocks double-booking:
  availability is checked inside the same DB transaction that creates the
  booking, so two concurrent requests for the last unit can't both succeed.
- Public-facing inquiry form (`/inquire`) meant to be linked from the
  Squarespace "Inquire" page — see "Squarespace integration" below.
- Bookings list + detail page (`/bookings`).

## Phase 1 (done): contracts + e-signature
- `Contract` model stores a text snapshot of the rendered rental agreement
  (`src/lib/contract.ts`) at generation time, so later edits to the booking
  don't retroactively change what the client already signed.
- Staff flow: booking detail page → "Generate contract" → contract page
  (`/contracts/[id]`) shows the agreement text and a "Mark as sent to client"
  button plus the client-facing signing link to copy/paste into an email.
- Client flow: public signing page (`/contracts/[id]/sign`, no login) shows
  the agreement and a "type your full legal name to sign" form. This is a
  minimal in-app e-signature (typed name + timestamp + IP logged on the
  Contract row) rather than a third-party e-sign API — good enough to start;
  swap in Documenso/SignWell/Dropbox Sign later if you want an
  ESIGN-Act-grade audit trail or the client wants a "real" signature box.
  Re-visiting the sign link after signing shows "already signed" instead of
  letting it be re-signed.
- Booking status auto-advances: generating a contract doesn't change status,
  "mark as sent" moves INQUIRY → CONTRACT_SENT, and the client signing moves
  CONTRACT_SENT → CONTRACT_SIGNED. Verified end-to-end in the dev server.
- **PDF export (done in Phase 5)**: "Download PDF" link on the contract page
  (`/contracts/[id]/pdf`) renders the agreement text to a real PDF with
  `pdf-lib`, including the signature block once signed.
- **Editable template (done in Phase 5)**: `/settings/contract-template`
  lets staff edit the agreement text with `{{placeholders}}` (client name,
  event, venue, dates, items), stored on the `Organization` row. Existing
  contracts keep their own stored snapshot, so editing the template never
  changes a contract already generated.

## Phase 2 (done): invoicing + Stripe payments
- `Invoice` + `InvoiceLineItem` models. Line items are a snapshot (qty ×
  dailyRate × rental days) taken at generation time, same pattern as
  contracts, so a later rate change doesn't alter an invoice already sent.
- Staff flow: booking detail → "Generate invoice" → invoice page
  (`/invoices/[id]`) shows line items and total, "Mark as sent to client",
  and the client payment link.
- Client flow: `startInvoicePayment` creates a real Stripe Checkout Session
  and redirects there **when `STRIPE_SECRET_KEY` is set**. No Stripe account
  was available while building this, so without that key it falls back to
  an in-app `/invoices/[id]/pay` stand-in page ("simulate successful
  payment") that exercises the exact same status-update path a real
  Stripe webhook would. A real webhook handler is already wired at
  `/api/stripe/webhook` for `checkout.session.completed`, using
  `STRIPE_WEBHOOK_SECRET` to verify the signature.
- **To go live with real Stripe test-mode payments**: create a Stripe
  account (or use an existing one), copy its test Secret key into
  `STRIPE_SECRET_KEY` in `.env`, and point a webhook endpoint at
  `/api/stripe/webhook` with its signing secret in `STRIPE_WEBHOOK_SECRET`.
  No code changes needed — the app detects the key and switches over.
- Booking status auto-advances SENT invoice → client pays (real or
  simulated) → booking status PAID. Verified end-to-end in the dev server
  using the simulate-payment stand-in (generated an invoice for $540,
  marked it sent, paid it, confirmed invoice and booking both flipped to
  PAID, and confirmed the pay link blocks a second payment afterward).
- **Manual line items (done in Phase 5)**: staff can add a custom line item
  (delivery fee, discount, etc.) to a DRAFT invoice; the total recalculates
  automatically.
- **Partial payments/deposits (done in Phase 5)**: a "Record a manual/offline
  payment" form on the invoice page adds to `amountPaid` for cash/check/
  deposit payments taken outside Stripe. The invoice moves to
  PARTIALLY_PAID until the full balance is recorded, at which point it (and
  the booking) move to PAID — same end state the Stripe/simulate-payment
  flow reaches. Both the real Stripe Checkout flow and the simulate-payment
  stand-in now charge/settle the *remaining balance*
  (`amountDue - amountPaid`), not always the full invoice total, so they
  compose correctly with a prior manual payment.

## Phase 3 (done): scheduling / workflow automation
- Status dashboard (`/dashboard`): bookings grouped by stage (inquiry,
  contract sent, contract signed/unpaid, paid/needs delivery,
  delivered/needs return, returned/complete).
- Delivery/return checklist on the booking page: "Mark delivered" and "Mark
  returned" buttons (shown only when the booking is in the right status),
  each with an optional notes field (damage notes, who signed for it, etc.)
  stored on the booking and auto-advancing status (PAID/CONTRACT_SIGNED →
  DELIVERED → RETURNED).
- Automated reminders (`src/lib/reminders.ts`): scans all active bookings
  for four conditions — contract sent but unsigned 3+ days, invoice sent
  but unpaid with the event within 7 days, delivery due within 2 days and
  not yet marked delivered, and return overdue (event ended, not marked
  returned). Each reminder type has its own cooldown so re-running doesn't
  re-fire the same reminder.
- Same pattern as Stripe: no email provider account was available while
  building this, so `src/lib/email.ts` sends a real email via Resend's API
  **when `RESEND_API_KEY` is set**, and otherwise just records the
  reminder as "simulated" in the `Reminder` table — the detection and
  cooldown logic is real either way, only the actual send is stubbed.
- `/reminders` page: manual "Run reminders now" button (for testing) plus a
  log of recent reminders with their simulated/emailed status.
  `POST /api/reminders/run` is the same logic for a real scheduler (Railway
  cron, GitHub Actions schedule, etc.) to hit once a day — safe to call
  more often since cooldowns prevent duplicates.
- **To send real reminder emails**: get a Resend (or similar) account, set
  `RESEND_API_KEY` (and optionally `REMINDER_FROM_EMAIL`) in `.env`. No code
  changes needed.
- Verified end-to-end in the dev server: seeded one test booking per
  condition (unsigned contract from 4 days ago, unpaid invoice with event
  in 3 days, paid booking with event in 1 day, delivered booking whose
  event ended 2 days ago), ran reminders and got exactly the 4 expected
  reminders, ran again and got 0 new ones (cooldown working), and confirmed
  the scheduler-facing API route behaves the same way. Test data cleaned
  up afterward. Also verified the delivery/return checklist live on the
  seeded Rivera Wedding booking (PAID → DELIVERED → RETURNED, with notes).

## Phase 4 (done): client CRM
- Searchable client list (`/clients`): matches name, email, or phone;
  each row shows lifetime value (sum of `amountPaid` across all their
  bookings' invoices) and the last booking's event date.
- Client detail page (`/clients/[id]`): contact info, three quick stats
  (booking count, lifetime value, last event date), full booking history
  with links into each booking, and the notes timeline (using the
  `ClientNote` model that already existed from Phase 0) with a simple
  add-note form.
- Booking detail pages now link the client name through to their client
  page, so staff can jump from "what's this booking" to "who is this
  client and what's their history" in one click.
- Verified end-to-end in the dev server: confirmed lifetime value on the
  list and detail pages both match the $540 paid invoice from the Rivera
  Wedding booking, added a note and confirmed it shows in the timeline,
  tested search (a matching term filters correctly, a non-matching one
  returns "No clients found"), and seeded a client with zero bookings to
  confirm the empty states ($0.00 lifetime, "—" last event, "No bookings
  yet") render cleanly before cleaning up the test data.
- **Contact-info editing (done in Phase 5)**: a collapsible "Contact info"
  form on the client detail page lets staff update name/email/phone.
- **Duplicate merging (done in Phase 5)**: a "Merge a duplicate client into
  this one" form picks another client record, moves all of its bookings and
  notes onto this one, and deletes the duplicate. Irreversible — says so in
  the UI.

## Phase 5 (done): the remaining items from phases 1, 2 and 4, plus a pre-launch auth gate
- Contract PDF export + editable template — see Phase 1 above.
- Invoice manual line items + partial payments/deposits — see Phase 2 above.
- Client contact-info editing + duplicate merging — see Phase 4 above.
- **Shared-password auth gate** (`src/proxy.ts`, Next 16's renamed
  `middleware`): off by default (no `APP_PASSWORD` set, as in local dev —
  every route is open, same as before). Set `APP_PASSWORD` in `.env` to turn
  it on: every staff route redirects to `/login` until the right password is
  submitted, which sets an httpOnly cookie for 30 days. Client-facing pages
  stay open without a password since clients have none — they're reached
  only via an emailed, unguessable per-record link: `/inquire`, a contract's
  `/sign` page and PDF download, and an invoice's `/pay` page.
- Verified end-to-end in the dev server: with `APP_PASSWORD` set, confirmed
  `/bookings` redirects to `/login` (and a fresh `curl` with no cookie gets a
  307), confirmed a wrong password is rejected, confirmed the right password
  sets the cookie and unlocks the app, and confirmed `/inquire` stays
  reachable (200) the whole time. Reverted `APP_PASSWORD` afterward so local
  dev stays open by default.
- All phase 5 test data (a test booking/client/contract/invoice, a seeded
  duplicate client, and the temporary `APP_PASSWORD` test value) was cleaned
  up afterward.

## Phase 6 (done): client-facing design pass
Everything through Phase 5 used plain Tailwind defaults (black buttons, gray
borders, system fonts) — fine for an internal tool, not for the pages your
actual clients see. This phase brought the real Stone Orchid Rentals brand
(pulled live from stoneorchidrentals.com: Cormorant Garamond headings, DM
Sans body, deep plum `#361722` / blush `#f8edf8` palette, pill-shaped
buttons, the real header logo) to every page a client reaches without a
staff password:
- `/inquire` + `/inquire/thanks`
- a contract's `/sign` and `/sign/thanks` pages
- an invoice's `/pay` page
- New shared component `src/components/client-brand.tsx`
  (`ClientBrandShell`, `BrandHeading`, and button/input/card style constants)
  so all of the above share one consistent look instead of being styled
  one-off. Internal staff pages (bookings, dashboard, clients, the staff-side
  contract/invoice views, etc.) are deliberately untouched — they're not
  what clients see, so they keep the plain functional styling.
- Verified end-to-end in the dev server: screenshotted `/inquire`, a
  contract sign page, and an invoice pay page against the real site's look;
  actually signed a test contract and confirmed the signed/thanks page
  render; confirmed `/bookings` (a staff page) is visually unchanged. Test
  data cleaned up afterward.
- Not done: the Squarespace site itself wasn't touched, and the staff-facing
  pages still use plain Tailwind styling (by design — see above).

## Phase 7 (done): inventory upgrade, bank reconciliation, staff design pass, auto-send emails
- **Inventory**: items now carry photos (uploaded to `public/uploads/items`),
  dimensions, material, storage location, replacement cost, a condition
  flag (Good / Needs cleaning / Needs repair / Retired) with notes, and an
  optional low-stock alert threshold. `/inventory` shows an alerts banner
  for anything needing attention or running low in the next 14 days.
  `/inventory/new` and `/inventory/[id]/edit` are full add/edit forms (with
  photo upload and a "deactivate" option); `/inventory/bulk` adds CSV
  export and CSV bulk add/update (matches existing items by name).
- **Bank reconciliation** (`/bank`): no live bank connection — upload a CSV
  exported from your bank's website (most bank exports work as-is; columns
  are matched by name: date/description/amount). Each transaction can be
  matched to an open invoice, which applies it as a payment (supports
  partial matches, same logic as a manual invoice payment) — or deleted if
  it's not a client payment (e.g. an ATM withdrawal).
- **Automatic email sending**: "Mark as sent to client" on a contract or
  invoice now actually emails the client their signing/payment link via
  `src/lib/email.ts` **when `RESEND_API_KEY` is set and the client has an
  email on file** — otherwise it still works exactly as before (status
  updates, link is there to copy/paste manually), with the page telling
  staff which case they're in.
- **Staff-side design pass**: a shared `StaffNav` header (logo, wordmark,
  nav links) was added to every staff page, top-level and detail (a
  booking, a client, an item, a contract, an invoice), and the plain
  black/blue styling across the whole staff side was swapped for the brand
  plum color.
- Verified end-to-end in the dev server: added an item with a photo, edited
  condition/low-stock fields, bulk-imported a CSV (1 created, 1 updated),
  exported a CSV, ran a full bank-CSV-import → match → invoice-auto-paid
  flow, and confirmed "mark as sent" doesn't error with no email provider
  configured (the expected state right now). Test data cleaned up
  afterward.
- Not done / blocked:
  - **Google Calendar two-way sync** — scoped but not built. This needs a
    Google Cloud project before any code can be meaningfully written or
    tested (even generating an OAuth sign-in link requires a real client
    ID). To build it: create a Google Cloud project at
    [console.cloud.google.com](https://console.cloud.google.com), enable
    the **Google Calendar API**, configure an OAuth consent screen (internal
    testing is fine for just your own team), and create an **OAuth 2.0
    Client ID** (type: Web application) with a redirect URI of
    `http://localhost:3000/api/calendar/callback` for local dev (add the
    production URL too once deployed). Send the Client ID and Client Secret
    and I'll build: an OAuth connect flow, pushing each booking's
    delivery/pickup dates onto a shared calendar on create/update, and
    pulling other events from that calendar to flag scheduling conflicts.
  - A real bank connection (Plaid) — CSV import covers the reconciliation
    need for now; revisit if the manual export/upload step becomes a
    burden.

## All phases are now done.
Remaining open items across the whole build, collected in one place:
- Stripe: real test-mode payments need `STRIPE_SECRET_KEY` /
  `STRIPE_WEBHOOK_SECRET` (a Stripe account wasn't available while building
  this — see Phase 2). Only the Stripe Checkout redirect itself is stubbed;
  the invoice/payment logic (including partial payments) is fully real.
- Reminders / contract / invoice emails: real sending needs
  `RESEND_API_KEY` (see Phase 3 and Phase 7).
- Calendar: Google Calendar sync needs a Google Cloud OAuth client — see
  Phase 7 above for exact setup steps.
- Auth: set `APP_PASSWORD` before this goes live on the public internet (see
  Phase 5 and "Hosting / deploy" below) — it's a single shared password, not
  per-user accounts; fine for a small team, worth revisiting if that
  changes.

## Phase 8 (done): real inventory import, HoneyBook-style item picker, G&G Corner partner portal
- **Real inventory**: imported the live catalog from stoneorchidrentals.com
  (36 items with real photos, via Squarespace's `?format=json-pretty` JSON
  API on each collection page) — quantities/pricing are still placeholders
  for staff to fill in by hand.
- **Visual item picker** (`src/components/ItemPicker.tsx`, also used in
  `/book`): photo grid with search + category filter, replacing the old
  plain `<select>` dropdown everywhere staff pick items for a proposal or
  booking.
- Image-crop sweep: every product photo across the app (inventory, catalog,
  proposals, bookings, photo-upload previews) switched from `object-cover`
  (cropped) to `object-contain` on a soft blush backdrop.
- Accounting CSV export (`/reports/revenue` → "Export for accounting").
- **Delivery & pickup day view** (`/deliveries`): a per-day list of what's
  going out and what's coming back, with a packing-list link for each.
- Empty states: a shared `EmptyState` component, applied to every top-level
  "first load" list page (bookings, clients, proposals, homepage, reminders,
  deliveries).
- **Per-unit asset tagging**: `ItemUnit`/`BookingItemUnit` models let staff
  tag individual physical pieces (e.g. "Chair #14") with their own condition
  and assign specific tagged units to a booking, surfaced on the packing
  list.
- **Lead-nurture reminders**: the existing reminder system now also covers
  stale inquiries (2+ days, no response) and sent-but-unanswered proposals
  (3+ days), not just booking-lifecycle reminders.
- **G&G Corner** (`/partner`, gated by its own `PARTNER_PASSWORD`): a
  referral partner (e.g. a florist who books your inventory alongside her
  own packages) enters her own weddings directly — marked Tentative or
  Final, with a live-availability item picker (`getMinAvailableQtyBulk` in
  `src/lib/availability.ts`, counting both real bookings and other partner
  holds against the total) and a pricing-notes field. Her entries show on
  the staff calendar (🌸, dashed = tentative); once Final, "Convert to
  proposal" turns it into a normal staff `Proposal` pre-filled with her
  items, which staff then price/send like any other. Final-and-unconverted
  entries also surface on the homepage so none get missed.
- Verified end-to-end in the dev server for each item above; all test data
  cleaned up afterward.
- **To use G&G Corner**: set `PARTNER_PASSWORD` in `.env` (and in Netlify
  for production) before sharing the `/partner` link with the partner — see
  the comment next to `APP_PASSWORD` in `.env`.

## Squarespace integration (ongoing, not a separate phase)
Squarespace's own form webhooks only work for form/newsletter/cover-page
blocks and need Zapier as a relay even then — no native "new submission"
webhook. Two options, not mutually exclusive:
1. **What's built now**: replace the Squarespace "Inquire" page's form with a
   button/link to this app's own `/inquire` page. Zero extra cost, no
   Zapier dependency, full control over the fields and validation.
2. **Later, if you want the lead to literally stay on your Squarespace
   domain**: keep a Squarespace form block and relay it via Zapier (New Form
   Submission → Webhooks by Zapier → POST to an API route here). Costs a
   Zapier plan with the webhook action; only worth it if the hosted-elsewhere
   inquiry page is a dealbreaker for your site's look and feel.

## Hosting / deploy (when ready to go live)
- Push to a GitHub repo, deploy to Railway (Postgres + the Next.js app) or
  Vercel (app) + Railway/Neon (Postgres). Swapping SQLite → Postgres is a
  one-line change to `prisma/schema.prisma`'s `provider` plus the
  `DATABASE_URL`; no model changes needed.
- Auth is built (Phase 5): set `APP_PASSWORD` in the production environment
  before this is reachable from the public internet, since `/inquire` posts
  into the same database as the internal booking tools.
