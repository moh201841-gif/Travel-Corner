/**
 * New-enquiry notification by email.
 *
 * Deliberately plain SMTP rather than a delivery API: any mailbox the owner already has will do,
 * including a free one, so this adds no paid service and no third party holding customer data.
 *
 * Two rules shape everything here:
 *
 *   1. **A notification never fails the visitor's form.** Someone asking about a holiday must not
 *      see an error because the agency's mailbox password expired. Every failure is caught, written
 *      to the enquiry row (`notifyError`) and logged; the enquiry itself is already saved.
 *   2. **Nothing is sent until the owner has configured where to.** With no SMTP host or no
 *      notification address, this reports "not configured" and does nothing. It does not fall back
 *      to some default address.
 *
 * The message body contains only what the visitor typed. It is assembled with explicit escaping for
 * the HTML part, because a name or a note is attacker-controlled text arriving in an email client.
 */
import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import { ENV } from "./env";

export type EnquiryNotification = {
  id: number;
  kind: string;
  name?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  destination?: string | null;
  travellers?: string | null;
  budget?: string | null;
  preferences?: string | null;
  travellerNotes?: string | null;
  preferredContact?: string | null;
  language?: string | null;
  sourcePath?: string | null;
  createdAt?: Date | null;
};

export type NotifyResult =
  | { status: "sent" }
  | { status: "skipped"; reason: string }
  | { status: "failed"; error: string };

/** The first missing piece of mail configuration, named but never valued. */
export function mailConfigError(): string | null {
  if (!ENV.smtpHost) return "SMTP_HOST is not configured";
  if (!ENV.smtpFrom) return "SMTP_FROM or SMTP_USER is not configured";
  return null;
}

/** True when the deployment can send mail at all. */
export function isMailConfigured(): boolean {
  return mailConfigError() === null;
}

let _transporter: Transporter | null = null;

/** The shared transport, built on first use so the server starts without SMTP configured. */
function transporter(): Transporter {
  const configError = mailConfigError();
  if (configError) throw new Error(`Mail is not configured: ${configError}`);

  if (!_transporter) {
    _transporter = nodemailer.createTransport({
      host: ENV.smtpHost,
      port: ENV.smtpPort,
      // Port 465 is implicit TLS; 587 upgrades with STARTTLS. `secure` must match the port or the
      // handshake hangs rather than failing cleanly, which is a confusing outage to diagnose.
      secure: ENV.smtpSecure || ENV.smtpPort === 465,
      auth: ENV.smtpUser ? { user: ENV.smtpUser, pass: ENV.smtpPassword } : undefined,
    });
  }
  return _transporter;
}

/** Test-only: drop the cached transport so a case can change the environment and rebuild it. */
export function resetMailTransport(): void {
  _transporter = null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const KIND_LABELS: Record<string, string> = {
  hotel_offer: "Hotel package enquiry",
  umrah: "Umrah enquiry",
  custom_trip: "Custom trip enquiry",
  callback: "Callback request",
};

/** The rows of the notification, in the order a staff member would want to read them. */
function fields(enquiry: EnquiryNotification): Array<[string, string]> {
  const rows: Array<[string, string | null | undefined]> = [
    ["Name", enquiry.name],
    ["Phone", enquiry.phone],
    ["WhatsApp", enquiry.whatsapp],
    ["Email", enquiry.email],
    ["Preferred contact", enquiry.preferredContact],
    ["Destination", enquiry.destination],
    ["Travellers", enquiry.travellers],
    ["Budget", enquiry.budget],
    ["Preferences", enquiry.preferences],
    ["Notes", enquiry.travellerNotes],
    ["Site language", enquiry.language],
    ["Came from", enquiry.sourcePath],
  ];
  return rows
    .map(([label, value]) => [label, (value ?? "").toString().trim()] as [string, string])
    .filter(([, value]) => value !== "");
}

export function buildEnquiryEmail(enquiry: EnquiryNotification): { subject: string; text: string; html: string } {
  const kindLabel = KIND_LABELS[enquiry.kind] ?? "Website enquiry";
  const who = (enquiry.name ?? "").trim();
  const subject = `${kindLabel} #${enquiry.id}${who ? ` — ${who}` : ""}`;

  const rows = fields(enquiry);
  const text = [
    `${kindLabel} #${enquiry.id}`,
    enquiry.createdAt ? `Received: ${enquiry.createdAt.toISOString()}` : "",
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    "Open the enquiries inbox in the Travel Corner admin to reply and set a status.",
  ]
    .filter((line) => line !== "" || true)
    .join("\n");

  const html = [
    `<h2 style="font:600 18px system-ui,sans-serif;margin:0 0 4px">${escapeHtml(kindLabel)} #${enquiry.id}</h2>`,
    enquiry.createdAt
      ? `<p style="font:400 13px system-ui,sans-serif;color:#555;margin:0 0 16px">Received ${escapeHtml(enquiry.createdAt.toISOString())}</p>`
      : "",
    '<table cellpadding="6" cellspacing="0" style="font:400 14px system-ui,sans-serif;border-collapse:collapse">',
    ...rows.map(
      ([label, value]) =>
        `<tr><th align="left" style="vertical-align:top;color:#555;font-weight:600;white-space:nowrap">${escapeHtml(label)}</th><td style="vertical-align:top">${escapeHtml(value).replace(/\n/g, "<br>")}</td></tr>`
    ),
    "</table>",
    '<p style="font:400 13px system-ui,sans-serif;color:#555;margin:16px 0 0">Open the enquiries inbox in the Travel Corner admin to reply and set a status.</p>',
  ]
    .filter(Boolean)
    .join("\n");

  return { subject, text, html };
}

/**
 * Send one new-enquiry notification.
 *
 * Returns rather than throws: the caller records the outcome on the enquiry and carries on. The
 * visitor's submission has already succeeded by the time this runs.
 */
export async function notifyNewEnquiry(
  enquiry: EnquiryNotification,
  recipient: string | null | undefined
): Promise<NotifyResult> {
  const to = (recipient ?? "").trim();
  if (to === "") {
    return { status: "skipped", reason: "no notification address is set in site settings" };
  }
  const configError = mailConfigError();
  if (configError) return { status: "skipped", reason: configError };

  const { subject, text, html } = buildEnquiryEmail(enquiry);
  try {
    await transporter().sendMail({
      from: ENV.smtpFrom,
      to,
      subject,
      text,
      html,
      // So a staff member can reply straight to the customer where one was given.
      replyTo: (enquiry.email ?? "").trim() || undefined,
    });
    return { status: "sent" };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[Mail] enquiry #${enquiry.id} notification failed:`, error);
    // Truncated to fit the notifyError column, and it is an SMTP message, not customer data.
    return { status: "failed", error: message.slice(0, 240) };
  }
}
