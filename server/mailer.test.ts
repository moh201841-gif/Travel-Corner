/**
 * New-enquiry notifications.
 *
 * The rule this file exists to protect: **a notification never fails the visitor's form.** Someone
 * asking about a holiday must not see an error because the agency's mailbox password expired. Every
 * failure is returned, not thrown, and the enquiry is already saved by the time this runs.
 *
 * The body is also assembled from text a stranger typed, so the HTML part is escaped.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sendMail = vi.fn(async () => ({ messageId: "1" }));
vi.mock("nodemailer", () => ({
  default: { createTransport: () => ({ sendMail: (...args: unknown[]) => sendMail(...(args as [])) }) },
}));

const MAIL_ENV = ["SMTP_HOST", "SMTP_PORT", "SMTP_SECURE", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM"] as const;

const ENQUIRY = {
  id: 42,
  kind: "hotel_offer",
  name: "Mona",
  phone: "01000000000",
  email: "mona@example.com",
  destination: "Sharm El Sheikh",
  travellers: "2 adults, 1 child",
  createdAt: new Date("2026-11-20T08:30:00.000Z"),
};

const saved = new Map<string, string | undefined>();

beforeEach(() => {
  for (const name of MAIL_ENV) {
    saved.set(name, process.env[name]);
    delete process.env[name];
  }
  sendMail.mockClear();
  vi.resetModules();
});

afterEach(() => {
  for (const [name, value] of saved) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  saved.clear();
  vi.restoreAllMocks();
});

async function loadMailer(env: Record<string, string> = {}) {
  Object.assign(process.env, env);
  return import("./_core/mailer");
}

describe("configuration", () => {
  it("reports what is missing, by name and never by value", async () => {
    const mailer = await loadMailer();
    expect(mailer.isMailConfigured()).toBe(false);
    expect(mailer.mailConfigError()).toBe("SMTP_HOST is not configured");

    const withHost = await (async () => {
      vi.resetModules();
      return loadMailer({ SMTP_HOST: "smtp.example" });
    })();
    expect(withHost.mailConfigError()).toBe("SMTP_FROM or SMTP_USER is not configured");
  });

  it("is configured once a host and a from address exist", async () => {
    const mailer = await loadMailer({ SMTP_HOST: "smtp.example", SMTP_USER: "sender@example.com" });
    expect(mailer.isMailConfigured()).toBe(true);
    expect(mailer.mailConfigError()).toBeNull();
  });
});

describe("notifyNewEnquiry", () => {
  it("skips, without an error, when no recipient is set", async () => {
    const mailer = await loadMailer({ SMTP_HOST: "smtp.example", SMTP_USER: "sender@example.com" });

    const result = await mailer.notifyNewEnquiry(ENQUIRY, null);

    expect(result).toEqual({ status: "skipped", reason: "no notification address is set in site settings" });
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("skips when SMTP is not configured, naming the variable", async () => {
    const mailer = await loadMailer();
    const result = await mailer.notifyNewEnquiry(ENQUIRY, "sales@travelcorner.example");

    expect(result).toEqual({ status: "skipped", reason: "SMTP_HOST is not configured" });
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("sends to the configured address, with a reply-to of the customer", async () => {
    const mailer = await loadMailer({
      SMTP_HOST: "smtp.example",
      SMTP_USER: "sender@example.com",
      SMTP_FROM: "noreply@travelcorner.example",
    });

    const result = await mailer.notifyNewEnquiry(ENQUIRY, " sales@travelcorner.example ");

    expect(result).toEqual({ status: "sent" });
    const message = sendMail.mock.calls[0]![0] as Record<string, string>;
    expect(message.to).toBe("sales@travelcorner.example");
    expect(message.from).toBe("noreply@travelcorner.example");
    // So a staff member can reply straight to the customer.
    expect(message.replyTo).toBe("mona@example.com");
    expect(message.subject).toContain("#42");
    expect(message.subject).toContain("Mona");
  });

  it("returns a failure rather than throwing, so the visitor's form still succeeds", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    sendMail.mockRejectedValueOnce(new Error("535 authentication failed"));
    const mailer = await loadMailer({ SMTP_HOST: "smtp.example", SMTP_USER: "sender@example.com" });

    const result = await mailer.notifyNewEnquiry(ENQUIRY, "sales@travelcorner.example");

    // This is the whole point: an enquiry is saved and the mail problem is recorded, not raised.
    expect(result.status).toBe("failed");
    expect((result as { error: string }).error).toContain("535");
  });

  it("truncates a long failure to fit the column it is stored in", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    sendMail.mockRejectedValueOnce(new Error("x".repeat(600)));
    const mailer = await loadMailer({ SMTP_HOST: "smtp.example", SMTP_USER: "sender@example.com" });

    const result = await mailer.notifyNewEnquiry(ENQUIRY, "sales@travelcorner.example");
    expect((result as { error: string }).error.length).toBeLessThanOrEqual(240);
  });

  it("omits a reply-to when the customer gave no email", async () => {
    const mailer = await loadMailer({ SMTP_HOST: "smtp.example", SMTP_USER: "sender@example.com" });
    await mailer.notifyNewEnquiry({ ...ENQUIRY, email: null }, "sales@travelcorner.example");

    expect((sendMail.mock.calls[0]![0] as Record<string, unknown>).replyTo).toBeUndefined();
  });
});

describe("buildEnquiryEmail", () => {
  it("lists only the fields the visitor filled in", async () => {
    const mailer = await loadMailer();
    const { text } = mailer.buildEnquiryEmail(ENQUIRY);

    expect(text).toContain("Name: Mona");
    expect(text).toContain("Travellers: 2 adults, 1 child");
    // Not supplied, so not a row with nothing after it.
    expect(text).not.toContain("Budget:");
    expect(text).not.toContain("WhatsApp:");
  });

  it("escapes HTML in a value a stranger typed", async () => {
    const mailer = await loadMailer();
    const { html } = mailer.buildEnquiryEmail({
      ...ENQUIRY,
      name: '<script>alert("x")</script>',
      travellerNotes: "a & b <b>bold</b>",
    });

    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("a &amp; b");
    expect(html).toContain("&lt;b&gt;bold&lt;/b&gt;");
  });

  it("turns newlines in a note into line breaks rather than losing them", async () => {
    const mailer = await loadMailer();
    const { html } = mailer.buildEnquiryEmail({ ...ENQUIRY, travellerNotes: "line one\nline two" });
    expect(html).toContain("line one<br>line two");
  });

  it("names the enquiry type in the subject", async () => {
    const mailer = await loadMailer();
    expect(mailer.buildEnquiryEmail({ ...ENQUIRY, kind: "umrah" }).subject).toContain("Umrah enquiry");
    expect(mailer.buildEnquiryEmail({ ...ENQUIRY, kind: "custom_trip" }).subject).toContain("Custom trip");
    // An unrecognised kind still gets a usable subject rather than "undefined".
    expect(mailer.buildEnquiryEmail({ ...ENQUIRY, kind: "something-new" }).subject).toContain("Website enquiry");
  });

  it("handles an enquiry with no name at all", async () => {
    const mailer = await loadMailer();
    const { subject } = mailer.buildEnquiryEmail({ ...ENQUIRY, name: null });
    expect(subject).toContain("#42");
    expect(subject).not.toContain("—  ");
  });
});
