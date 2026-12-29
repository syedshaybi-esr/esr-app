# ESR Admin App: build context and plan

This file is the complete brief for building the **ESR admin app** in its own repository. Read it fully before writing
code. It describes the product, the shared Supabase backend (already live), what the other app already does, and what
the admin app must do, with a phased plan and acceptance checks.

---

## 1. Product in one paragraph

**ESR (Eat Sleep Repeat)** is a Pakistani food-discovery community. Diners browse restaurants, and when a restaurant has
an ESR discount, the diner taps _Avail discount_, writes a short review, and receives a one-time code (`ESR-XXXXXXXX`,
valid for 1 hour). They show the code at the counter; the restaurant team enters the code and the bill amount in their
portal, and the system calculates the saving and marks the code as used. The **admin** (the ESR team) manages the whole
network: restaurants, restaurant logins, offers, and moderation, and sees activity across all restaurants.

There are two codebases sharing **one Supabase project**:

| App                           | Repo                | Who uses it                                    | Status            |
| ----------------------------- | ------------------- | ---------------------------------------------- | ----------------- |
| Diner app + Restaurant portal | `esr-app` (Next.js) | Diners at `/`, restaurant teams at `/business` | Built and running |
| **Admin app**                 | **this new repo**   | ESR admins only                                | **To build**      |

The original clickable prototype (all three views, including admin) is at
<https://esr-food-discovery-studio.mugheesmehdi99600.chatgpt.site/#login>. Choose **Admin preview** there to see the
intended admin screens. The admin app should match that prototype's admin workspace in layout, wording and behaviour,
but backed by the real Supabase data described below.

---

## 2. Tech stack and conventions (match the other app)

