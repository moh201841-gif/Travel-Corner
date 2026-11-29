/**
 * The enquiries CSV export.
 *
 * The export is built from text a stranger typed into a form on a public website and is then opened
 * in a spreadsheet by a member of staff. Two consequences drive these cases:
 *
 *   - A cell beginning `=`, `+`, `-`, `@`, tab or carriage return is treated as a **formula** by
 *     Excel, Numbers and LibreOffice. `=HYPERLINK("http://evil","click")` in a name field would
 *     execute when the file is opened. Every such value must be neutralised.
 *   - Arabic names are the normal case here, not an edge case, so the encoding must survive Excel.
 */
import { describe, expect, it } from "vitest";
import { csvCell, csvFilename, enquiriesToCsv, type EnquiryRow } from "./enquiryCsv";

const ROW: EnquiryRow = {
  id: 1,
  kind: "hotel_offer",
  status: "new",
  name: "Mona",
  phone: "01000000000",
  email: "mona@example.com",
  destination: "Sharm El Sheikh",
  createdAt: new Date("2026-11-20T08:30:00.000Z"),
};

describe("csvCell", () => {
  it("quotes every value", () => {
    expect(csvCell("plain")).toBe('"plain"');
    expect(csvCell(42)).toBe('"42"');
  });

  it("writes an empty pair for an absent value", () => {
    expect(csvCell(null)).toBe('""');
    expect(csvCell(undefined)).toBe('""');
  });

  it("doubles an inner quote", () => {
    // Otherwise the quote closes the cell and every column after it shifts.
    expect(csvCell('she said "yes"')).toBe('"she said ""yes"""');
  });

  it("keeps a comma or a newline inside the cell", () => {
    expect(csvCell("Cairo, Egypt")).toBe('"Cairo, Egypt"');
    expect(csvCell("line one\nline two")).toBe('"line one\nline two"');
  });

  it.each([
    ["=HYPERLINK(\"http://evil.example\",\"Click\")"],
    ["+1+1"],
    ["-2+3"],
    ["@SUM(A1:A9)"],
    ["\tleading tab"],
    ["\rleading carriage return"],
  ])("neutralises the formula %s", (value) => {
    const cell = csvCell(value);
    // A leading apostrophe is how a spreadsheet is told "this is text".
    expect(cell.startsWith('"\'')).toBe(true);
    expect(cell).toContain(value.replace(/"/g, '""'));
  });

  it("leaves an ordinary value that merely contains a risky character alone", () => {
    // Only the first character decides whether a spreadsheet evaluates a cell.
    expect(csvCell("Hurghada - Al Ahyaa")).toBe('"Hurghada - Al Ahyaa"');
    expect(csvCell("a@b.example")).toBe('"a@b.example"');
  });

  it("keeps Arabic text as it was typed", () => {
    expect(csvCell("منى عبد الله")).toBe('"منى عبد الله"');
  });

  it("writes a date as an ISO timestamp", () => {
    expect(csvCell(new Date("2026-11-20T08:30:00.000Z"))).toBe('"2026-11-20T08:30:00.000Z"');
  });

  it("writes an invalid date as empty rather than as 'Invalid Date'", () => {
    expect(csvCell(new Date("nonsense"))).toBe('""');
  });
});

describe("enquiriesToCsv", () => {
  it("starts with a header row", () => {
    const csv = enquiriesToCsv([ROW]);
    const [header] = csv.split("\r\n");
    expect(header).toContain('"ID"');
    expect(header).toContain('"Staff notes"');
    expect(header).toContain('"Notified"');
  });

  it("writes one row per enquiry, with CRLF endings", () => {
    const csv = enquiriesToCsv([ROW, { ...ROW, id: 2 }]);
    const lines = csv.split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain('"Mona"');
    expect(lines[2]).toContain('"2"');
  });

  it("writes only a header for an empty inbox", () => {
    expect(enquiriesToCsv([]).split("\r\n")).toHaveLength(1);
  });

  it("keeps every row the same width, whatever is missing", () => {
    // A row that drops a cell silently shifts every column after it.
    const csv = enquiriesToCsv([ROW, { id: 2, kind: "callback", status: "new" }]);
    const widths = csv.split("\r\n").map((line) => line.split('","').length);
    expect(new Set(widths).size).toBe(1);
  });

  it("neutralises a formula that arrived through a form field", () => {
    const csv = enquiriesToCsv([{ ...ROW, name: "=cmd|' /c calc'!A1", travellerNotes: "@SUM(1)" }]);
    expect(csv).toContain('"\'=cmd');
    expect(csv).toContain('"\'@SUM(1)"');
  });
});

describe("csvFilename", () => {
  it("names the file by the day it was exported", () => {
    expect(csvFilename(new Date("2026-11-29T22:10:00.000Z"))).toBe("travel-corner-enquiries-2026-11-29.csv");
  });
});
