# Travel Corner

The website for Travel Corner, a travel agency arranging **Egypt holidays** (Red Sea hotel packages
in Sharm El Sheikh and Hurghada), **Umrah programmes**, and trips planned to order.

The site is published in **English and Arabic**, as two complete versions rather than a translation
layer: `/en/...` reads left to right, `/ar/...` reads right to left, and both are maintained from the
same admin area.

Staff manage everything through `/admin` — packages, prices, Umrah programmes, images, reviews,
enquiries and the agency's own contact details. No code change is needed to publish a package, change
a price or expire an old offer.

**The site takes no payments and makes no bookings.** It collects enquiries, and a person confirms
availability and the current price before anything is agreed. That is a deliberate design decision,
stated on the public pages, and the code backs it up: there is no checkout anywhere in it.

---

## Running it on your own machine

You need [Node.js 22](https://nodejs.org) and [pnpm](https://pnpm.io/installation).

```bash
pnpm install
cp .env.example .env      # then read it: every variable is explained in place
pnpm dev
```

Open <http://localhost:3000>.

Without a database the public pages render with no packages, and `/admin` will say the login is not
configured. That is expected — see **Setting up** below for what to fill in.

| Command | What it does |
| --- | --- |
| `pnpm dev` | Runs the site locally and reloads as you edit. |
| `pnpm check` | Checks the TypeScript types. |
| `pnpm test` | Runs the test suite. |
| `pnpm build` | Builds the production bundle into `dist/`. |
| `pnpm start` | Runs the built bundle. |
| `pnpm admin:hash` | Turns a password you type into the hash that goes in `ADMIN_PASSWORD_HASH`. |
| `pnpm db:migrate` | Applies the database migrations in `drizzle/`. |

Run `pnpm check && pnpm test && pnpm build` before pushing; CI runs the same three.

---

## Setting up

Everything the site needs is an environment variable, and `.env.example` explains each one where it
is defined. The short version:

| Variable | Why |
| --- | --- |
| `DATABASE_URL` | The MySQL database. Without it the site runs but stores nothing. |
| `DATABASE_CA_PATH` | The database's TLS certificate, for a managed provider such as Aiven. |
| `JWT_SECRET` | Signs the admin session cookie. Any long random string. |
| `OWNER_OPEN_ID` | An opaque identifier for the owner account. |
| `ADMIN_PASSWORD_HASH` | The owner password, hashed by `pnpm admin:hash`. |
| `VITE_APP_ID` | Identifier embedded in the session cookie. Any stable non-empty string. |
| `SITE_URL` | The site's public address. Search engines need it; see **SEO** below. |
| `SMTP_*` | Sending details for the new-enquiry email. Optional. |
| `R2_*` | Cloudflare R2, for uploaded images. Optional. |

**If you are not a programmer**, follow
[docs/deployment-for-owners.md](docs/deployment-for-owners.md) instead. It is written step by step,
names every account you have to create yourself, and does not assume you have used a terminal.

---

## Adding a hotel package

1. Go to `/admin` and sign in.
2. Under **Egypt holidays**, press **Add hotel package**.
3. Fill in the slug (the web address, e.g. `sharm-royal-4n`), the destination and hotel name in both
   English and Arabic, the days and nights, the board arrangement, and the price.
4. Press **Create package**. The form stays open so you can add images straight away.
5. Add a cover image and any gallery images, and write the alt text in both languages.
6. Tick **Publish on the public site** when it is ready, and save.

Things worth knowing:

- **The price shows as "From", with the date it was last updated.** That date comes from when you
  last saved a price, so keeping it current is what makes the figure credible.
- **A package with several price periods** is edited under *Price periods & occupancy*, not in the
  single price box — the box is disabled in that case, because there would be no way to tell which
  period you meant.
- **Expire rather than delete.** *Expire / archive* takes a package off the public site and keeps it
  for reference. Packages also disappear by themselves once their valid-until date passes.
- **An error message names what is wrong.** A duplicate slug says so; a validation problem names the
  field. If you see "the database schema is out of date", the migrations need applying.

## Adding an Umrah programme

Same shape, under **Umrah programs**: slug, title in both languages, departure and return, airline,
Makkah and Madinah hotels, then the occupancy rates (quad, triple, double) under *Occupancy rates*.
A programme is hidden automatically once its departure date passes.

## The enquiries inbox

Everything sent from the website appears under **Enquiries**. Set a status (New → Contacted →
Qualified → Closed), keep notes so the next person knows where it got to, and use **Export to CSV**
for a spreadsheet.

If an address is set under *Business details → Send new enquiries to* and the SMTP variables are
configured, each new enquiry is also emailed. If it is not, the inbox says so plainly rather than
letting you assume somebody was notified.

## Your own details, and the things the site will not invent

Under **Business details** you enter the phone numbers, WhatsApp number, email, office address,
working hours, social links, licence or tourism registration number and registered company name.

**Every one of these is blank until you enter it, and the public site hides the block that would
show it.** There is no placeholder address, no example licence number and no sample review anywhere
in this codebase — a travel agency displaying an invented licence number is making a claim it cannot
support. The same applies to reviews: the section does not appear on the site at all until you
publish one.

## Staff accounts

Under **Staff**, each person gets their own account and password:

- an **editor** manages content and enquiries;
- an **administrator** can also change the business details and the staff accounts.

The owner password in `ADMIN_PASSWORD_HASH` always works and cannot be deleted from the admin — it is
how you get back in if every account is locked out. Sign in with an email address and password for a
staff account, or leave the email blank to use the owner password.

---

## Deployment

The site is one Node process serving both the API and the built front end, so it deploys anywhere
that runs Node 22.

- **[docs/deployment-for-owners.md](docs/deployment-for-owners.md)** — step by step, for a
  non-programmer. Start here.
- **[docs/deployment-render-aiven.md](docs/deployment-render-aiven.md)** — Render + Aiven MySQL,
  including the TLS certificate setup and how to read a failed sign-in.
- **[docs/deployment-railway.md](docs/deployment-railway.md)** — the same build and start commands on
  Railway, and the full environment-variable table.
- **[docs/media-storage.md](docs/media-storage.md)** — Cloudflare R2 for uploaded images.

Migrations do not run on deploy. Apply them with the **Database migration (manual)** workflow under
the repository's Actions tab, which asks you to type `MIGRATE` to confirm.

---

## SEO

- `/robots.txt` and `/sitemap.xml` are generated by the server from `SITE_URL`, so their URLs are
  absolute. The sitemap includes every hotel package and Umrah programme, not just the fixed pages.
- Each page has its own title and description in both languages, plus canonical and `hreflang` tags
  pointing at the translation of that same page.
- The tags are written into the HTML before it is sent, so a crawler or a WhatsApp link preview gets
  the right ones without running the app.
- `SITE_URL` must be set, or the site works but `/sitemap.xml` answers 503 and says why. A sitemap of
  relative URLs would be rejected by a search engine, which is worse than not having one.

---

## Legal pages

Privacy, Terms, and Booking & Cancellation are published at `/en/privacy`, `/en/terms`,
`/en/booking-policy` and their Arabic equivalents, and linked in the footer of every page.

**They are drafts.** Every one carries a visible notice saying a lawyer has not checked it, and each
lists the decisions still outstanding — a retention period, a cancellation schedule, the governing
law. Nothing in them states a term nobody has decided. Record the review under **Legal pages** in the
admin once it has happened, and the notice comes off.

---

## How it is built

| Layer | What |
| --- | --- |
| Front end | React 19, TypeScript, Vite 7, Tailwind 4, Wouter for routing |
| API | Express + tRPC, one process serving the API and the static build |
| Database | MySQL via Drizzle ORM; migrations in `drizzle/` |
| Auth | Password login, session in a signed JWT cookie |
| Images | Cloudflare R2 (S3-compatible) |
| Tests | Vitest |

```
client/src/        the public site and the admin area
  components/      shared UI, including the brand fallbacks and conversion sections
  pages/           one file per route group
  lib/             client helpers
server/            Express, tRPC routers, data access
  _core/           auth, media, mail, page metadata, static serving
  routers/         the API contract
shared/            used by both ends: page metadata, legal and FAQ copy, roles, brand slots
drizzle/           schema and migrations
docs/              deployment, media, operator guides, and the project's history
```

`shared/` is the part worth understanding first. Page metadata, the legal and FAQ copy, the role
rules and the brand-image slots all live there precisely because the server and the browser must
agree about them — the server writes the page tags into the HTML and the client re-applies them on
navigation, and if the two disagreed a crawler and a visitor would see different pages.

## Project history

`docs/` carries the earlier reports, kept because they record decisions rather than plans:
[project-handoff.md](docs/project-handoff.md),
[business-content-ledger.md](docs/business-content-ledger.md) (what was taken from the supplied
material and what was deliberately left out),
[brand-and-design.md](docs/brand-and-design.md) (the visual direction and its colours and
typefaces), [admin-operator-guide.md](docs/admin-operator-guide.md),
[data-mapping-report.md](docs/data-mapping-report.md),
[poster-migration-report.md](docs/poster-migration-report.md) and
[delivery-history.md](docs/delivery-history.md).
