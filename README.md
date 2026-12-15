# Vora Cargo — freight website, customer portal and admin

Website for a freight forwarder serving Timor-Leste (sea, air, road, customs, warehousing):
a public marketing site with quote wizard and shipment tracking, a customer portal
("My Vora Cargo"), and a staff admin.

**Stack:** Next.js 16 (App Router, React 19, TypeScript) · Prisma 6 · MySQL 8 · Zod · bcryptjs · lucide-react

## What's in it

| Area | Paths | What it does |
| --- | --- | --- |
| Public site | `/`, `/services`, `/schedules`, `/about`, `/careers`, `/contact`, `/news`, `/guides`, `/legal/privacy`, `/legal/terms` | Marketing pages. Schedules, news and guides come from the database and are edited in the admin. |
| Quote | `/quote` | 4-step wizard (route, cargo, services, your details) for Sea FCL / Sea LCL / Air / Road, with extras (customs, pickup, door delivery, warehousing, insurance). Saves a `QT-…` request. |
| Tracking | `/track`, `/track/VC…`, `GET /api/track/VC…` | Public tracking by number: milestones, route, details, event log. |
| Customer portal | `/register`, `/login`, `/account/*`, `/book/[id]` | Customers see their quotes, accept a priced quote (creates the booking and tracking number), upload customs documents, download documents from staff, and see invoices with bank-transfer payment. |
| Admin | `/admin/*` | Quotes (price and send), shipments (milestones, legs, documents, invoices), invoices, customers (verify, reset password), contact messages, schedules, news and guides, users and roles. |

```
src/
  app/                    pages and API routes (see table above)
    admin/actions.ts      all staff server actions
    account/actions.ts    customer actions (profile, accept quote, report payment)
    public-actions.ts     contact form, register, customer login/logout
    api/documents/        upload + download (owner customer or staff only)
  components/             public UI, portal UI, admin/ UI
  lib/
    site.ts               company details, services, testimonials, careers  <- edit your business info here
    validation.ts         transport modes, extras, quote schema
    tracking.ts           tracking numbers (VC + 10 digits, Luhn), milestone statuses
    permissions.ts        staff permission keys + default roles
    auth.ts               signed-cookie sessions (staff)
    customer-auth.ts      signed-cookie sessions (customers)
    documents.ts          file storage in storage/uploads (15 MB, PDF/image/Word/Excel)
  proxy.ts                guards /admin, /api/admin, /account and /book
prisma/
  schema.prisma           data model
  seed.ts                 sample data
public/images/            photos used on the site
storage/uploads/          uploaded documents (not committed)
```

## Quick start

```bash
npm install
cp .env.example .env            # edit DATABASE_URL, ADMIN_PASSWORD, AUTH_SECRET
docker compose up -d            # local MySQL (or point DATABASE_URL at your own server)
npm run db:push                 # create tables
npm run db:seed                 # optional sample data
npm run dev                     # http://localhost:3000
```

### Upgrading from the earlier trucking version

The data model changed (transport modes, milestone statuses, new tables), so the old tables
cannot be converted in place. On a database that only holds sample data:

```bash
npm install
npx prisma db push --force-reset   # DROPS ALL TABLES AND DATA, then recreates them
npm run db:seed
```

`--force-reset` deletes every quote, shipment, user and role. Your first admin account is
recreated from `ADMIN_USER` / `ADMIN_PASSWORD` at the next sign-in (or by the seed). If the
database holds anything you need, export it first.

### Sample logins (after `npm run db:seed`)

| Who | Where | Email | Password |
| --- | --- | --- | --- |
| Administrator | `/admin/login` | `ADMIN_USER` from `.env` (`admin` works) | `ADMIN_PASSWORD` from `.env` |
| Dispatcher | `/admin/login` | `dispatch@voracargo.com` | `dispatch123` |
| Customer | `/login` | `ana@timorbuild.tl` | `customer123` |

Delete or change the sample accounts before going live.

