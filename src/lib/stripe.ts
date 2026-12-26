import Stripe from "stripe";

// Real Stripe test keys aren't available in this environment. When
// STRIPE_SECRET_KEY is unset, checkout falls back to a "simulate payment"
// stub (see invoice-actions.ts) so the flow is still fully testable; set
// this env var to a real test-mode secret key to use live Stripe Checkout.
export const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

export const STRIPE_CONFIGURED = stripe !== null;
