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
5. `20261229000000_offer_open_end.sql`: offers may have no end date (`end_date` null = runs until ended)

To apply a new migration:

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -1 -f supabase/migrations/<file>.sql
```

`DATABASE_URL` uses the **session pooler** (`aws-1-eu-west-2.pooler.supabase.com`). The direct host
`db.<ref>.supabase.co` is IPv6-only and unreachable on most IPv4 networks.

### Restaurant directory

The restaurants come from `docs/restaurants_data.md`, the official ESR partner list for Lahore. Each partner line becomes
one restaurant (a chain gets one row per area, e.g. Frozi in seven areas) with one live offer: **136 restaurants, 136
offers**, all active and verified.

- **From the list:** name, area (the section heading), branch, discount and its scope, branch-only notes, minimum bill.
- **From web research** (`supabase/import/research/partners-details.json`, each entry with its source URLs, saved to
  `restaurants.source_urls`): 64 street addresses, 10 phone numbers, 17 opening hours, 3 map positions, and food types.
  Most of it comes from the restaurants' Foodpanda listings, plus OpenStreetMap, the Punjab registered-restaurants list
  and restaurant websites. Facebook, Instagram and Google Maps couldn't be read, so the rest have only the branch text
  from the list as their address. Restaurants (or the admin) fill in the gaps in their portal.
- **Photos:** The Nishat uses a photo from its own website (stored in the `restaurant-images` bucket under its id). Every
  other restaurant uses one of 48 free-licence Unsplash food photos under `stock/`, picked by food type
  (`research/stock-photos.json`), until it uploads its own. No photos were copied from Foodpanda or other third parties.
- **Offers:** the listed percentage, titled e.g. "15% off the complete menu" (or the Hi-Tea, dinner buffet or bakery
  items), every day, starting 2026-12-29 with **no end date**, because the list gives none. No maximum saving
  (`max_discount = 1,000,000`, which both apps show as no cap); minimum bill only where the list sets one (Amjad Sweets
  PKR 500). Terms carry the list's rules: not valid on deals, soft drinks, or add-ons and extras.

To regenerate and reload (updates partners in place by id, so restaurant users, menus, vouchers and reviews survive;
restaurants no longer on the list are deleted):

```bash
python3 supabase/import/partners.py --print   # writes supabase/import/partners.sql, prints the parsed rows
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/import/partners.sql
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
  import/                  partner import (partners.py, generated partners.sql, stock photo list)
```
