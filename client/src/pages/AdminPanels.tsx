/**
 * The admin panels added in this phase: site settings, the enquiries inbox, reviews, staff
 * accounts, brand images, and your own password.
 *
 * Two things run through all of them.
 *
 * **Roles.** `canManageSettings` hides the settings, staff and legal panels from an editor. That is
 * presentation only — `adminProcedure` on the server is what actually refuses them — but an editor
 * should not be shown a form that will reject their save.
 *
 * **Nothing is invented.** Every field starts empty and stays empty until the owner fills it in,
 * and the public site hides the block that would display it. There are no example licence numbers,
 * no sample addresses and no seeded reviews anywhere in this file.
 */
import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import {
  CircleAlert,
  Download,
  ImagePlus,
  Inbox,
  KeyRound,
  Loader2,
  Mail,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { operatorErrorMessage } from "@/lib/adminErrors";
import { downloadEnquiriesCsv, type EnquiryRow } from "@/lib/enquiryCsv";
import { canManageSettings } from "@/lib/travelAdminAccess";
import { BRAND_ASSET_SLOTS, resolveBrandAssetUrl } from "@shared/brandAssets";
import { LEGAL_PAGE_KEYS, LEGAL_PAGE_LABELS, legalPage } from "@shared/legalContent";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@shared/roles";

/** Read a file as a data URL, for the upload mutations. */
function fileAsBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Unable to read image."));
    reader.readAsDataURL(file);
  });
}

function dateInput(value?: Date | string | null) {
  return value ? new Date(value).toISOString().slice(0, 10) : "";
}

function formatDateTime(value?: Date | string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-GB");
}

// ---------------------------------------------------------------------------
// Site settings
// ---------------------------------------------------------------------------

type SettingsForm = Record<string, string>;

const SETTINGS_FIELDS: Array<{
  key: string;
  label: string;
  group: string;
  type?: "text" | "email" | "url" | "textarea";
  hint?: string;
  dir?: "rtl";
}> = [
  { key: "primaryPhone", label: "Main phone", group: "Contact", hint: "Shown on the site and used by the call button." },
  { key: "secondaryPhone", label: "Second phone", group: "Contact" },
  { key: "whatsappNumber", label: "WhatsApp number", group: "Contact", hint: "Used by the floating WhatsApp button." },
  { key: "supportPhone", label: "Support phone", group: "Contact" },
  { key: "email", label: "Public email", group: "Contact", type: "email" },
  { key: "officeAddressEn", label: "Office address (English)", group: "Office", type: "textarea" },
  { key: "officeAddressAr", label: "Office address (Arabic)", group: "Office", type: "textarea", dir: "rtl" },
  { key: "googleMapsUrl", label: "Google Maps link", group: "Office", type: "url" },
  { key: "businessHoursEn", label: "Working hours (English)", group: "Office", type: "textarea", hint: "For example: Sunday to Thursday, 10:00–18:00." },
  { key: "businessHoursAr", label: "Working hours (Arabic)", group: "Office", type: "textarea", dir: "rtl" },
  { key: "facebookUrl", label: "Facebook page", group: "Social", type: "url" },
  { key: "instagramUrl", label: "Instagram profile", group: "Social", type: "url" },
  { key: "tiktokUrl", label: "TikTok profile", group: "Social", type: "url" },
  { key: "licenseNumber", label: "Licence / tourism registration number", group: "Credentials", hint: "Exactly as issued. Shown in the footer and on the contact page once entered." },
  { key: "licenseAuthorityEn", label: "Issuing authority (English)", group: "Credentials" },
  { key: "licenseAuthorityAr", label: "Issuing authority (Arabic)", group: "Credentials", dir: "rtl" },
  { key: "legalNameEn", label: "Registered company name (English)", group: "Credentials" },
  { key: "legalNameAr", label: "Registered company name (Arabic)", group: "Credentials", dir: "rtl" },
  { key: "siteUrl", label: "Website address", group: "Technical", type: "url", hint: "The full address, e.g. https://travelcorner.example. Needed for search engines: it builds the sitemap and the canonical links." },
  { key: "notificationEmail", label: "Send new enquiries to", group: "Technical", type: "email", hint: "Staff mailbox. Never shown on the public site." },
];

const SETTINGS_GROUPS = ["Contact", "Office", "Social", "Credentials", "Technical"] as const;

