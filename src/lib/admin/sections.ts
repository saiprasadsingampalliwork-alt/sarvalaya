/**
 * The staff panel's sections, which an owner can give to each staff member.
 * Shared with the browser (the menu and the Staff page), so it holds no server code.
 */
export const panelSections = [
  { key: "overview", label: "Overview", href: "/admin", hint: "Sales figures, latest orders, best sellers and low stock" },
  { key: "orders", label: "Orders", href: "/admin/orders", hint: "See orders, change their status, add notes" },
  { key: "messages", label: "Messages", href: "/admin/messages", hint: "Contact form and WhatsApp replies" },
  { key: "customers", label: "Customers", href: "/admin/customers", hint: "Names, numbers and order history" },
  { key: "discounts", label: "Discount codes", href: "/admin/discounts", hint: "Make and change codes" },
  { key: "products", label: "Products & stock", href: "/admin/products", hint: "Add pieces, prices, photos and stock" },
  { key: "categories", label: "Categories", href: "/admin/categories", hint: "The shop's categories" },
  { key: "festivals", label: "Festivals", href: "/admin/festivals", hint: "Festival collections" },
  { key: "homepage", label: "Homepage", href: "/admin/homepage", hint: "Slides and homepage sections" },
  { key: "settings", label: "Store settings", href: "/admin/settings", hint: "Contact details, delivery charges, store details" },
  { key: "callbacks", label: "Call-backs", href: "/admin/call-backs", hint: "Customers waiting for a piece to come back" },
  { key: "whatsapp", label: "WhatsApp", href: "/admin/whatsapp", hint: "Send offers to customers who agreed" },
  { key: "subscribers", label: "Subscribers", href: "/admin/subscribers", hint: "Email list and its download" },
] as const;

export type PanelSection = (typeof panelSections)[number]["key"];

const keys = new Set<string>(panelSections.map((section) => section.key));

export function isPanelSection(value: string): value is PanelSection {
  return keys.has(value);
}

export type StaffRole = "OWNER" | "STAFF";

/** Whether someone with this role and these sections may use a section. */
export function canUse(person: { role: StaffRole; sections: readonly string[] }, section: PanelSection) {
  return person.role === "OWNER" || person.sections.includes(section);
}

/** The sections someone may use, in menu order. */
export function allowedSections(person: { role: StaffRole; sections: readonly string[] }) {
  return panelSections.filter((section) => canUse(person, section.key));
}
