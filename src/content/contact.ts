/**
 * Wording for the Contact page. The phone, WhatsApp, email, address and hours come from Store
 * settings in the staff panel, and the questions from the home page's "Questions, Answered".
 *
 * TODO_CONFIRM: all of the wording below is new (not from the client's documents).
 */
export const contactPage = {
  eyebrow: "CONTACT US",
  title: "We’re here to help",
  intro: "Questions about a piece, an order or a custom idol? Call or message us, visit the store in Visakhapatnam, or write to us below. The Rathod family replies to every message.",
  ways: {
    call: { label: "Call us", note: "The quickest way to reach us." },
    whatsapp: { label: "WhatsApp", note: "Send a photo or a question any time.", action: "Chat on WhatsApp" },
    email: { label: "Email", note: "We reply within a day." },
    visit: { label: "Visit the store", action: "Get directions" },
  },
  form: {
    title: "Send us a message",
    text: "Leave your number and we will call or write back, usually the same day.",
    sent: "Thank you, {name}. We have your message and will call you on the number ending {last4} soon.",
  },
  faqTitle: "Quick answers",
} as const;

/** What a message is about. The staff panel shows the label. */
export const contactTopics = [
  { value: "order", label: "An order I’ve placed" },
  { value: "piece", label: "A piece, or a custom idol" },
  { value: "bulk", label: "Bulk orders or gifting" },
  { value: "other", label: "Something else" },
] as const;

export type ContactTopic = (typeof contactTopics)[number]["value"];

export function topicLabel(value: string) {
  // Replies to the shop's WhatsApp messages (see src/app/api/whatsapp/route.ts).
  if (value === "whatsapp") return "WhatsApp message";
  return contactTopics.find((topic) => topic.value === value)?.label ?? "Something else";
}
