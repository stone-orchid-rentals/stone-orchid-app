// Single-tenant for now: everything hangs off one Organization row. The data
// model still carries organizationId everywhere so this isn't a rewrite if
// this ever needs to serve more than one business.
export const DEFAULT_ORG_ID = "stone-orchid";
