# Putting the site online — step by step

This guide is for the owner of Travel Corner, not a programmer. It assumes you have never used a
terminal and do not want to. Every step is something you do in a web browser.

Work through it in order. It takes about an hour and a half the first time, most of which is waiting.

**Nothing here is done for you.** You create the accounts, you hold the passwords, and you decide
what to spend. Where a service has a free tier this guide says so, and where the free tier has a real
drawback it says that too.

---

## What you are building

Four separate services, each doing one job:

| What | Which service | Cost |
| --- | --- | --- |
| Runs the website | **Render** | Free tier available, with a real drawback — see below |
| Stores the packages, enquiries and settings | **Aiven for MySQL** | Free tier available |
| Stores the images you upload | **Cloudflare R2** | Free up to 10 GB, which is far more than this site needs |
| Sends the "new enquiry" email | **Any mailbox you already have** | Free |

They are separate on purpose. If you later want to move the website to a different host, your data
and your images stay where they are.

### Read this before you choose the Render free tier

On Render's free plan the website **goes to sleep after about 15 minutes with no visitors**. The next
person to arrive waits roughly 50 seconds for it to wake up. Most people give up well before that.

That is fine while you are setting things up and showing it to colleagues. It is not fine for a site
you are advertising. Render's paid tier removes the sleeping; at the time of writing the entry plan is
around 7 US dollars a month, but **check the current price yourself** at
<https://render.com/pricing> — prices change and this guide cannot be trusted on that point.

Everything in this guide works identically on either plan. You can start free and upgrade later
without redoing any of it.

---

## Before you start: things to have ready

- The **email address** you want new enquiries sent to.
- Your **phone number, WhatsApp number and office address** as you want them shown.
- Your **tourism licence or registration number**, and which authority issued it.
- Your **logo**, and any photographs you own the rights to. Nine images are expected — see step 9.
  You do not need them to go live.
- A **password manager**, or at least a safe place to write down passwords. You will create several
  and some of them are shown only once.

---

## Step 1 — Create the database (Aiven)

1. Go to <https://aiven.io> and create a free account.
2. Choose **Create service** → **MySQL**.
3. Pick the **Free** plan. Choose the region closest to Egypt that is offered.
4. Name it something you will recognise, such as `travel-corner-db`.
5. Press **Create service**, then wait. It takes a few minutes to say **Running**.

Now collect three things from the service's **Overview** page. Keep them somewhere safe:

- the **Host** (something like `mysql-xxxx.aivencloud.com`),
- the **Port**, the **User**, the **Password** and the **Database name**,
- the **CA Certificate** — press **Download** next to it. You get a file called `ca.pem`. Open it in
  Notepad or TextEdit; it is text beginning `-----BEGIN CERTIFICATE-----`. You will paste the whole
  thing, including that line, in step 4.

Then build one line of text — your **database address**. Take this pattern:

```
mysql://USER:PASSWORD@HOST:PORT/DATABASE
```

and replace the five capitalised parts with your values. For example:

```
mysql://avnadmin:your-database-password@mysql-abc123.aivencloud.com:12345/defaultdb
```