## How the flow works

1. A visitor fills in `/quote`. The request appears in **Admin → Quotes** as New.
2. Staff open it, fill in **Price** (freight, customs, delivery, valid until, next departure)
   and send it. The quote becomes Quoted.
3. The customer signs in (registering with the same email links earlier quotes to the account),
   opens the quote under **My Vora Cargo → Quotes** and confirms the booking. This creates a
   shipment with a tracking number and requests a commercial invoice and packing list.
4. The customer uploads documents on the shipment page; staff approve or reject them, and can
   upload documents for the customer (bill of lading, customs declaration, proof of delivery).
5. Staff add milestones as the cargo moves. Each one updates the public tracking page.
6. Staff issue an invoice (`INV-YYYY-NNNN`). The customer pays by bank transfer and clicks
   "I've paid"; staff mark it paid once the money arrives.

Staff can also create a shipment directly (**Shipments → New shipment**) without a quote.

Milestones: `BOOKED → CARGO_RECEIVED → DEPARTED → ARRIVED → CUSTOMS_CLEARED → OUT_FOR_DELIVERY → DELIVERED`,
plus `ON_HOLD` and `CANCELLED`.

Tracking numbers are `VC` + 9 random digits + a Luhn check digit (so typos are caught), shown
as `VC 4821 0937 56`; the public link is `NEXT_PUBLIC_SITE_URL/track/VC4821093756`.

There is no online card payment and no outgoing email: "Email customer" opens a pre-written
email in the staff member's mail app, and payments are confirmed by staff.

## Things to replace before going live

Everything below is sample content and lives in `src/lib/site.ts` unless noted:

- Address, phone, WhatsApp and email addresses
- **Bank details** (`COMPANY.bank`) shown to customers on unpaid invoices
- Company figures (years in operation, shipments per year…), testimonials and job listings
- Social links
- Privacy and terms text in `src/app/legal/[slug]/page.tsx`
- Routes and transit times (**Admin → Schedules**) and articles (**Admin → News & guides**)
- Photos in `public/images/`

## Staff roles and page access

Staff accounts are in `users`; each has one role, and a role is a list of permission keys.
Manage both under **Settings → Users** and **Settings → Roles** (a checkbox per page).

| Key | Grants |
| --- | --- |
| `dashboard` | Home dashboard |
| `quotes` / `quotes.manage` | View quotes / price, update, delete |
| `shipments` / `shipments.manage` | View shipments / create, milestones, documents, edit, delete |
| `billing` | Invoices: issue, mark paid, cancel |
| `customers` | Customer accounts: verify, deactivate, reset password |
| `messages` | Contact form messages |
| `schedules` | Routes shown on the site |
| `content` | News, guides and service updates |
| `settings`, `users`, `roles` | Settings pages |

Default roles: Administrator (everything, cannot be deleted), Dispatcher, Finance, Viewer.
When the `users` table is empty, the first sign-in with `ADMIN_USER` / `ADMIN_PASSWORD`
creates the default roles and an Administrator account.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | `mysql://USER:PASS@HOST:3306/DB` |
| `ADMIN_USER`, `ADMIN_PASSWORD` | First admin sign-in (used only until a user exists) |
| `AUTH_SECRET` | Signs session cookies. Set a long random string in production. |
| `NEXT_PUBLIC_SITE_URL` | Public URL; base of the tracking links sent to customers |
| `NEXT_PUBLIC_TIMEZONE` | IANA zone for tracking times (default `Asia/Dili`); times typed in the admin are read in this zone |

## Deploying

- Run `npx prisma db push` on each deploy that changes `prisma/schema.prisma`.
- Uploaded documents are written to `storage/uploads` on the server's disk. On Coolify or any
  container host, mount a **persistent volume** at `/app/storage/uploads` (adjust to your app
  path), otherwise uploads are lost on every redeploy.
- Fonts (Inter, Michroma) load from Google Fonts at runtime.