export function SettingsPanel() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.admin.settings.useQuery();
  const [form, setForm] = useState<SettingsForm>({});
  const [loaded, setLoaded] = useState(false);

  // Loaded once into local state so typing is not reset by a background refetch.
  useEffect(() => {
    if (loaded || isLoading) return;
    const next: SettingsForm = {};
    for (const field of SETTINGS_FIELDS) {
      next[field.key] = ((data as Record<string, unknown> | null)?.[field.key] as string | null) ?? "";
    }
    setForm(next);
    setLoaded(true);
  }, [data, isLoading, loaded]);

  const save = trpc.admin.saveSettings.useMutation({
    onSuccess: async () => {
      toast.success("Settings saved.");
      await utils.admin.settings.invalidate();
      await utils.travel.settings.invalidate();
    },
    onError: (error) => toast.error(operatorErrorMessage(error, "The settings could not be saved.")),
  });

  if (isLoading) {
    return (
      <div className="admin-loading">
        <Loader2 size={24} />
        Loading settings…
      </div>
    );
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate(form as never);
  };

  const set = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));

  return (
    <section className="admin-section">
      <div className="admin-section-head">
        <div>
          <span className="admin-kicker">Business details</span>
          <h2>Contact, office and credentials</h2>
          <p>
            Every field here is optional and starts empty. The public site hides whatever is not
            filled in, so nothing is ever shown as a placeholder — leave a field blank rather than
            putting something approximate in it.
          </p>
        </div>
      </div>

      <form className="admin-editor" onSubmit={submit}>
        {SETTINGS_GROUPS.map((group) => (
          <fieldset className="admin-fieldset" key={group}>
            <legend>{group}</legend>
            <div className="admin-form-grid">
              {SETTINGS_FIELDS.filter((field) => field.group === group).map((field) => (
                <label key={field.key} className={field.type === "textarea" ? "is-wide" : undefined}>
                  {field.label}
                  {field.type === "textarea" ? (
                    <textarea
                      dir={field.dir}
                      rows={3}
                      value={form[field.key] ?? ""}
                      onChange={(event) => set(field.key, event.target.value)}
                    />
                  ) : (
                    <input
                      dir={field.dir}
                      type={field.type === "email" ? "email" : field.type === "url" ? "url" : "text"}
                      value={form[field.key] ?? ""}
                      onChange={(event) => set(field.key, event.target.value)}
                    />
                  )}
                  {field.hint && <small>{field.hint}</small>}
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        <div className="admin-editor-actions">
          <button className="admin-button" type="submit" disabled={save.isPending}>
            {save.isPending ? <Loader2 size={15} /> : <Save size={15} />}
            {save.isPending ? "Saving…" : "Save settings"}
          </button>
        </div>
      </form>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Legal review
// ---------------------------------------------------------------------------

/**
 * The standing legal to-do.
 *
 * Until an administrator records a review here, every legal page on the public site carries a
 * visible "this is a draft and has not been checked by a lawyer" notice. This panel is where that
 * is acknowledged, and it lists the open decisions each page is waiting on so they are not
 * discovered by a customer.
 */
export function LegalReviewPanel() {
  const utils = trpc.useUtils();
  const { data: settings } = trpc.admin.settings.useQuery();
  const [reviewer, setReviewer] = useState("");

  const reviewedBy = (settings as { legalReviewedBy?: string | null } | null)?.legalReviewedBy ?? null;
  const reviewedAt = (settings as { legalReviewedAt?: string | null } | null)?.legalReviewedAt ?? null;
  const isReviewed = Boolean(reviewedBy && reviewedAt);

  const mark = trpc.admin.markLegalReviewed.useMutation({
    onSuccess: async () => {
      toast.success("Legal review state updated.");
      await utils.admin.settings.invalidate();
      await utils.travel.settings.invalidate();
    },
    onError: (error) => toast.error(operatorErrorMessage(error, "That could not be saved.")),
  });

  return (
    <section className="admin-section">
      <div className="admin-section-head">
        <div>
          <span className="admin-kicker">Legal pages</span>
          <h2>Privacy, Terms, Booking &amp; Cancellation</h2>
        </div>
      </div>

      {!isReviewed && (
        <div className="admin-error admin-legal-todo">
          <CircleAlert size={22} />
          <div>
            <strong>A lawyer must review the legal pages before you rely on them.</strong>
            <p>
              The three pages are published as clearly-marked drafts, and every visitor sees a notice
              saying so. They describe how this website actually works and they state no term that
              has not been decided — but a booking and cancellation policy interacts with consumer
              law that this text cannot anticipate. Have them reviewed, then record it below.
            </p>
          </div>
        </div>
      )}

      <div className="admin-legal-list">
        {LEGAL_PAGE_KEYS.map((key) => {
          const page = legalPage(key, "en");
          return (
            <article key={key}>
              <header>
                <strong>{LEGAL_PAGE_LABELS[key].en}</strong>
                <a href={`/en/${key === "booking-policy" ? "booking-policy" : key}`} target="_blank" rel="noopener noreferrer">
                  View page
                </a>
              </header>
              <p>Still to be confirmed with your lawyer:</p>
              <ul>
                {page.decisions.map((decision) => (
                  <li key={decision}>{decision}</li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>

      {isReviewed ? (
        <div className="admin-notice">
          <ShieldCheck size={19} />
          <p>
            Recorded as reviewed by <strong>{reviewedBy}</strong> on {formatDateTime(reviewedAt)}. The draft
            notice no longer appears on the public pages.{" "}
            <button
              type="button"
              className="admin-inline-link"
              onClick={() => mark.mutate({ reviewedBy: reviewedBy ?? "—", reviewed: false })}
            >
              Undo this
            </button>
          </p>
        </div>
      ) : (
        <form
          className="admin-editor"
          onSubmit={(event) => {
            event.preventDefault();
            if (reviewer.trim().length < 2) {
              toast.error("Enter the name of the lawyer or firm that reviewed the pages.");
              return;
            }
            mark.mutate({ reviewedBy: reviewer.trim(), reviewed: true });
          }}
        >
          <div className="admin-form-grid">
            <label className="is-wide">
              Reviewed by
              <input
                value={reviewer}
                onChange={(event) => setReviewer(event.target.value)}
                placeholder="Name of the lawyer or firm"
              />
              <small>
                Only record this once the pages have actually been reviewed. It removes the draft
                notice from the public site.
              </small>
            </label>
          </div>
          <div className="admin-editor-actions">
            <button className="admin-button" type="submit" disabled={mark.isPending}>
              <ShieldCheck size={15} />
              Record the review
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Enquiries inbox
// ---------------------------------------------------------------------------

const STATUSES = ["new", "contacted", "qualified", "closed"] as const;
type Status = (typeof STATUSES)[number];

const STATUS_LABELS: Record<Status, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  closed: "Closed",
};

const KIND_LABELS: Record<string, string> = {
  hotel_offer: "Hotel package",
  umrah: "Umrah",
  custom_trip: "Custom trip",
  callback: "Callback",
};

function EnquiryCard({ enquiry, onChanged }: { enquiry: EnquiryRow; onChanged: () => Promise<void> }) {
  const [notes, setNotes] = useState(enquiry.staffNotes ?? "");
  const [savingNotes, setSavingNotes] = useState(false);

  const update = trpc.admin.updateEnquiry.useMutation({
    onError: (error) => toast.error(operatorErrorMessage(error, "That change could not be saved.")),
  });

  const setStatus = async (status: Status) => {
    await update.mutateAsync({ id: enquiry.id, status });
    await onChanged();
    toast.success(`Marked as ${STATUS_LABELS[status].toLowerCase()}.`);
  };

  const saveNotes = async () => {
    if (notes === (enquiry.staffNotes ?? "")) return;
    setSavingNotes(true);
    try {
      await update.mutateAsync({ id: enquiry.id, staffNotes: notes });
      await onChanged();
      toast.success("Note saved.");
    } finally {
      setSavingNotes(false);
    }
  };

  const contactLines = [
    enquiry.phone && { label: "Phone", value: enquiry.phone, href: `tel:${enquiry.phone.replace(/[^\d+]/g, "")}` },
    enquiry.whatsapp && { label: "WhatsApp", value: enquiry.whatsapp, href: `https://wa.me/${enquiry.whatsapp.replace(/\D/g, "")}` },
    enquiry.email && { label: "Email", value: enquiry.email, href: `mailto:${enquiry.email}` },
  ].filter(Boolean) as Array<{ label: string; value: string; href: string }>;

  const facts = [
    ["Destination", enquiry.destination],
    ["Travellers", enquiry.travellers],
    ["Budget", enquiry.budget],
    ["Preferences", enquiry.preferences],
    ["Their notes", enquiry.travellerNotes],
    ["Came from", enquiry.sourcePath],
  ].filter(([, value]) => Boolean((value ?? "").toString().trim())) as Array<[string, string]>;

  return (
    <article className={`enquiry-card is-${enquiry.status}`}>
      <header>
        <div>
          <span className="enquiry-kind">{KIND_LABELS[enquiry.kind] ?? enquiry.kind}</span>
          <strong>{enquiry.name?.trim() || "No name given"}</strong>
          <small>
            #{enquiry.id} · {formatDateTime(enquiry.createdAt)}
            {enquiry.language ? ` · ${enquiry.language.toUpperCase()}` : ""}
          </small>
        </div>
        <label className="enquiry-status">
          <select value={enquiry.status} onChange={(event) => setStatus(event.target.value as Status)}>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </label>
      </header>

      {contactLines.length > 0 && (
        <div className="enquiry-contacts">
          {contactLines.map((line) => (
            <a key={line.label} href={line.href} target="_blank" rel="noopener noreferrer" dir="ltr">
              {line.label}: {line.value}
            </a>
          ))}
        </div>
      )}

      {facts.length > 0 && (
        <dl className="enquiry-facts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <label className="enquiry-notes">
        Staff notes
        <textarea
          rows={2}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          onBlur={saveNotes}
          placeholder="What you have done, what you promised, what to do next."
        />
        {savingNotes && <small>Saving…</small>}
      </label>

      {/* A failed notification is shown here rather than kept in a log, so a mail outage is
          noticed by the people who would otherwise wonder why nothing arrived. */}
      {enquiry.notifyError ? (
        <p className="enquiry-notify-failed">
          <CircleAlert size={14} /> The email notification failed for this enquiry.
        </p>
      ) : enquiry.notifiedAt ? null : (
        <p className="enquiry-notify-skipped">No email notification was sent for this enquiry.</p>
      )}
    </article>
  );
}

export function EnquiriesPanel() {
  const utils = trpc.useUtils();
  const [status, setStatus] = useState<Status | "all">("all");
  const { data, isLoading } = trpc.admin.enquiries.useQuery(
    status === "all" ? {} : { status },
    { refetchOnWindowFocus: true }
  );
  const { data: counts } = trpc.admin.enquiryCounts.useQuery();
  const { data: notifications } = trpc.admin.notificationStatus.useQuery();

  const rows = (data ?? []) as EnquiryRow[];
  const refresh = async () => {
    await utils.admin.enquiries.invalidate();
    await utils.admin.enquiryCounts.invalidate();
  };

  return (
    <section className="admin-section">
      <div className="admin-section-head">
        <div>
          <span className="admin-kicker">Enquiries</span>
          <h2>
            <Inbox size={20} /> Inbox
          </h2>
          <p>Everything sent through the website. Set a status and keep notes so the next person knows where it got to.</p>
        </div>
        <button
          className="admin-button secondary"
          type="button"
          onClick={() => {
            if (rows.length === 0) {
              toast.error("There is nothing to export yet.");
              return;
            }
            downloadEnquiriesCsv(rows);
            toast.success(`Exported ${rows.length} ${rows.length === 1 ? "enquiry" : "enquiries"}.`);
          }}
        >
          <Download size={15} /> Export to CSV
        </button>
      </div>

      {/* Whether notifications can be sent at all. Silence here is the failure mode that costs
          business, so it is stated rather than left to be discovered. */}
      {notifications && !notifications.recipient && (
        <div className="admin-notice">
          <Mail size={19} />
          <p>
            No notification address is set, so nobody is emailed when an enquiry arrives. Add one
            under <strong>Business details → Technical</strong>.
          </p>
        </div>
      )}
      {notifications?.recipient && !notifications.mailConfigured && (
        <div className="admin-error">
          <CircleAlert size={22} />
          <div>
            <strong>Email notifications are not working.</strong>
            <p>
              Enquiries are still being saved and are all listed below, but no email is going out:{" "}
              {notifications.mailConfigError}. The sending details are set where the site is hosted,
              not here — see docs/deployment-render-aiven.md.
            </p>
          </div>
        </div>
      )}

      <div className="enquiry-filters">
        <button className={status === "all" ? "is-active" : ""} type="button" onClick={() => setStatus("all")}>
          All
        </button>
        {STATUSES.map((value) => (
          <button
            key={value}
            className={status === value ? "is-active" : ""}
            type="button"
            onClick={() => setStatus(value)}
          >
            {STATUS_LABELS[value]}
            {counts?.[value] ? <span className="enquiry-count">{counts[value]}</span> : null}
          </button>
        ))}
        <button className="enquiry-refresh" type="button" onClick={refresh} aria-label="Refresh">
          <RefreshCw size={15} />
        </button>
      </div>

      {isLoading ? (
        <div className="admin-loading">
          <Loader2 size={24} /> Loading enquiries…
        </div>
      ) : rows.length === 0 ? (
        <div className="empty-filter">
          <Inbox size={28} />
          <h3>No enquiries {status === "all" ? "yet" : `with the status “${STATUS_LABELS[status as Status]}”`}.</h3>
          <p>Enquiries sent from the website appear here straight away.</p>
        </div>
      ) : (
        <div className="enquiry-list">
          {rows.map((enquiry) => (
            <EnquiryCard key={enquiry.id} enquiry={enquiry} onChanged={refresh} />
          ))}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

const emptyReview = {
  id: undefined as number | undefined,
  authorName: "",
  tripLabelEn: "",
  tripLabelAr: "",
  bodyEn: "",
  bodyAr: "",
  rating: "",
  reviewedOn: "",
  isPublished: false,
  sortOrder: "0",
};

export function ReviewsPanel() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.admin.reviews.useQuery();
  const [form, setForm] = useState<typeof emptyReview | null>(null);

  const refresh = async () => {
    await utils.admin.reviews.invalidate();
    await utils.travel.reviews.invalidate();
  };

  const save = trpc.admin.saveReview.useMutation({
    onSuccess: async () => {
      toast.success("Review saved.");
      await refresh();
      setForm(null);
    },
    onError: (error) => toast.error(operatorErrorMessage(error, "The review could not be saved.")),
  });

  const remove = trpc.admin.deleteReview.useMutation({
    onSuccess: async () => {
      toast.success("Review deleted.");
      await refresh();
    },
    onError: (error) => toast.error(operatorErrorMessage(error, "The review could not be deleted.")),
  });

  const reviews = data ?? [];

  return (
    <section className="admin-section">
      <div className="admin-section-head">
        <div>
          <span className="admin-kicker">Reviews</span>
          <h2>What travellers said</h2>
          <p>
            Add only what a customer actually told you, and only with their agreement to be named.
            The reviews section is hidden from the public site entirely until at least one review is
            published, so there is nothing to fill in for the sake of it.
          </p>
        </div>
        <button className="admin-button" type="button" onClick={() => setForm({ ...emptyReview })}>
          <Plus size={16} /> Add review
        </button>
      </div>

      {form && (
        <form
          className="admin-editor"
          onSubmit={(event) => {
            event.preventDefault();
            const rating = form.rating.trim() === "" ? undefined : Number(form.rating);
            save.mutate({
              id: form.id,
              authorName: form.authorName.trim(),
              tripLabelEn: form.tripLabelEn.trim() || undefined,
              tripLabelAr: form.tripLabelAr.trim() || undefined,
              bodyEn: form.bodyEn.trim() || undefined,
              bodyAr: form.bodyAr.trim() || undefined,
              rating,
              reviewedOn: form.reviewedOn ? new Date(`${form.reviewedOn}T12:00:00.000Z`) : undefined,
              isPublished: form.isPublished,
              sortOrder: Number(form.sortOrder) || 0,
            });
          }}
        >
          <div className="admin-editor-head">
            <div>
              <span className="admin-kicker">Review</span>
              <h2>{form.id ? "Edit review" : "Add review"}</h2>
            </div>
            <button type="button" onClick={() => setForm(null)} aria-label="Close">
              <X size={18} />
            </button>
          </div>
          <div className="admin-form-grid">
            <label>
              Customer name
              <input
                required
                value={form.authorName}
                onChange={(event) => setForm({ ...form, authorName: event.target.value })}
              />
              <small>Only a name they agreed you may show.</small>
            </label>
            <label>
              Rating out of 5
              <input
                type="number"
                min="1"
                max="5"
                value={form.rating}
                onChange={(event) => setForm({ ...form, rating: event.target.value })}
              />
              <small>Leave blank if they gave words but no score.</small>
            </label>
            <label>
              Trip (English)
              <input value={form.tripLabelEn} onChange={(event) => setForm({ ...form, tripLabelEn: event.target.value })} />
            </label>
            <label>
              Trip (Arabic)
              <input dir="rtl" value={form.tripLabelAr} onChange={(event) => setForm({ ...form, tripLabelAr: event.target.value })} />
            </label>
            <label className="is-wide">
              Review (English)
              <textarea rows={3} value={form.bodyEn} onChange={(event) => setForm({ ...form, bodyEn: event.target.value })} />
            </label>
            <label className="is-wide">
              Review (Arabic)
              <textarea dir="rtl" rows={3} value={form.bodyAr} onChange={(event) => setForm({ ...form, bodyAr: event.target.value })} />
              <small>Fill in at least one language. The other is optional.</small>
            </label>
            <label>
              Date given
              <input type="date" value={form.reviewedOn} onChange={(event) => setForm({ ...form, reviewedOn: event.target.value })} />
            </label>
            <label>
              Order
              <input
                type="number"
                min="0"
                value={form.sortOrder}
                onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
              />
              <small>Lower numbers show first.</small>
            </label>
            <label className="admin-check">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(event) => setForm({ ...form, isPublished: event.target.checked })}
              />
              Show on the public site
            </label>
          </div>
          <div className="admin-editor-actions">
            <button className="admin-button secondary" type="button" onClick={() => setForm(null)}>
              Cancel
            </button>
            <button className="admin-button" type="submit" disabled={save.isPending}>
              {save.isPending ? "Saving…" : "Save review"}
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="admin-loading">
          <Loader2 size={24} /> Loading reviews…
        </div>
      ) : reviews.length === 0 ? (
        <div className="empty-filter">
          <Star size={28} />
          <h3>No reviews yet.</h3>
          <p>The public reviews section stays hidden until you publish one here.</p>
        </div>
      ) : (
        <div className="admin-offer-table">
          {reviews.map((review) => (
            <article key={review.id} className="admin-review-row">
              <div>
                <strong>{review.authorName}</strong>
                <span>
                  {review.isPublished ? "Published" : "Draft"}
                  {typeof review.rating === "number" ? ` · ${review.rating}/5` : ""}
                </span>
              </div>
              <p>{review.bodyEn || review.bodyAr}</p>
              <div className="admin-inline-actions">
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      id: review.id,
                      authorName: review.authorName,
                      tripLabelEn: review.tripLabelEn ?? "",
                      tripLabelAr: review.tripLabelAr ?? "",
                      bodyEn: review.bodyEn ?? "",
                      bodyAr: review.bodyAr ?? "",
                      rating: review.rating ? String(review.rating) : "",
                      reviewedOn: dateInput(review.reviewedOn),
                      isPublished: review.isPublished,
                      sortOrder: String(review.sortOrder ?? 0),
                    })
                  }
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="admin-danger"
                  onClick={() => remove.mutate({ id: review.id })}
                >
                  <Trash2 size={15} /> Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Brand images
// ---------------------------------------------------------------------------

/**
 * One upload slot per fixed brand image.
 *
 * The panel names the Manus file each slot replaces, because the owner's copies of these nine
 * images are the only way to get them back and recognising the filename is how they will find them.
 */
export function BrandImagesPanel() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.admin.brandAssets.useQuery();
  const { data: mediaStatus } = trpc.travel.admin.mediaStatus.useQuery();
  const [busySlot, setBusySlot] = useState<string | null>(null);

  const uploadsEnabled = mediaStatus?.uploadsEnabled ?? true;
  const bySlot = useMemo(() => {
    const map = new Map<string, { url: string | null; altEn: string | null; altAr: string | null }>();
    for (const row of data ?? []) {
      map.set(row.slot, { url: row.url ?? null, altEn: row.altEn ?? null, altAr: row.altAr ?? null });
    }
    return map;
  }, [data]);

  const refresh = async () => {
    await utils.admin.brandAssets.invalidate();
    await utils.travel.brandAssets.invalidate();
  };

  const upload = trpc.admin.uploadBrandAsset.useMutation();
  const clear = trpc.admin.clearBrandAsset.useMutation();

  const onPick = async (slot: string, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Images must be 5 MB or smaller.");
      return;
    }
    setBusySlot(slot);
    try {
      await upload.mutateAsync({
        slot,
        filename: file.name,
        contentType: file.type as "image/jpeg" | "image/png" | "image/webp",
        base64: await fileAsBase64(file),
      });
      await refresh();
      toast.success("Image uploaded.");
    } catch (error) {
      toast.error(operatorErrorMessage(error, "The image could not be uploaded."));
    } finally {
      setBusySlot(null);
    }
  };

  const missing = BRAND_ASSET_SLOTS.filter((entry) => !resolveBrandAssetUrl(bySlot.get(entry.slot)?.url)).length;

  return (
    <section className="admin-section">
      <div className="admin-section-head">
        <div>
          <span className="admin-kicker">Brand images</span>
          <h2>
            <ImagePlus size={20} /> Logo, hero and destination photographs
          </h2>
          <p>
            These nine images were hosted by the old platform and are gone. Until you upload one,
            the site shows a clean text wordmark and plain brand-coloured panels instead — never a
            broken image and never a stock photograph standing in for a real hotel.
          </p>
        </div>
      </div>

      {missing > 0 && (
        <div className="admin-notice">
          <ImagePlus size={19} />
          <p>
            {missing} of {BRAND_ASSET_SLOTS.length} images are still to be uploaded. The site works
            without them.
          </p>
        </div>
      )}

      {!uploadsEnabled && (
        <div className="admin-error">
          <CircleAlert size={22} />
          <div>
            <strong>Image storage is not set up yet.</strong>
            <p>
              Uploads are disabled until Cloudflare R2 is configured where the site is hosted. See
              docs/media-storage.md.
            </p>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="admin-loading">
          <Loader2 size={24} /> Loading images…
        </div>
      ) : (
        <div className="brand-slot-grid">
          {BRAND_ASSET_SLOTS.map((entry) => {
            const current = bySlot.get(entry.slot);
            const url = resolveBrandAssetUrl(current?.url);
            const busy = busySlot === entry.slot;
            return (
              <article className="brand-slot" key={entry.slot}>
                <div className="brand-slot-preview">
                  {url ? (
                    <img src={url} alt={current?.altEn ?? entry.labelEn} />
                  ) : (
                    <div className="brand-slot-empty">Not uploaded</div>
                  )}
                </div>
                <div className="brand-slot-body">
                  <strong>{entry.labelEn}</strong>
                  <p>{entry.guidanceEn}</p>
                  <code className="brand-slot-legacy">{entry.legacyUrl.split("/").pop()}</code>
                  <div className="brand-slot-actions">
                    <label className={uploadsEnabled && !busy ? "admin-upload" : "admin-upload is-disabled"}>
                      {busy ? <Loader2 size={15} /> : <Upload size={15} />}
                      {url ? "Replace" : "Upload"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={!uploadsEnabled || busy}
                        onChange={(event) => onPick(entry.slot, event)}
                      />
                    </label>
                    {url && (
                      <button
                        type="button"
                        className="admin-danger"
                        disabled={busy}
                        onClick={async () => {
                          await clear.mutateAsync({ slot: entry.slot });
                          await refresh();
                          toast.success("Image removed; the built-in fallback is used again.");
                        }}
                      >
                        <Trash2 size={15} /> Remove
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Staff accounts and passwords
// ---------------------------------------------------------------------------

export function StaffPanel() {
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.admin.staff.useQuery();
  const { data: me } = trpc.admin.me.useQuery();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ email: "", name: "", role: "editor" as "admin" | "editor", password: "" });
  const [resetFor, setResetFor] = useState<number | null>(null);
  const [resetPassword, setResetPassword] = useState("");

  const refresh = async () => {
    await utils.admin.staff.invalidate();
  };

  const create = trpc.admin.createStaff.useMutation({
    onSuccess: async () => {
      toast.success("Staff account created. Give them the password you just set — they will be asked to change it.");
      await refresh();
      setAdding(false);
      setForm({ email: "", name: "", role: "editor", password: "" });
    },
    onError: (error) => toast.error(operatorErrorMessage(error, "The account could not be created.")),
  });

  const update = trpc.admin.updateStaff.useMutation({
    onSuccess: async () => {
      toast.success("Account updated.");
      await refresh();
    },
    onError: (error) => toast.error(operatorErrorMessage(error, "The account could not be updated.")),
  });

  const reset = trpc.admin.resetStaffPassword.useMutation({
    onSuccess: async () => {
      toast.success("Password set. They will be asked to change it when they next sign in.");
      await refresh();
      setResetFor(null);
      setResetPassword("");
    },
    onError: (error) => toast.error(operatorErrorMessage(error, "The password could not be set.")),
  });

  const accounts = data ?? [];

  return (
    <section className="admin-section">
      <div className="admin-section-head">
        <div>
          <span className="admin-kicker">Staff</span>
          <h2>
            <Users size={20} /> Who can sign in
          </h2>
          <p>
            Each person gets their own account and their own password. An <strong>editor</strong>{" "}
            manages content and enquiries; an <strong>administrator</strong> can also change these
            settings and these accounts.
          </p>
        </div>
        <button className="admin-button" type="button" onClick={() => setAdding(true)}>
          <UserPlus size={16} /> Add person
        </button>
      </div>

      {me?.isEnvironmentOwner && (
        <div className="admin-notice">
          <KeyRound size={19} />
          <p>
            You are signed in with the owner password from the server configuration. That login
            always works and cannot be removed here — create a staff account for yourself so you
            have a password you can change in the admin.
          </p>
        </div>
      )}

      {adding && (
        <form
          className="admin-editor"
          onSubmit={(event) => {
            event.preventDefault();
            create.mutate(form);
          }}
        >
          <div className="admin-editor-head">
            <div>
              <span className="admin-kicker">New account</span>
              <h2>Add a staff member</h2>
            </div>
            <button type="button" onClick={() => setAdding(false)} aria-label="Close">
              <X size={18} />
            </button>
          </div>
          <div className="admin-form-grid">
            <label>
              Email address
              <input
                required
                type="email"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
              <small>This is what they sign in with.</small>
            </label>
            <label>
              Full name
              <input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </label>
            <label>
              Role
              <select
                value={form.role}
                onChange={(event) => setForm({ ...form, role: event.target.value as "admin" | "editor" })}
              >
                <option value="editor">{ROLE_LABELS.editor.en}</option>
                <option value="admin">{ROLE_LABELS.admin.en}</option>
              </select>
              <small>{ROLE_DESCRIPTIONS[form.role].en}</small>
            </label>
            <label>
              First password
              <input
                required
                type="password"
                minLength={12}
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
              />
              <small>At least 12 characters. They will be asked to change it on first sign-in.</small>
            </label>
          </div>
          <div className="admin-editor-actions">
            <button className="admin-button secondary" type="button" onClick={() => setAdding(false)}>
              Cancel
            </button>
            <button className="admin-button" type="submit" disabled={create.isPending}>
              {create.isPending ? "Creating…" : "Create account"}
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="admin-loading">
          <Loader2 size={24} /> Loading accounts…
        </div>
      ) : accounts.length === 0 ? (
        <div className="empty-filter">
          <Users size={28} />
          <h3>No staff accounts yet.</h3>
          <p>Only the owner password from the server configuration can sign in. Add a person to change that.</p>
        </div>
      ) : (
        <div className="admin-offer-table">
          {accounts.map((account) => (
            <article key={account.id} className="admin-staff-row">
              <div>
                <strong>{account.name ?? account.email}</strong>
                <span dir="ltr">{account.email}</span>
                <small>
                  Last signed in {formatDateTime(account.lastSignedIn)}
                  {account.mustChangePassword ? " · must change password" : ""}
                </small>
              </div>
              <label>
                <select
                  value={account.role === "admin" ? "admin" : "editor"}
                  onChange={(event) =>
                    update.mutate({ id: account.id, role: event.target.value as "admin" | "editor" })
                  }
                >
                  <option value="editor">{ROLE_LABELS.editor.en}</option>
                  <option value="admin">{ROLE_LABELS.admin.en}</option>
                </select>
              </label>
              <span className={account.isActive ? "staff-state is-active" : "staff-state"}>
                {account.isActive ? "Active" : "Suspended"}
              </span>
              <div className="admin-inline-actions">
                <button type="button" onClick={() => setResetFor(account.id)}>
                  <KeyRound size={15} /> Set password
                </button>
                <button
                  type="button"
                  className={account.isActive ? "admin-danger" : ""}
                  onClick={() => update.mutate({ id: account.id, isActive: !account.isActive })}
                >
                  {account.isActive ? "Suspend" : "Reactivate"}
                </button>
              </div>

              {resetFor === account.id && (
                <form
                  className="staff-reset"
                  onSubmit={(event) => {
                    event.preventDefault();
                    reset.mutate({ id: account.id, password: resetPassword });
                  }}
                >
                  <label>
                    New password for {account.email}
                    <input
                      required
                      type="password"
                      minLength={12}
                      value={resetPassword}
                      onChange={(event) => setResetPassword(event.target.value)}
                    />
                  </label>
                  <button className="admin-button" type="submit" disabled={reset.isPending}>
                    Set
                  </button>
                  <button
                    className="admin-button secondary"
                    type="button"
                    onClick={() => {
                      setResetFor(null);
                      setResetPassword("");
                    }}
                  >
                    Cancel
                  </button>
                </form>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

/** Change your own password. Available to every signed-in account, editors included. */
export function PasswordPanel() {
  const utils = trpc.useUtils();
  const { data: me } = trpc.admin.me.useQuery();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");

  const change = trpc.admin.changeOwnPassword.useMutation({
    onSuccess: async () => {
      toast.success("Your password has been changed.");
      await utils.admin.me.invalidate();
      setCurrent("");
      setNext("");
      setConfirm("");
    },
    onError: (error) => toast.error(operatorErrorMessage(error, "Your password could not be changed.")),
  });

  return (
    <section className="admin-section">
      <div className="admin-section-head">
        <div>
          <span className="admin-kicker">Your account</span>
          <h2>
            <KeyRound size={20} /> Password
          </h2>
          {me?.email && <p dir="ltr">Signed in as {me.email}</p>}
        </div>
      </div>

      {me?.mustChangePassword && (
        <div className="admin-notice">
          <CircleAlert size={19} />
          <p>Your password was set by somebody else. Please choose your own below.</p>
        </div>
      )}

      {me?.isEnvironmentOwner ? (
        <div className="admin-notice">
          <KeyRound size={19} />
          <p>
            You are signed in with the owner password from the server configuration, which cannot be
            changed from here. Generate a new one with <code>pnpm admin:hash</code> and update
            ADMIN_PASSWORD_HASH where the site is hosted — or create a staff account for yourself,
            which gives you a password you can change here.
          </p>
        </div>
      ) : (
        <form
          className="admin-editor"
          onSubmit={(event) => {
            event.preventDefault();
            if (next !== confirm) {
              toast.error("The new password and the confirmation do not match.");
              return;
            }
            change.mutate({ currentPassword: current, newPassword: next });
          }}
        >
          <div className="admin-form-grid">
            <label>
              Current password
              <input required type="password" value={current} onChange={(event) => setCurrent(event.target.value)} />
            </label>
            <label>
              New password
              <input required type="password" minLength={12} value={next} onChange={(event) => setNext(event.target.value)} />
              <small>At least 12 characters. A short phrase you can remember beats a short jumble.</small>
            </label>
            <label>
              Confirm new password
              <input required type="password" minLength={12} value={confirm} onChange={(event) => setConfirm(event.target.value)} />
            </label>
          </div>
          <div className="admin-editor-actions">
            <button className="admin-button" type="submit" disabled={change.isPending}>
              {change.isPending ? "Saving…" : "Change password"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

/** Everything an administrator sees but an editor does not. */
export function AdminOnlyPanels({ user }: { user: { role?: string | null } | null | undefined }) {
  if (!canManageSettings(user)) return null;
  return (
    <>
      <SettingsPanel />
      <LegalReviewPanel />
      <StaffPanel />
    </>
  );
}
