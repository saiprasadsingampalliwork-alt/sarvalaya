import nodemailer, { type Transporter } from "nodemailer";

/**
 * Sending email through the shop's SMTP account (set in .env; see .env.example).
 *
 * Until SMTP_HOST, SMTP_USER and SMTP_PASS are set, nothing is sent: each email is noted in the
 * server log instead and the shop works as before. Sending never throws, so a mail problem can't
 * stop an order or a status change.
 */

export type Mail = { to: string | string[]; subject: string; html: string; text: string; replyTo?: string | null };
export type MailResult = "sent" | "skipped" | "failed";

type SmtpConfig = { host: string; port: number; secure: boolean; user: string; pass: string; from: string };

function smtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;
  const port = Number(process.env.SMTP_PORT) || 587;
  // Port 465 speaks TLS from the start; 587 and 25 upgrade with STARTTLS.
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE.trim() === "true" : port === 465;
  const from = process.env.MAIL_FROM?.trim() || `Sarvalaya <${user}>`;
  return { host, port, secure, user, pass, from };
}

/** Whether SMTP details are set, so emails really go out. */
export function mailConfigured() {
  return smtpConfig() !== null;
}

let transport: { key: string; transporter: Transporter } | null = null;

function transporterFor(config: SmtpConfig) {
  const key = `${config.host}:${config.port}:${config.user}`;
  if (transport?.key !== key) {
    transport = {
      key,
      transporter: nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: { user: config.user, pass: config.pass },
        // Don't keep a checkout waiting on a mail server that doesn't answer.
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 20_000,
        // Our messages are plain text and HTML only: never read files or fetch URLs into them.
        disableFileAccess: true,
        disableUrlAccess: true,
      }),
    };
  }
  return transport.transporter;
}

/** Sends one email. Returns what happened rather than throwing. */
export async function sendMail(mail: Mail): Promise<MailResult> {
  const recipients = (Array.isArray(mail.to) ? mail.to : [mail.to]).map((address) => address.trim()).filter(Boolean);
  if (recipients.length === 0) return "skipped";

  const config = smtpConfig();
  if (!config) {
    console.info(`[email] Not sent (SMTP isn't set up yet): "${mail.subject}" to ${recipients.join(", ")}`);
    return "skipped";
  }
  try {
    await transporterFor(config).sendMail({
      from: config.from,
      to: recipients,
      replyTo: mail.replyTo || undefined,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    });
    return "sent";
  } catch (error) {
    console.error(`[email] Couldn't send "${mail.subject}" to ${recipients.join(", ")}:`, error instanceof Error ? error.message : error);
    return "failed";
  }
}

/** Staff addresses for shop alerts: STAFF_ALERT_EMAILS (comma-separated), else the store email. */
export function staffAlertAddresses(storeEmail: string | null): string[] {
  const configured = (process.env.STAFF_ALERT_EMAILS ?? "")
    .split(",")
    .map((address) => address.trim())
    .filter(Boolean);
  if (configured.length) return configured;
  return storeEmail ? [storeEmail] : [];
}
