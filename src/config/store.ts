/**
 * Public business details, shown on the About page, the footer and (later) the Contact page,
 * emails and invoices. Keep them here so every place shows the same values.
 *
 * Address, hours and the footer line come from the client's "Sarvalaya – About Us" document.
 * TODO_CONFIRM: phone, email and WhatsApp were not in that document; the phone and email below
 * are still the preview's sample values. Leave a value as null to hide it everywhere.
 */
export const store = {
  name: "Sarvalaya",
  tagline: "One stop shop for all your spiritual needs",
  /** One-line description for the footer, in the client's words. */
  footerLine: "Sarvalaya – brass and copper for every home and every occasion. A Rathod family business since 1977, Visakhapatnam.",
  family: "Sarvalaya – a Rathod family business.",
  email: "hello@sarvalaya.in", // TODO_CONFIRM
  phone: { display: "+91 44 4567 2100", tel: "+914445672100" }, // TODO_CONFIRM
  whatsapp: null as null | { display: string; number: string }, // TODO_CONFIRM: the client mentions WhatsApp but gave no number
  address: {
    lines: ["Rathod Square, D.No. 30-15-178", "Saraswati Park Junction, Daba Gardens, Allipuram"],
    city: "Visakhapatnam",
    state: "Andhra Pradesh",
    pincode: "530020",
    landmark: "Beside Indian Bank",
  },
  hours: "Open daily, 9:30 AM to 9:30 PM" as null | string,
  /** The Rathod family business began in 1977; Sarvalaya itself opened in 2017. */
  foundedYear: 1977 as null | number,
} as const;

export function storeAddressLines() {
  const { lines, city, state, pincode, landmark } = store.address;
  return [...lines, `${city}, ${state} ${pincode}`, ...(landmark ? [`(${landmark})`] : [])];
}
