# Vora Cargo — freight quote website + admin

A freight-quote site modelled on the Ironroad Transport quote page, with a Shopify-style
admin backend for working the requests.

**Stack:** Next.js 16 (App Router, React 19, TypeScript) · Prisma 6 · MySQL 8 · Zod · lucide-react

```
src/
  app/
    page.tsx                     Home (services, fleet, coverage, safety)
    quote/page.tsx               Quote request page (service picker, load details, contact, FAQ)
    track/page.tsx               Track & Trace (DHL-style search + FAQ)
    track/[number]/page.tsx      Tracking result: status, progress bar, tabs (details, route, timeline, event log)
    api/track/[number]/route.ts  Public JSON tracking endpoint
    privacy/page.tsx
    api/quotes/route.ts          POST — validates with Zod, saves to MySQL
    admin/
      login/page.tsx             Sign-in (ADMIN_USER / ADMIN_PASSWORD)
      actions.ts                 Server actions: login, logout, update status/notes, delete
      (shell)/layout.tsx         Admin shell (top bar, sidebar, account menu)
      (shell)/page.tsx           Dashboard: stats strip, greeting, task cards, recent requests
      (shell)/quotes/page.tsx    Quote list: status tabs, service filter, search, pagination
      (shell)/quotes/[id]/       Quote detail: lane, load, status, internal notes, customer
      (shell)/shipments/         Shipments list · new (from a quote or blank) · detail: tracking link,
                                 add tracking events, route legs, edit, delete
      (shell)/customers/         Customers grouped by email
      (shell)/settings/          Settings hub: DB status, pipeline stages, services, team & access
      (shell)/settings/users/    Users: list, add, edit, reset password, deactivate, delete
      (shell)/settings/roles/    Roles: list, add, edit with page-access checkboxes, delete
      (shell)/forbidden/         Shown when a role lacks access to a page
  components/                    SiteHeader, SiteFooter, QuoteForm, admin/AdminShell …
  lib/
    prisma.ts                    Prisma client singleton
    validation.ts                Zod schemas + service/status options
    tracking.ts                  Tracking number generator (VC + 10 digits, Luhn check), statuses, URLs
    auth.ts                      Signed-cookie session (Web Crypto, works in Edge + Node)
    permissions.ts               Registry of pages/actions a role can be granted + default roles
    current-user.ts              getCurrentUser() / requirePermission() / assertPermission()
  proxy.ts                       Protects /admin/* (Next 16 name for middleware)
prisma/
  schema.prisma                  QuoteRequest, User, Role models (MySQL)
  seed.ts                        Sample data
docker-compose.yml               Local MySQL 8
```

## Quick start

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env            # edit DATABASE_URL, ADMIN_USER, ADMIN_PASSWORD, AUTH_SECRET

# 3. Start MySQL (or point DATABASE_URL at an existing server)
docker compose up -d

# 4. Create tables
npm run db:push                 # quick, for development
# or: npm run db:migrate        # creates a migration in prisma/migrations

# 5. (optional) sample data
npm run db:seed

# 6. Run
npm run dev                     # http://localhost:3000
```

- Public quote form: `http://localhost:3000/quote`
- Admin: `http://localhost:3000/admin`

## Shipments & tracking (DHL-style)

