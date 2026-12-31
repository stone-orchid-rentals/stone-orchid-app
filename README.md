# Stone Orchid Rentals — internal app

Custom replacement for HoneyBook, built for this business specifically. See
[PLAN.md](./PLAN.md) for the phased roadmap.

## Running locally

```powershell
npm install
npm run db:seed   # only needed once, or after resetting the DB
npm run dev
```

Then open http://localhost:3000.

- `/` — home
- `/dashboard` — bookings grouped by stage
- `/inventory` — item list + availability calendars
- `/book` — internal booking request form (double-booking safe)
- `/bookings` — all bookings (open one for its contract, invoice, and
  delivery/return checklist)
- `/reminders` — manual "run reminders now" + recent reminder log
- `/clients` — searchable client list with lifetime value; open one for
  full booking history and a notes timeline
- `/inquire` — public-facing lead form (link this from the Squarespace
  "Inquire" page)
- `/settings/contract-template` — edit the rental agreement text new
  contracts are generated from
- `/inventory/new`, `/inventory/[id]/edit` — add/edit an item (photo,
  dimensions, material, storage, replacement cost, condition, low-stock
  threshold)
- `/inventory/bulk` — bulk CSV export/import for inventory
- `/bank` — upload a bank CSV export and match transactions to open
  invoices as payments

## Automatic emails

"Mark as sent to client" on a contract or invoice emails the client their
signing/payment link automatically once `RESEND_API_KEY` is set (see
"Reminders" below for the same setup) — otherwise it just updates the
status and shows the link for staff to copy/paste.

## Google Calendar

Not built yet — needs a Google Cloud OAuth client first. See PLAN.md's
Phase 7 for the exact setup steps and what to send over.

## Data

SQLite for local dev (`prisma/dev.db`), via Prisma. Swapping to Postgres for
production later is a one-line change — see PLAN.md's hosting section.

## Stripe payments

Invoice payment uses real Stripe Checkout when `STRIPE_SECRET_KEY` is set in
`.env`. Without it, the client payment link falls back to an in-app
"simulate payment" stand-in so the flow is still fully testable. To test
with real Stripe test-mode payments:

```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...   # from `stripe listen` or a configured webhook
```

Webhook endpoint: `/api/stripe/webhook` (handles `checkout.session.completed`).

## Reminder emails

Same pattern: reminders send real email via Resend when `RESEND_API_KEY` is
set, otherwise they're just logged as "simulated" on the `/reminders` page
so the detection/cooldown logic is still testable.

```
RESEND_API_KEY=re_...
REMINDER_FROM_EMAIL=noreply@stoneorchidrentals.com   # optional, has a default
```

In production, have a scheduler (Railway cron, GitHub Actions schedule, etc.)
call `POST /api/reminders/run` once a day.

## Staff password gate

Off by default (every route is open, as in local dev). Before deploying this
somewhere reachable from the public internet, set a shared staff password:

```
APP_PASSWORD=choose-a-real-password
```

With it set, every route except the client-facing ones (`/inquire`, a
contract's `/sign` page and PDF download, an invoice's `/pay` page) redirects
to `/login` until the right password is submitted, which sets an httpOnly
cookie for 30 days. This is a single shared password for the whole team, not
per-user accounts — enough for a small business; worth revisiting with real
accounts if the team grows or you need to know *who* made a change.

## G&G Corner: partner portal

A referral partner (e.g. a florist who books your inventory alongside her
own packages) gets her own small portal at `/partner`, gated by its own
password so she never gets the staff password:

```
PARTNER_PASSWORD=choose-a-different-password
```

There she enters weddings directly (Tentative or Final), sees live
inventory availability, and leaves pricing notes. Her entries show on the
staff calendar; once Final, staff convert one into a regular proposal with
one click. See PLAN.md "Phase 8" for the full feature.

## Contracts: PDF export + editable template

Every contract page has a "Download PDF" link
(`/contracts/[id]/pdf`) that renders the agreement text to a PDF. The
agreement text itself comes from an editable template at
`/settings/contract-template` (placeholders: `{{organizationName}}`
`{{clientName}}` `{{eventName}}` `{{venue}}` `{{startDate}}` `{{endDate}}`
`{{items}}`) — editing it only affects contracts generated afterward.

## Invoices: manual line items + partial payments

The invoice page lets staff add a manual line item (delivery fee, discount)
to a draft invoice, and record a manual/offline payment (cash, check, a
deposit) of any amount against a sent invoice — it moves to
`PARTIALLY_PAID` until the full balance is recorded. Both the Stripe
Checkout flow and the simulate-payment stand-in charge/settle the remaining
balance, so they compose correctly with a prior manual payment.

## Clients: editing + merging duplicates

The client detail page has a collapsible "Contact info" form to edit
name/email/phone, and a "Merge a duplicate client into this one" form that
moves another client's bookings and notes onto this one and deletes the
duplicate (irreversible).

## Client-facing design

The pages clients actually see (`/inquire`, a contract's `/sign` page, an
invoice's `/pay` page) use the real Stone Orchid Rentals brand — pulled from
stoneorchidrentals.com: Cormorant Garamond headings, DM Sans body text, the
deep plum / blush palette, pill buttons, and the real logo. See
`src/components/client-brand.tsx` for the shared `ClientBrandShell`
component. Internal staff pages are intentionally left with plain
functional styling.