(The password above is a placeholder. Aiven's real ones begin `AVNS_` — a shape GitHub's secret
scanner recognises, which is worth knowing: if you ever paste a real one into a file in this
repository, the push will be blocked. Keep it in Render's environment settings, never in a file.)

Two warnings:

- **Do not copy the ready-made connection string Aiven offers you.** It has `?ssl-mode=REQUIRED` on
  the end, which this site's database driver does not understand — it would ignore it and connect
  without encryption. Build the line by hand as above, with nothing after the database name.
- If your password contains `@`, `:`, `/` or `?`, it has to be percent-encoded. Easiest is to
  reset the password in Aiven to one with only letters and numbers.

---

## Step 2 — Create the image storage (Cloudflare R2)

1. Go to <https://dash.cloudflare.com> and create a free account.
2. In the sidebar choose **R2**. You will be asked to add a payment card even for the free tier.
   Nothing is charged below 10 GB stored; this site will use a tiny fraction of that.
3. **Create bucket**. Name it `travel-corner-media`. Leave the location automatic.
4. From the R2 overview page, copy your **Account ID**.
5. Choose **Manage R2 API Tokens** → **Create API token**.
   - Permission: **Object Read & Write**.
   - Scope it to the `travel-corner-media` bucket only.
   - Create it, then copy the **Access Key ID** and the **Secret Access Key**.
     **The secret is shown once.** Save it now.

Leave the bucket private. The site serves images through short-lived signed links, so nothing extra
is needed.

---

## Step 3 — Prepare the enquiry email

You need a mailbox the site can send *from*. Any mailbox works and no paid service is required.

**If you use Gmail or Google Workspace:**

1. Turn on 2-step verification on the account: <https://myaccount.google.com/security>.
2. Create an **App Password**: <https://myaccount.google.com/apppasswords>. Choose "Mail", give it
   the name "Travel Corner website", and copy the 16-character password it shows.
3. Your sending details are: host `smtp.gmail.com`, port `587`, user your full Gmail address,
   password the App Password from step 2.

Your ordinary Gmail password will not work — Google blocks it for this. The App Password is the whole
point of this step.

**If you use another provider**, find its "SMTP settings" page. You need the host, the port (almost
always 587), your username and your password.

---

## Step 4 — Create the website service (Render)

1. Go to <https://render.com> and sign up, choosing **Sign up with GitHub** so it can read the code.
2. Choose **New** → **Web Service**.
3. Connect the `Travel-Corner` repository and pick the branch you want published — `main` unless you
   have been told otherwise.
4. Fill in:
   - **Name**: `travel-corner`
   - **Region**: the one closest to Egypt
   - **Runtime**: Node
   - **Build Command**: `pnpm install --frozen-lockfile && pnpm build`
   - **Start Command**: `pnpm start`
   - **Health Check Path**: `/`
5. **Do not create it yet.** Scroll to the environment settings first.

### Add the CA certificate as a Secret File

Under **Advanced** → **Secret Files** → **Add Secret File**:

- **Filename**: `aiven-ca.pem` — exactly that, including the `.pem`
- **Contents**: paste the entire `ca.pem` text from step 1, including the `-----BEGIN CERTIFICATE-----`
  and `-----END CERTIFICATE-----` lines.

### Add the environment variables

Still under **Advanced**, add each of these. The ones marked **required** must be right or the site
will not start — which is deliberate: it is better than starting and failing on every page.

| Name | Value | |
| --- | --- | --- |
| `NODE_ENV` | `production` | required |
| `DATABASE_URL` | the database address you built in step 1 | required |
| `DATABASE_CA_PATH` | `/etc/secrets/aiven-ca.pem` | required |
| `TZ` | `UTC` | required |
| `JWT_SECRET` | a long random string — see below | required |
| `OWNER_OPEN_ID` | a short made-up identifier, e.g. `travel-corner-owner-7f3a` | required |
| `ADMIN_PASSWORD_HASH` | see step 5 — **come back and fill this in** | required |
| `VITE_APP_ID` | `travel-corner` | required |
| `SITE_URL` | leave blank for now; you get the address in step 6 | |
| `R2_ACCOUNT_ID` | the Account ID from step 2 | |
| `R2_BUCKET` | `travel-corner-media` | |
| `R2_ACCESS_KEY_ID` | from step 2 | |
| `R2_SECRET_ACCESS_KEY` | from step 2 | |
| `SMTP_HOST` | e.g. `smtp.gmail.com` | |
| `SMTP_PORT` | `587` | |
| `SMTP_USER` | your sending email address | |
| `SMTP_PASSWORD` | the App Password from step 3 | |
| `SMTP_FROM` | the same address as `SMTP_USER` | |

For `JWT_SECRET`, use <https://generate-secret.vercel.app/48> or any random-password generator set to
48 characters. It does not matter what it is, only that it is long, random, and not reused anywhere
else. Changing it later signs everyone out.

Paste every value **on one line with no quotation marks around it**. A stray quote or a line break in
`ADMIN_PASSWORD_HASH` used to make the site report "Incorrect password" for a password that was
perfectly correct; the site now strips surrounding spaces and quotes and tells you plainly if the
value is unusable, but it is still easiest to paste cleanly.

**Do not set `PORT`.** Render provides it.

---

## Step 5 — Create your admin password

The site stores a scrambled version of your password, never the password itself, so you have to
create that scrambled version. There is no way to do this in a browser, so pick one:

**Easiest — ask whoever set the site up.** They run one command (`pnpm admin:hash`), type the
password you choose, and send you back a line beginning `scrypt$`. That line is what goes in
`ADMIN_PASSWORD_HASH`. The password itself is never written down anywhere.

**Or do it yourself**, if you are willing to use a terminal once. On a Mac or Linux machine with
Node 22 installed:

```bash
git clone https://github.com/moh201841-gif/Travel-Corner.git
cd Travel-Corner
pnpm install
pnpm admin:hash
```

It asks for a password, you type it (nothing appears as you type — that is normal), and it prints one
line beginning `scrypt$`. Copy that whole line into `ADMIN_PASSWORD_HASH` in Render.

Choose a password of at least 12 characters. A short phrase you will remember beats a short jumble
you will write on a note.

**The password and the hash are a matched pair.** If you run the command twice you get two different
hashes, and only the password from the same run will work with the hash you paste. Discard the other.

Now press **Create Web Service** in Render. The first build takes five to ten minutes.

---

## Step 6 — Tell the site its own address

When the build finishes, Render shows your address at the top — something like
`https://travel-corner.onrender.com`. Open it; you should see the site, with no packages yet.

Go back to Render's **Environment** tab, set `SITE_URL` to that address exactly (no trailing slash),
and save. Render restarts the site automatically.

This matters more than it looks. Without it, search engines get no sitemap, and a link shared on
WhatsApp or Facebook shows no preview.

---

## Step 7 — Create the database tables

The database is empty. Filling in its structure is a separate, deliberate step, because it changes
your data and should never happen by accident on a deploy.

1. Go to the repository on GitHub → the **Actions** tab.
2. Choose **Database migration (manual)** in the left-hand list.
3. Press **Run workflow**. Type `MIGRATE` in the confirmation box — exactly that, in capitals — and
   run it.
4. Wait for the green tick. It takes a minute or two.

It needs two secrets stored in the repository first. Under **Settings** → **Environments**, create an
environment called `production-db`, and add two secrets to it:

- `DATABASE_URL` — the same database address from step 1
- `AIVEN_CA_PEM` — the full `ca.pem` text from step 1

While you are there, consider adding yourself as a **required reviewer** on that environment. It
means any future run of this workflow waits for you to approve it.

Re-running the workflow later is safe: it skips anything already applied.

---

## Step 8 — Sign in and enter your details

1. Go to `https://your-address/admin`.
2. Leave the email box **blank** and enter the password from step 5. (The email box is for staff
   accounts, which you create in step 10.)
3. Under **Business details**, fill in your phone numbers, WhatsApp number, email, office address,
   working hours, social links, licence number and registered company name.

Fill in only what is true. Every field you leave blank is simply hidden on the public site — there
are no placeholders, and nothing is invented for you. An empty licence field shows nothing; a wrong
one is a claim you cannot support.

Set **Send new enquiries to** to the address from step 3.

Then send yourself a test enquiry from the public contact form, and check both that the email arrives
and that it appears under **Enquiries**.

---

## Step 9 — Upload your images

Under **Brand images** there are nine slots. Each names what it is for and the old filename it
replaces, so you can recognise your own copies.

Until a slot is filled, the site shows a clean text wordmark and plain brand-coloured panels. It does
not look broken, and it does not show a stock photograph in place of a real hotel. Upload what you
have and leave the rest.

The most visible two are the **full logo** and the **homepage hero photograph**. Do those first.

---

## Step 10 — Add your staff

Under **Staff**, add each person who needs access:

- **Editor** — packages, Umrah programmes, prices, images, reviews and enquiries. This is what the
  sales team needs.
- **Administrator** — all of that, plus the business details and the staff accounts themselves.

You set their first password and tell them what it is; they are asked to change it when they first
sign in. They sign in with their **email address** and password, unlike you in step 8.

Keep the owner password from step 5 somewhere safe. It always works and cannot be deleted from the
admin, which is how you get back in if everything else is locked out.

---

## Step 11 — Have the legal pages reviewed

The site publishes Privacy, Terms, and Booking & Cancellation pages. **They are drafts**, and each
one says so on the page, where visitors can see it.

They describe how the site actually works and they deliberately state no term nobody has decided. The
admin's **Legal pages** panel lists exactly what is outstanding — among them:

- how long enquiry records are kept;
- the cancellation charges, if any are to be published;
- which law applies and which courts would hear a dispute;
- whether a deposit is taken, and when the balance is due.

Send the three pages to a lawyer, get them reviewed, make whatever changes they ask for, and then
record the review in that panel. The draft notice comes off the public pages at that point.

Until then the pages are honest about their status, which is the right trade: having them marked as
drafts is better than not having them, and far better than publishing invented cancellation terms.

---

## Step 12 — Tell Google the site exists

1. Go to <https://search.google.com/search-console> and add your site.
2. Verify ownership. The DNS method is the most reliable if you have a custom domain; otherwise use
   the HTML tag method and ask whoever set the site up to add the tag.
3. Submit your sitemap: `https://your-address/sitemap.xml`.

It takes days to weeks for pages to appear in results. That is normal.

---

## Using your own domain name

1. Buy the domain from any registrar.
2. In Render, go to **Settings** → **Custom Domains** → **Add Custom Domain**.
3. Render tells you which DNS records to create. Create them at your registrar.
4. Wait — DNS changes can take a few hours.
5. **Update `SITE_URL` in Render to the new address.** If you forget this, every search engine and
   every shared link still points at the old `onrender.com` address.

Render provides the HTTPS certificate automatically.

---

## Everything you must supply yourself

Accounts to create:

- [ ] Aiven (database)
- [ ] Cloudflare (image storage) — requires a payment card even on the free tier
- [ ] Render (the website)
- [ ] GitHub — you already have this
- [ ] Google Search Console (optional, but do it)
- [ ] A domain registrar (optional)

Values only you can provide:

- [ ] The admin password, and the hash made from it (step 5)
- [ ] `JWT_SECRET` and `OWNER_OPEN_ID` (step 4)
- [ ] The database host, user, password, database name and CA certificate (step 1)
- [ ] The R2 account ID, bucket name, access key ID and secret (step 2)
- [ ] The SMTP host, user and App Password (step 3)
- [ ] Your phone, WhatsApp, email, address, working hours and social links (step 8)
- [ ] Your licence or tourism registration number and the issuing authority (step 8)
- [ ] Your logo and photographs (step 9)
- [ ] A lawyer's review of the three legal pages (step 11)

Decisions nobody can make for you:

- [ ] Whether to pay for Render so the site does not sleep
- [ ] How long enquiry records are kept
- [ ] Your cancellation and deposit terms

---

## What is not included, and why

**A WhatsApp notification when an enquiry arrives.** You asked whether this could be done without a
paid service. Honestly: not properly.

- **WhatsApp Business Cloud API** (Meta's own) has a free allowance, but a message your business
  *starts* is a "business-initiated" conversation and is charged per message after the allowance. It
  also needs a verified Meta Business account, a dedicated phone number that is not already on
  WhatsApp, and a message template approved by Meta. That is a real setup cost in time even where the
  money is small.
- **Twilio, 360dialog, Wati and similar** are all paid, on top of Meta's own per-message charge.
- **Unofficial libraries** that drive WhatsApp Web get accounts banned. They also need a phone
  session kept alive on a server. Not suitable for a business number.

What you have instead, at no cost: the email notification, and the inbox itself. If you want
something closer to instant, two options that genuinely cost nothing:

1. **Set a mail rule** so enquiry emails are marked important, and turn on phone notifications for
   that mailbox. In practice this arrives within seconds.
2. **Keep the admin inbox open** on a phone or tablet in the office. New enquiries show a count by
   each status.

If you later decide the Cloud API is worth it, the place to add it is beside the email notification
in `server/_core/mailer.ts`, where the notification outcome is already recorded per enquiry.

**Online payment or booking.** The site does not take payments and does not create bookings. This is
a deliberate design decision, stated on the public pages, and adding it would be a much larger piece
of work — payment handling, refunds, and the regulatory obligations that come with holding customers'
money.

---

## When something goes wrong

| What you see | What it means |
| --- | --- |
| The site takes ~50 seconds to load, then works | Render's free tier woke it up. Upgrade to stop it sleeping. |
| `/admin` says "Administrator login is not configured" | A required variable is missing, or `ADMIN_PASSWORD_HASH` cannot be read. Render's **Logs** tab names which. |
| `/admin` says "Incorrect password" | The password does not match the hash. If you generated more than one, the password and hash must be from the same run. |
| "Too many attempts" | Five failed attempts. It clears after 15 minutes, or immediately if you restart the service in Render. |
| "The database schema is out of date" when saving | Step 7 has not been run, or not since the last update. |
| Images will not upload | The `R2_*` variables are missing or wrong. The **Brand images** panel says so at the top. |
| The inbox says no email was sent | Either no notification address is set, or the `SMTP_*` variables are wrong. The inbox states which. |
| A page shows no address, hours or licence | Those fields are empty in **Business details**. That is the intended behaviour, not a fault. |
| `/sitemap.xml` returns an error | `SITE_URL` is not set. See step 6. |

Render's **Logs** tab is the first place to look. The site is deliberately noisy about
misconfiguration and deliberately quiet about normal operation, so a line in the log usually names
the variable at fault.