1. On a quote (usually once it's Booked) click **Create shipment & tracking number**, or go to
   **Shipments → New shipment**. Saving generates a unique tracking number such as
   `VC 4821 0937 56` (prefix `VC` + 9 random digits + a Luhn check digit, so typos are caught)
   and a public link `https://your-site/track/VC4821093756`.
2. On the shipment page use **Copy link** / **Email customer** (opens a pre-written email) to send it.
3. As the load moves, add tracking events (Picked up, In transit, Out for delivery, Delivered,
   On hold…) with a location and time. Each event updates the shipment status and shows on
   the public page instantly. Add **route legs** (vehicle/unit number, departure and arrival
   points, estimated/actual times) for the "Route details" tab.
4. Customers track at `/track` (enter the number) or open the link directly. The page shows the
   latest status, last update, origin → destination progress bar, and four tabs: Shipment
   details, Route details, Shipment timeline (grouped by day) and Event log — plus Print.
5. `GET /api/track/VC4821093756` returns the same data as JSON for portals or an orders table.

Statuses: `CREATED → PICKED_UP → IN_TRANSIT → OUT_FOR_DELIVERY → DELIVERED`, plus `ON_HOLD`
and `CANCELLED`. Times are displayed in `NEXT_PUBLIC_TIMEZONE` (default `America/Chicago`),
and times typed in the admin are interpreted in that zone too.

Permissions: `shipments` (view) and `shipments.manage` (create, add events/legs, edit, delete).

## Users, roles & page access

Admin accounts live in the `users` table; each user has one role, and a role is a list of
pages/actions it may use (`roles.permissions`, JSON). Manage both under **Settings → Users**
and **Settings → Roles**. On the Roles page each role has a checkbox per page:

| Key             | Grants                                              |
| --------------- | --------------------------------------------------- |
| `dashboard`     | Home dashboard                                      |
| `quotes`        | Quotes list + detail (read)                         |
| `quotes.manage` | Update status, internal notes, delete requests      |
| `customers`     | Customers page                                      |
| `settings`      | Settings page                                       |
| `users`         | Settings → Users                                    |
| `roles`         | Settings → Roles                                    |

Pages without access are hidden from the sidebar and redirect to `/admin/forbidden` if
opened directly; server actions check permissions too. The built-in **Administrator** role
always has every permission and can't be deleted, and you can't remove your own Roles
access or deactivate yourself.

**First sign-in.** When the `users` table is empty, the first login with
`ADMIN_USER` / `ADMIN_PASSWORD` from `.env` creates the default roles
(Administrator, Dispatcher, Viewer) and an Administrator account. If `ADMIN_USER` has no
`@`, the account's email becomes `ADMIN_USER@voracargo.local` — you can sign in with either
form. After that, `.env` credentials are no longer used; manage accounts in the admin.
`npm run db:seed` also creates these roles plus a sample dispatcher
(`dispatch@voracargo.com` / `dispatch123`).

To add a new page to the permission list, add an entry to `PERMISSIONS` in
`src/lib/permissions.ts` and call `requirePermission("<key>")` at the top of the page.

## Environment variables

| Variable               | Purpose                                                  |
| ---------------------- | -------------------------------------------------------- |
| `DATABASE_URL`         | `mysql://USER:PASS@HOST:3306/DB`                         |
| `ADMIN_USER`           | Bootstrap admin login (default `admin`) — used only until the first user exists |
| `ADMIN_PASSWORD`       | Bootstrap admin password (required for first sign-in)     |
| `AUTH_SECRET`          | Secret used to sign the session cookie (falls back to `ADMIN_PASSWORD`; set a long random string in production) |
| `NEXT_PUBLIC_SITE_URL` | Public URL — also the base of the tracking links you send to customers |
| `NEXT_PUBLIC_TIMEZONE` | IANA zone for tracking times, e.g. `America/Chicago`      |

## Data model

`users` (name, email, bcrypt password hash, roleId, active, lastLoginAt) and
`roles` (name, description, permissions JSON, isSystem).

`shipments` (tracking number, status, lane, parties, load, dates), `tracking_events`
(status, description, location, time) and `shipment_legs` (route legs with vehicle and
estimated/actual times).

`quote_requests` — one row per submission:
service (`FTL | LTL | REEFER | UNSURE`), status (`NEW | REVIEWING | QUOTED | BOOKED | CLOSED`),
origin, destination, pickupDate, commodity, weightLbs, palletCount, notes, contactName,
company, email, phone, consent, adminNotes, timestamps, plus a human-friendly `reference`
like `VC-8F3K2Q` shown to the customer on submission.

## Production

```bash
npm run build      # runs prisma generate + next build
npm start
```

Set `NODE_ENV=production` so the session cookie is marked `Secure`, and put a strong
`AUTH_SECRET` in the environment. Works on any Node host (Vercel, Railway, a VPS with PM2…)
with a reachable MySQL instance (PlanetScale, RDS, DigitalOcean, etc.).

## Customising

- Logo: `public/logo.png` is the original artwork (used in the site header and admin login);
  `src/components/Logo.tsx` has an SVG version of the V-mark + "VORA CARGO" wordmark
  (Michroma) that adapts to dark backgrounds (footer, admin top bar). `public/favicon.svg` is the mark.
- Brand colours: black `#000000` and logo blue `#3A84EF`, defined as CSS variables at the top of
  `src/app/globals.css` (`--ink`, `--blue`, `--blue-dark`, `--blue-soft`) and
  `src/app/admin/admin.css` (`--a-accent`).
- Services or pipeline stages: edit the enums in `prisma/schema.prisma` and the matching
  option lists in `src/lib/validation.ts`, then run `npm run db:push`.
- Email notifications on new requests: add a call (Resend, Nodemailer, etc.) in
  `src/app/api/quotes/route.ts` right after `prisma.quoteRequest.create`.
