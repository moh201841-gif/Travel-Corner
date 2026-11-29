/**
 * Export the enquiries inbox as a CSV file.
 *
 * Built in the browser from the rows the inbox already has, so there is no extra server route and
 * nothing is sent anywhere — the file is assembled and handed to the download, and customer data
 * never leaves the staff member's machine beyond where it already was.
 *
 * Two details that matter more than they look:
 *
 *   - **Formula injection.** A spreadsheet treats a cell starting with `=`, `+`, `-`, `@`, tab or
 *     carriage return as a formula. An enquiry's name or notes field is typed by a stranger, so a
 *     value like `=HYPERLINK(...)` would execute when a staff member opens the export. Every such
 *     value is prefixed with an apostrophe, which spreadsheets read as "this is text".
 *   - **A UTF-8 byte-order mark.** Without it Excel on Windows reads the file as a legacy code page
 *     and every Arabic name in the export is mojibake.
 */

export type EnquiryRow = {
  id: number;
  kind: string;
  status: string;
  name?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  preferredContact?: string | null;
  destination?: string | null;
  travellers?: string | null;
  budget?: string | null;
  preferences?: string | null;
  travellerNotes?: string | null;
  language?: string | null;
  sourcePath?: string | null;
  staffNotes?: string | null;
  notifiedAt?: Date | string | null;
  /** Why the notification failed, when it did. An SMTP message, not customer data. */
  notifyError?: string | null;
  createdAt?: Date | string | null;
  updatedAt?: Date | string | null;
};

/** The columns, in the order a staff member reads them. */
const COLUMNS: Array<{ header: string; read: (row: EnquiryRow) => unknown }> = [
  { header: "ID", read: (row) => row.id },
  { header: "Received", read: (row) => row.createdAt },
  { header: "Type", read: (row) => row.kind },
  { header: "Status", read: (row) => row.status },
  { header: "Name", read: (row) => row.name },
  { header: "Phone", read: (row) => row.phone },
  { header: "WhatsApp", read: (row) => row.whatsapp },
  { header: "Email", read: (row) => row.email },
  { header: "Preferred contact", read: (row) => row.preferredContact },
  { header: "Destination", read: (row) => row.destination },
  { header: "Travellers", read: (row) => row.travellers },
  { header: "Budget", read: (row) => row.budget },
  { header: "Preferences", read: (row) => row.preferences },
  { header: "Notes from customer", read: (row) => row.travellerNotes },
  { header: "Staff notes", read: (row) => row.staffNotes },
  { header: "Site language", read: (row) => row.language },
  { header: "Came from", read: (row) => row.sourcePath },
  { header: "Notified", read: (row) => row.notifiedAt },
];

const RISKY_FIRST_CHARACTERS = new Set(["=", "+", "-", "@", "\t", "\r"]);

/** One CSV cell: formula-neutralised, quoted, with inner quotes doubled. */
export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '""';

  let text: string;
  if (value instanceof Date) text = Number.isNaN(value.getTime()) ? "" : value.toISOString();
  else if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) text = value;
  else text = String(value);

  if (text.length > 0 && RISKY_FIRST_CHARACTERS.has(text[0]!)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

/** The whole file, including the header row. CRLF line endings, as the CSV convention expects. */
export function enquiriesToCsv(rows: readonly EnquiryRow[]): string {
  const header = COLUMNS.map((column) => csvCell(column.header)).join(",");
  const body = rows.map((row) => COLUMNS.map((column) => csvCell(column.read(row))).join(","));
  return [header, ...body].join("\r\n");
}

/** `travel-corner-enquiries-2026-11-29.csv` */
export function csvFilename(now = new Date()): string {
  return `travel-corner-enquiries-${now.toISOString().slice(0, 10)}.csv`;
}

/**
 * Hand the CSV to the browser as a download.
 *
 * Split from the string building so the formatting is unit-testable without a DOM.
 */
export function downloadEnquiriesCsv(rows: readonly EnquiryRow[], now = new Date()): void {
  // ﻿ is the byte-order mark that tells Excel the file is UTF-8.
  const blob = new Blob([`﻿${enquiriesToCsv(rows)}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = csvFilename(now);
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Released on the next tick: revoking synchronously can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
