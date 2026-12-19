/**
 * The seller's legal details, shown on the Terms page and in the policies. India's Consumer
 * Protection (E-Commerce) Rules 2020 ask a shop to show its legal name, address, contact details
 * and a grievance officer; payment gateways and Meta look for them too.
 *
 * TODO_CONFIRM: all of these come from the family. A value left as null is not shown; the store's
 * phone and email (Store settings) are used for the grievance officer until a name is given.
 */
export const legal = {
  /** The business's registered name, e.g. as on the GST certificate or bank account. */
  legalName: null as null | string,
  gstin: null as null | string,
  grievanceOfficer: {
    name: null as null | string,
    email: null as null | string,
    phone: null as null | string,
  },
  /** Courts for disputes: usually the city the business is registered in. */
  jurisdiction: "Visakhapatnam, Andhra Pradesh",
  /** Shown as "Last updated" on every policy page. Change it whenever the wording changes. */
  updated: "2026-12-17",
} as const;
