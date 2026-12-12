import { siteUrl } from "@/config/site";
import { prisma } from "@/lib/prisma";
import { readSettings } from "@/lib/settings";
import { button, paragraph, renderEmail } from "./layout";
import { sendMail } from "./mailer";

/** TODO_CONFIRM: wording is ours, not the client's. */
export async function emailWelcome(customerId: string) {
  try {
    const customer = await prisma.customer.findUnique({ where: { id: customerId }, select: { name: true, email: true } });
    if (!customer) return;
    const { store } = await readSettings();
    const name = customer.name.trim().split(/\s+/)[0] || "there";
    const link = `${siteUrl()}/account`;
    const intro = [
      `Namaste ${name}, thank you for creating an account with Sarvalaya.`,
      "When you are signed in, your details are filled in at checkout and every order you place is kept in your account.",
      "You sign in with this email address and the password you chose.",
    ];
    const mail = renderEmail({
      preheader: "Your account is ready.",
      heading: "Welcome to Sarvalaya",
      html: intro.map(paragraph).join("") + button("Go to your account", link),
      text: `${intro.join("\n\n")}\n\nYour account: ${link}`,
      store,
    });
    await sendMail({ to: customer.email, replyTo: store.email, subject: "Welcome to Sarvalaya", html: mail.html, text: mail.text });
  } catch (error) {
    console.error("[email] Welcome email:", error);
  }
}