- **Next.js 16** (App Router, TypeScript, React 19), **`@supabase/ssr`** + **`@supabase/supabase-js` v2**.
- Next 16 differences that matter:
  - `middleware.ts` is replaced by **`src/proxy.ts`** (same idea: refresh the Supabase session, protect routes).
  - `params`, `searchParams`, `cookies()` and `headers()` are **async**: always `await` them.
  - If `cacheComponents: true` is enabled in `next.config.ts`, every route that reads cookies or data must sit under
    a `<Suspense>` boundary or have a `loading.tsx`, and any code that reads the clock (`Date.now()`, `new Date()`)
    during render must run after `await io()` (`import { io } from "next/cache"`). The Supabase server client reads the
    clock to check session expiry, so the other app calls `await io()` inside `createClient()` right after
    `await cookies()`. Copy that pattern, or leave `cacheComponents` off in the admin app (simpler; it's an internal tool).
  - Read `node_modules/next/dist/docs/` for any API you're unsure about; the installed version is the source of truth.
- Styling: the prototype's CSS is ported verbatim into the other repo's `src/app/globals.css`, with classes like
  `.workspace`, `.sidebar`, `.panel`, `.stats`, `.stat`, `.band`, `.formgrid`, `.field`, `.primary`, `.outline`, `.chip`,
  `.status`, `.notice`, `.empty`, `table`. Copy that file so both apps look like one product. Brand colours: deep wine
  `#3b1d22`-ish text, red primary buttons, gold accent `#ceaa58`.
- Server actions for writes, Server Components for reads. Use `revalidatePath` after writes.
- Money is PKR integers; format with `"PKR " + n.toLocaleString("en-PK")`.
- **Time zone is Pakistan (`Asia/Karachi`)** for every date shown and for offer validity (`start_date`/`end_date` are
  plain dates in PKT).

---

## 3. Supabase project (shared, already live)

- Project: **ESR-App**, URL `https://xnepvwolsubcclyzvvhy.supabase.co`, region eu-west-2.
- Ask the owner for the keys; never commit them. Put them in `.env.local` (git-ignored):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xnepvwolsubcclyzvvhy.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhuZXB2d29sc3ViY2NseXp2dmh5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgxMTIyMTQsImV4cCI6MjExMzY4ODIxNH0.CCvWFM4qHz0BVU6OzoKxuPwyrMq5bVMDrDSXRxySFNI
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhuZXB2d29sc3ViY2NseXp2dmh5Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5ODExMjIxNCwiZXhwIjoyMTEzNjg4MjE0fQ.ATgfF5MCEOYmvunOUw9KkW7-XKND8CSnPbsX9K9VzyY
DATABASE_URL=postgresql://postgres.xnepvwolsubcclyzvvhy:5eNNQAHRh-7_u%23N@aws-1-eu-west-2.pooler.supabase.com:5432/postgres?sslmode=require
NEXT_PUBLIC_SITE_URL=http://localhost:3001 # this admin app's own URL
NEXT_PUBLIC_ESR_APP_URL=http://localhost:3000  # the diner/restaurant app (for links and restaurant invites)
```

- **Use the session pooler** host above for `psql`. The direct host `db.<ref>.supabase.co` is IPv6-only and fails on
  most networks. URL-encode special characters in the password (`#` → `%23`).
- **The schema is owned by the `esr-app` repo** (`supabase/migrations/`). Do not recreate tables. If the admin app
  needs a schema change, write a new migration with a later timestamp, apply it with
  `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -1 -f <file>.sql`, and copy the same file into `esr-app/supabase/migrations/`
  so both repos have the full history. Migrations applied so far, in order:
  1. `20261224000000_init.sql`: tables, RLS, RPCs, storage bucket, signup trigger
  2. `20261228000000_grants.sql`: table privileges (this project does **not** auto-grant to `anon`/`authenticated`;
     any new table needs explicit grants or every query fails with "permission denied")
  3. `20261228000100_fix_manages_restaurant_null.sql`: `manages_restaurant()` returns `false`, never `null`
  4. `20261228000200_directory_fields.sql`: optional price/hours; `website`, `source_urls`, `verified` on restaurants
  5. `20261229000000_offer_open_end.sql`: `offers.end_date` is nullable; null means no end date, and `offer_is_live()` treats it as open-ended

### 3.1 Tables

All in schema `public`. `uuid` ids default to `gen_random_uuid()`. `updated_at` is maintained by triggers.

**`profiles`**: one row per auth user, created automatically by a trigger on `auth.users`.

| column                       | type                 | notes                                                                                        |
| ---------------------------- | -------------------- | -------------------------------------------------------------------------------------------- |
| id                           | uuid PK → auth.users |                                                                                              |
| email                        | text                 | lower-cased                                                                                  |
| full_name, phone, avatar_url | text                 | from sign-up metadata where available                                                        |
| role                         | text                 | `'diner'` (default) or `'admin'`                                                             |
| status                       | text                 | `'active'` or `'suspended'` (suspended users can't sign in to the diner app or claim offers) |
| created_at, updated_at       | timestamptz          |                                                                                              |

**`restaurants`**

| column                 | type               | notes                                                                                                              |
| ---------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------------ |
| id                     | uuid PK            |                                                                                                                    |
| name, city, area       | text, not null     | `city` is one of: Karachi, Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Peshawar, Quetta. `area` may be `''` |
| address                | text, not null     | `''` when unknown                                                                                                  |
| lat, lng               | double, nullable   |                                                                                                                    |
| phone                  | text, default `''` |                                                                                                                    |
| email                  | text, nullable     |                                                                                                                    |
| description            | text, default `''` |                                                                                                                    |
| price_per_person       | int, **nullable**  | average spend, PKR                                                                                                 |
| hours                  | text, **nullable** | e.g. `12:00–00:00`                                                                                                 |
| amenities              | text, default `''` |                                                                                                                    |
| categories             | text[]             | from: Pakistani, BBQ, Burgers, Pizza, Continental, Chinese, Seafood, Buffet, Cafés                                 |
| images                 | text[]             | public Storage URLs; first one is the cover                                                                        |
| website                | text, nullable     |                                                                                                                    |
| source_urls            | text[]             | where the listing came from (community posts)                                                                      |
| verified               | boolean            | `true` once a street address is confirmed (by a public listing or by the restaurant saving its details)            |
| status                 | text               | `'active'` (visible to diners) or `'inactive'` (hidden)                                                            |
| created_at, updated_at | timestamptz        |                                                                                                                    |

**`restaurant_staff`**: restaurant logins. **This is how a restaurant account is created.**

| column           | type                                                        | notes                                                                     |
| ---------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------- |
| id               | uuid PK                                                     |                                                                           |
| restaurant_id    | uuid → restaurants (cascade delete)                         |                                                                           |
| email            | text, **unique (case-insensitive)**, lower-cased by trigger | one email → one restaurant                                                |
| full_name, phone | text                                                        |                                                                           |
| status           | text                                                        | `'active'` or `'suspended'`; suspending revokes portal access immediately |
| user_id          | uuid → auth.users, nullable                                 | filled automatically when that email first signs in                       |

**`offers`**

| column               | type               | notes                                                                |
| -------------------- | ------------------ | -------------------------------------------------------------------- |
| id                   | uuid PK            |                                                                      |
| restaurant_id        | uuid → restaurants |                                                                      |
| title                | text               |                                                                      |
| discount_percent     | int 1–90           |                                                                      |
| min_bill             | int ≥ 0            | minimum bill before discount                                         |
| max_discount         | int ≥ 1            | saving cap, PKR                                                      |
| start_date, end_date | date               | inclusive, PKT; `end_date >= start_date`                             |
| available_days       | text               | free text, default `'Every day'`                                     |
| terms                | text               |                                                                      |
| status               | text               | `'active'` or `'paused'`                                             |
| published_at         | timestamptz        | used for "Latest discounts" sort; set to `now()` when (re)activating |

An offer is **live** when `status = 'active'` and today (PKT) is between `start_date` and `end_date`, and its restaurant
is active. SQL helper: `public.offer_is_live(offers_row)`. Admin UI labels: **Live**, **Paused**, **Outside validity**.

**`menu_items`**: id, restaurant_id, name (≤100), category (≤60), price int, photo_url (Storage URL), description (≤400),
available bool.

**`reviews`**: created only by `claim_offer()`.

| column                           | notes                                    |
| -------------------------------- | ---------------------------------------- |
| restaurant_id, user_id, offer_id |                                          |
| author_name                      | diner's name at the time                 |
| rating                           | numeric(2,1), 1–5                        |
| body                             | ≥ 10 chars                               |
| reply, replied_at                | restaurant (or admin) public response    |
| status                           | `'published'` or `'hidden'` (moderation) |

**`vouchers`**: discount claims, created only by `claim_offer()`, verified only by `verify_voucher()`.

| column                                                            | notes                                                                                                                                                  |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| code                                                              | `ESR-XXXXXXXX`, unique                                                                                                                                 |
| user_id, restaurant_id, offer_id, review_id, diner_name           |                                                                                                                                                        |
| status                                                            | `'awaiting'`, `'verified'`, `'expired'`. **An `awaiting` voucher whose `expires_at` has passed must be shown as Expired** (nothing flips it in the DB) |
| discount_percent, max_discount, min_bill                          | copied from the offer at claim time                                                                                                                    |
| bill_amount, saving                                               | set on verification                                                                                                                                    |
| issued_at, expires_at (issued + 1 hour), verified_at, verified_by |                                                                                                                                                        |

**`saved_restaurants`**: (user_id, restaurant_id) diner favourites. The admin app doesn't need it.

### 3.2 Helper functions and triggers

- `is_admin()`: true when the signed-in user's profile has `role = 'admin'` and `status = 'active'`.
- `my_restaurant_id()`: the restaurant whose `restaurant_staff.email` matches the JWT email (active rows only).
- `manages_restaurant(rid)`: `is_admin() OR rid = my_restaurant_id()`. Admins therefore pass every restaurant check.
- `handle_new_user` (on `auth.users` insert): creates the profile and links any `restaurant_staff` row with that email.
- `guard_profile_update`: non-admins can't change their own `role`, `status` or `email`. **Admins can.**
- `guard_review_update`: non-admins can only change `reply`. **Admins can change `status` (hide/unhide) and `reply`.**
- `normalise_staff_email`: lower-cases and trims `restaurant_staff.email`.

### 3.3 Row Level Security (summary)

RLS is on for every table. Because `manages_restaurant()` and the policies all include `is_admin()`, **a signed-in admin
using the normal anon key + session can read and write everything the admin app needs.** Prefer that over the
service-role key: it keeps every action attributable to an admin user and RLS-checked.

| Table            | Admin can                                       | Notes                                                                                                      |
| ---------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| profiles         | select, update                                  | role/status changes allowed for admins only                                                                |
| restaurants      | select (incl. inactive), insert, update, delete | **prefer `status = 'inactive'` over delete**: delete cascades to offers, menu, staff, reviews and vouchers |
| restaurant_staff | select, insert, update, delete                  |                                                                                                            |
| offers           | all                                             |                                                                                                            |
| menu_items       | all                                             |                                                                                                            |
| reviews          | select, update (status, reply)                  | insert/delete are revoked for `authenticated`; reviews only come from claims                               |
| vouchers         | select                                          | insert/update revoked; only RPCs change vouchers                                                           |

The service-role key (bypasses RLS) is only needed server-side for: sending restaurant invite links
(`auth.admin.generateLink` / `signInWithOtp`), listing auth users, and anything else in `auth.admin.*`.

### 3.4 RPCs (already exist; the admin app mostly just needs to know them)

- `claim_offer(p_offer_id uuid, p_rating int, p_body text) → vouchers` (diners): validates the offer is live, the
  rating (1–5) and the review (≥10 chars), blocks a second active code for the same offer, inserts the review and returns
  a new voucher.
- `lookup_voucher(p_code text)` (staff/admin): finds a code for a restaurant the caller manages (case-insensitive).
- `verify_voucher(p_voucher_id uuid, p_bill int) → vouchers` (staff/admin): rejects used/expired codes and bills under
  `min_bill`, sets `saving = round(least(bill × pct / 100, max_discount))`, marks verified. An admin _can_ verify on
  behalf of any restaurant; this is optional in the admin UI.
- `is_active_staff_email(p_email text) → boolean` (service role only): used by the restaurant login before it sends a
  magic link.

### 3.5 Storage

- Public bucket **`restaurant-images`**: max 1 MB per file, JPG/PNG/WebP only.
- Object paths must be **`<restaurant_id>/...`** (the first folder must be a restaurant uuid; the insert/delete policies
  cast it to uuid and check `manages_restaurant`). Admins can upload for any restaurant. Conventions used:
  `<restaurant_id>/<uuid>.<ext>` for restaurant photos, `<restaurant_id>/menu/<uuid>.<ext>` for dish photos.
- `stock/<n>.jpg` holds 48 free-licence (Unsplash) placeholder food photos assigned to imported restaurants by food
  type. They're replaced when real photos are uploaded. (Uploading new files under `stock/` needs the service role,
  because `stock` is not a uuid.)
- Public URL format: `${SUPABASE_URL}/storage/v1/object/public/restaurant-images/<path>`. Upload from the browser with
  the signed-in admin's client (`supabase.storage.from("restaurant-images").upload(path, file)`), then save the public
  URL into `restaurants.images` or `menu_items.photo_url`.

### 3.6 Current data

- **136 restaurants**, all active and verified, imported from the official partner list (`esr-app/docs/restaurants_data.md`,
  via `supabase/import/partners.py`). Chains have one row per area. Google Maps and web research added 120 addresses,
  112 phones, 105 opening hours, 116 map positions and 61 websites (sources in `source_urls`, including each partner's
  Instagram page where found); the rest still need completing by the admin. 118 have their own photos under
  `<restaurant_id>/photos/` (from their Google listing or Instagram), 18 use stock photos. 2 have no category.
- **136 live offers**, one per restaurant, from 2026-12-29 with **no end date** (`end_date` null). The admin offer form must allow an empty end date. They have no maximum saving: `max_discount` is
  `1000000`, which the apps treat as "no cap". Only Amjad Sweets has a minimum bill (PKR 500).
- No restaurant users exist; the import removed the earlier ones.
- No admin user exists yet (see §5.1).

---

## 4. What the diner/restaurant app (`esr-app`) already does

So the admin app doesn't rebuild it, and so links between the apps line up.

**Diner side** (`/`): Discover (search, city and category filters, _Featured_ / _Near me_ / _Latest discounts_),
restaurant pages (offers, menu, reviews, map link), _Avail discount_ (review → code), _My discounts_ (`/vouchers`, shows
the code with a 1-hour countdown), _My reviews_, _Saved_, _Account_, a Foodie feed (`/feed`). Diners sign in with Google
or an email magic link at `/login`. Restaurant page URL: `${ESR_APP_URL}/restaurants/<id>`.

**Restaurant portal** (`/business`): magic-link sign-in for emails in `restaurant_staff` (active) only; Overview stats,
Verify code, My restaurant (view/edit profile, upload photos), Menu (dishes with photo upload), My offers (create, edit,
pause), Discounts (claim history), Reviews (respond). Restaurant staff can edit their own restaurant and its offers/menu.

**Auth callback**: `${ESR_APP_URL}/auth/callback?next=/business/overview` handles both PKCE `code` and `token_hash`
links, refuses suspended profiles, and for `/business` paths refuses emails that aren't active staff.

---

## 5. What the admin app must do

Navigation (sidebar, as in the prototype): **Overview · Restaurants · Offers · Restaurant users · Discounts · Reviews ·
Analytics**, plus **Diners** (user management; not in the prototype but needed with real accounts) and **Sign out**.
Sidebar label: "ESR ADMIN".

### 5.1 Admin sign-in and access

- Login page with **email magic link** (and optionally Google), using the same Supabase project, so admins are
  ordinary auth users with `profiles.role = 'admin'`.
- `emailRedirectTo` / OAuth `redirectTo` = `${NEXT_PUBLIC_SITE_URL}/auth/callback`. Build an `/auth/callback` route
  that exchanges `code` (PKCE) **and** handles `token_hash` + `type` (`verifyOtp`).
- After sign-in, load the profile; **if `role !== 'admin'` or `status !== 'active'`, sign out and show "This account
  doesn't have admin access."** Enforce this in `proxy.ts` (redirect to `/login`) and again in a server-side
  `requireAdmin()` helper used by every page and server action. RLS is the real guard, but the UI must not show admin
  screens to diners.
- Bootstrap the first admin once (after they've signed in at least once, so their profile exists):
  `update public.profiles set role = 'admin' where email = 'owner@example.com';`
- In the Supabase dashboard (**Authentication → URL Configuration**), add the admin app's
  `http://localhost:3001/auth/callback` and production `https://<admin-domain>/auth/callback` to the redirect URLs.
  The Site URL stays the diner app.
- Optional dev helper (mirror of `esr-app`'s `/dev/login`): in development only, a route that calls
  `admin.auth.admin.generateLink({ type: "magiclink", email })` with the service key and redirects to
  `/auth/callback?token_hash=<hashed_token>&type=<properties.verification_type>`. Return 404 in production. (New users
  get `verification_type = "signup"`; using `"magiclink"` for them fails with "link invalid or expired".)

### 5.2 Overview

Stat tiles (all restaurants): **Restaurants** (active / total), **Discounts availed** (vouchers), **Verified discounts**,
**Diner savings** (sum of `saving`), **Reviews posted**, **Live offers**. A simple bar chart of claims per restaurant
(top 10). A band: "Grow your restaurant network." with buttons _Add restaurant_ and _Create offer_. Add a
**"Needs details" tile**: count of inactive restaurants, linking to the Restaurants list filtered to inactive.

### 5.3 Restaurants

- Table: Restaurant · City / Area · Category · Address status (Verified / Unconfirmed) · Status (Active / Inactive) ·
  Actions (_Edit_, _View ↗_ opens `${ESR_APP_URL}/restaurants/<id>`). Search by name/area, filter by city, status and
  verified. Paginate (261+ rows).
- **Add / Edit restaurant** form (same fields as the restaurant portal): name*, city* (select), area*, categories*
  (checkboxes, at least one), full street address, lat, lng, phone, email, website, average spend per person, hours,
  amenities, description, status, images (upload up to 5, 1 MB each, to `restaurant-images/<id>/…`; show thumbnails;
  allow removing and reordering; first image is the cover). For a new restaurant, generate the id client-side
  (`crypto.randomUUID()`) so images can be uploaded under it before the insert, or insert first and then upload.
- Saving with a street address sets `verified = true`. Show `source_urls` as read-only links ("Where this listing came
  from").
- Prefer _Deactivate_ over delete. If a hard delete is offered, confirm it and warn that it removes the restaurant's
  offers, menu, staff logins, reviews and vouchers.

### 5.4 Offers

- Table across all restaurants: Offer · Restaurant · Discount · Validity (`start → end`) · Status (**Live** / **Paused**
  / **Outside validity**) · Actions (_Edit_, _Pause_/_Activate_). Filters: restaurant, status.
- Create/Edit form: restaurant* (searchable select), title*, discount %\* (1–90), minimum bill (PKR), maximum discount
  (PKR, ≥1), start date, end date (≥ start), available days, terms, status. Validate the same constraints client- and
  server-side. Set `published_at = now()` when an offer is created or re-activated.
- Warn if the restaurant is inactive ("Diners won't see this offer until the restaurant is active").

### 5.5 Restaurant users (restaurant logins)

- Table: Name · Email · Restaurant · Status · Signed in yet? (`user_id` not null) · Actions (_Edit_, _Suspend_/_Activate_,
  _Send sign-in link_).
- **Create restaurant user** modal: full name*, email*, mobile (+92), assigned restaurant\*, status. Insert into
  `restaurant_staff`. Handle the unique-email error: "This email is already assigned to <restaurant>."
- After saving, show: "**<email>** can now sign in to **<restaurant>** at `${ESR_APP_URL}/business`" with a
  _Send sign-in link_ button. That button calls a server action that uses the service-role client:
  `supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${ESR_APP_URL}/auth/callback?next=/business/overview`, shouldCreateUser: true } })`.
  (Or just tell the admin to have the restaurant request a link at `/business`.)
- Suspending sets `status = 'suspended'`; the restaurant loses access on its next request.

### 5.6 Discounts (all claims)

Table: Diner / Code · Restaurant · Status (Awaiting / Verified / Expired, where awaiting + past `expires_at` = Expired) ·
Bill · Saving · Issued (PKT date-time). Filters: restaurant, status, date range. Optional CSV export.

### 5.7 Reviews (moderation)

List all reviews (newest first) with restaurant, rating, author, body, date, reply. Actions: _Respond_ / _Edit response_
(sets `reply`; `replied_at` is set by the trigger), _Hide_ / _Unhide_ (`status`). Filter by restaurant, rating, status.
Hidden reviews disappear from the diner app.

### 5.8 Analytics

Claims and verified discounts over time (by week), savings by restaurant, top restaurants by claims and by rating,
offer conversion (claims ÷ verified). Read-only queries over `vouchers`, `reviews` and `offers`. Keep it simple: tables
plus a few bar/line charts.

### 5.9 Diners

Table of `profiles` (name, email, role, status, joined, number of claims and reviews). Actions: _Suspend_/_Activate_
(`status`), _Make admin_ / _Remove admin_ (`role`; confirm, and don't allow an admin to demote themselves if they're the
last admin).

---

## 6. Build plan (phases)

1. **Scaffold**: `create-next-app` (TypeScript, App Router, `src/`), add `@supabase/ssr`, `@supabase/supabase-js`,
   `server-only`. Copy `globals.css` from `esr-app`. Create `src/lib/supabase/{client,server,admin}.ts` (browser
   client; server client with cookie adapter and `try/catch` around `cookies().set`; service-role client marked
   `import "server-only"`). Add `src/lib/types.ts` mirroring §3.1 and `src/lib/format.ts` (money, PKT dates, labels).
2. **Auth**: `/login` (magic link), `/auth/callback`, `/auth/signout` (POST), `proxy.ts` session refresh + redirect,
   `requireAdmin()`, the "no admin access" state, the optional dev login. Bootstrap the first admin.
3. **Workspace shell**: sidebar layout under `/(admin)/…` with the nav in §5, page headers matching the prototype.
4. **Restaurants**: list, filters, pagination, add/edit with image upload, activate/deactivate.
5. **Restaurant users**: list, create/edit modal, suspend/activate, send sign-in link.
6. **Offers**: list, create/edit, pause/activate.
7. **Discounts**, **Reviews** (respond, hide), **Diners**.
8. **Overview** and **Analytics**.
9. **Polish**: empty states ("No records yet."), toasts after saves, loading states, error messages from Supabase shown
   in plain words, mobile-friendly tables.

## 7. Acceptance checks

- A diner account (role `diner`) that signs in to the admin app sees "no admin access" and no data.
- An admin can create a restaurant with photos; it appears on the diner app only after it's set Active.
- An admin creates a restaurant user for an email; that email can sign in at `${ESR_APP_URL}/business` and manages only
  that restaurant. After _Suspend_, the same email is refused.
- An admin creates a live offer; it shows on the restaurant's page in the diner app with _Avail discount_; pausing it
  removes it.
- A diner claims the offer; the claim appears in Discounts as Awaiting, becomes Expired after 1 hour if unused, or
  Verified with bill and saving after the restaurant verifies it.
- Hiding a review removes it from the diner app; responding shows the response under the review.
- Suspending a diner prevents them from signing in to the diner app and from claiming offers.
- `tsc`, `eslint` and `next build` pass.

## 8. Gotchas learned building `esr-app`

- **Grants**: this Supabase project doesn't auto-grant table privileges. New tables need
  `grant select, insert, update, delete on <table> to authenticated;` (and `select` to `anon` if public).
- **SQL helpers must never return `null`** where a boolean is expected (`not null` is `null`, which silently passes
  checks). That's why `manages_restaurant` uses `coalesce(…, false)`.
- **Emails are lower-cased** everywhere (`profiles.email`, `restaurant_staff.email`, JWT comparisons). Lower-case and trim
  user input before inserting or querying.
- **One email = one restaurant** (unique index). A person who works at two restaurants needs two emails.
- **Voucher expiry is computed**, not stored: treat `status = 'awaiting' AND expires_at <= now()` as Expired.
- **PKT dates**: compute "today" with `new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date())`.
- **Supabase's built-in mailer is rate-limited** to a few emails per hour. Custom SMTP must be set up in the Supabase
  dashboard before real restaurants are invited.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to the browser; keep the admin client in a `server-only` module.
