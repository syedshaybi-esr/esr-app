# ESR · Eat Sleep Repeat — Diner app & Restaurant portal

Next.js 16 (App Router) + Supabase. This repo contains two of the three ESR surfaces:

| Surface | Routes | Sign-in |
| --- | --- | --- |
| **Diner app** | `/`, `/feed`, `/restaurants/[id]`, `/vouchers`, `/my-reviews`, `/saved`, `/account` | `/login`: email magic link or Google (sign-up happens automatically) |
| **Restaurant portal** | `/business/overview`, `/verify`, `/restaurant`, `/menu`, `/offers`, `/discounts`, `/reviews` | `/business`: email magic link, **only** for emails an ESR admin registered |

The **admin app** lives in a separate repo and shares the same Supabase database.

## Run it locally

```bash
npm install
npm run dev          # http://localhost:3000
```

`.env.local` is already filled in for the `ESR-App` Supabase project (see `.env.example` for the variable list).
The schema and the restaurant directory (below) are already loaded into that project.

### Quick sign-in (development only)

While running `npm run dev`, the login pages show a **"Local testing · quick sign-in"** box. It signs you in instantly,
without an email, by generating a real magic-link token server-side (`/dev/login`, which returns 404 in production builds).
Any email works at `/login` (a diner account is created). At `/business` only emails listed in `restaurant_staff` get in,
the same as in production. To try the portal, link an email to a restaurant first:

```sql
insert into public.restaurant_staff (restaurant_id, email, full_name)
select id, 'you@example.com', 'Your name' from public.restaurants where name = 'Villa';
```

## Database

Migrations live in `supabase/migrations/` and have been applied to the project in this order:

1. `20261224000000_init.sql`: tables, RLS policies, RPCs, storage bucket, signup trigger
2. `20261228000000_grants.sql`: table privileges for the `anon` / `authenticated` API roles (this project doesn't auto-grant them)
3. `20261228000100_fix_manages_restaurant_null.sql`: null-safe ownership check used by the voucher RPCs
4. `20261228000200_directory_fields.sql`: optional price and hours, plus `website`, `source_urls` and `verified`

To apply a new migration:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -1 -f supabase/migrations/<file>.sql
```

`DATABASE_URL` uses the **session pooler** (`aws-1-eu-west-2.pooler.supabase.com`). The direct host
`db.<ref>.supabase.co` is IPv6-only and unreachable on most IPv4 networks.

### Restaurant directory

The restaurants come from `docs/ESR Restaurant Directory.csv`: the 261 rows with category *Restaurant or dining lead*.
Each one was matched against public listings (OpenStreetMap, the Punjab Department of Tourist Services registered-restaurants
list, and web searches of hotel, delivery and review sites). Facebook posts were not scraped.

- **Active (shown in the app):** 100 restaurants: 97 with a confirmed street address, plus 3 that have a reported
  discount but only an area (Butcher's Burger, Captain Cook's, Saudi Xpress).
- **Inactive (hidden):** 161 restaurants with only an area or nothing confirmed. A restaurant (or the admin) can complete
  the details and set the status to Active; saving from the restaurant portal marks the details as verified.
- **Offers:** the 4 discounts reported in the CSV are **live** for 90 days: Butcher's Burger 15%, Captain Cook's 20%,
  Saudi Xpress 25%, Villa 20% (no minimum bill, PKR 5,000 cap). Every other restaurant shows "No ESR discount yet" until
  the restaurant or the admin adds an offer. Restaurants with a discount are listed first under *Featured*.
- **Photos:** no photos were copied from restaurant pages. 48 free-licence Unsplash food photos are stored in the
  `restaurant-images` storage bucket under `stock/` and assigned by food type (`supabase/import/research/stock-photos.json`).
  Restaurants replace them by uploading their own photos in the portal (stored in the same bucket under their id).
- Price per person and hours are left empty unless a listing gave them.

`docs/ESR Restaurant Directory - enriched.csv` lists every restaurant with its status, address and where the address came
from. To regenerate and reload the import (re-running replaces the imported rows by id):

```bash
python3 supabase/import/build.py      # reads supabase/import/research/*.json
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/import/directory.sql
```

## Before going live (Supabase dashboard)

1. **Redirect URLs.** Under **Authentication → URL Configuration**, set the Site URL to your production URL, and add
   `http://localhost:3000/auth/callback` and `https://<your-domain>/auth/callback` to the redirect URLs.
2. **Google sign-in.** Under **Authentication → Providers → Google**, enable it and paste the OAuth client ID and secret.
   In Google Cloud, set the authorised redirect URI to `https://xnepvwolsubcclyzvvhy.supabase.co/auth/v1/callback`.
3. **Email.** Supabase's built-in mailer is limited to a few emails per hour. Configure custom SMTP under
   **Authentication → Emails** so real magic links are delivered reliably.
4. **Admin user** (for the admin app): `update public.profiles set role = 'admin' where email = 'you@example.com';`

## How access works

- Every auth user gets a `profiles` row (created by a trigger on `auth.users`). `role` is `diner` or `admin`.
- **Restaurant access is granted through `restaurant_staff`.** When the admin app creates a restaurant account, it inserts
  `{ restaurant_id, email, full_name, phone?, status: 'active' }`. That email can then request a link at `/business`.
  Setting `status = 'suspended'` revokes access immediately.
- A restaurant email that isn't in `restaurant_staff` never receives a business link. The server checks first, using the
  service-role key, before it sends anything.
- Row Level Security enforces everything server-side:
  - Diners see only their own vouchers, saved restaurants and profile.
  - Staff can read and write only their own restaurant, offers, menu and voucher records, and can reply to their reviews.
- Reviews and vouchers are created only through the `claim_offer()` RPC, which inserts the review and issues an
  `ESR-XXXXXXXX` code valid for 1 hour. Codes are verified only through `verify_voucher()`, which checks the minimum bill,
  calculates the saving (capped at the offer's maximum) and marks the code as used.

### Contract for the admin repo

The admin app writes with the service-role key, or as a `profiles.role = 'admin'` user, which RLS allows full access to:

| Table | Admin responsibilities |
| --- | --- |
| `restaurants` | Create and edit restaurants (`status`: `active` / `inactive`) |
| `restaurant_staff` | Create restaurant logins (email + restaurant), and suspend or activate them |
| `offers` | Create, edit, pause or activate offers for any restaurant |
| `reviews`, `vouchers` | Read; hide reviews with `status = 'hidden'` |
| `profiles` | Read users; suspend with `status = 'suspended'` |

Restaurant and dish photos go in the public Storage bucket `restaurant-images`, under `<restaurant_id>/…`.

## Project layout

```
src/
  proxy.ts                 session refresh + route protection (Next 16's replacement for middleware)
  app/(site)/              all pages (shared header)
    business/              restaurant login + (portal)/ pages
  app/auth/callback        magic-link + OAuth code exchange
  app/actions/             server actions (auth, diner, business)
  components/              UI (ported 1:1 from the prototype's styles)
  lib/                     Supabase clients, auth helpers, types, formatting
supabase/
  migrations/              schema, RLS, RPCs, storage bucket
  import/                  directory import (build.py, research data, generated directory.sql)
```
