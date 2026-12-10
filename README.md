# DOODLE GIFT HOUSE

**Tagline:** *Thoughtfully Gifted. Beautifully Remembered.*

A responsive 3D personalised gifting (B2C) and blank sublimation & printing supplies (B2B) e-commerce platform with an interactive browser-based customisation studio, Three.js `.glb` 3D product viewer, WhatsApp order workflow, Supabase PostgreSQL backend with Row Level Security, and protected Admin Dashboard.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, TypeScript
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Routing:** React Router v8 (`react-router`) with route-level code splitting
- **3D & Customisation:** Three.js, React Three Fiber v9, React Three Drei v10, React Easy Crop, HTML5 Canvas
- **Animation & Icons:** Framer Motion, Lucide React
- **Backend & Storage:** Supabase (`@supabase/supabase-js`, PostgreSQL, Auth, Private/Public Storage, RLS, RPCs)
- **Hosting Targets:** Cloudflare Pages (`public/_redirects`, `public/_headers`, `.node-version`) or Vercel (`vercel.json`)

---

## Folder Structure

```text
public/
  models/        8 UV-mapped binary .glb 3D models (mug, bottle, mobile-case, photo-frame, cushion, keychain, tshirt, led-lamp)
  _redirects     Cloudflare Pages SPA fallback
  _headers       Cloudflare Pages security & caching headers
  og-image.svg   Open Graph preview card
  robots.txt     Crawler directives (blocks /admin and /cart)
  sitemap.xml    Generated XML sitemap
scripts/
  generate-glb-models.mjs
  generate-supabase-seed.mjs
  generate-sitemap.mjs
src/
  assets/        Static brand graphics
  components/    Shared UI, navigation, search modal, and Three.js Product3DViewer
  data/          Division A & Division B catalog data and category definitions
  features/      Domain modules (admin, auth, cart, catalog, customizer, orders, products, wishlist)
  hooks/         SEO metadata & document title hooks
  layouts/       Storefront MainLayout shell
  lib/           Environment readers, Supabase client, image validation, IndexedDB private design store
  pages/         Routed storefront pages
  services/      Supabase catalog/admin/orders/storage, WhatsApp formatting, CSV/JSON import
  styles/        Tailwind CSS v4 theme tokens
  types/         TypeScript domain schemas
supabase/
  migrations/    Ordered PostgreSQL migrations (0001 through 0006)
  seed.sql       Verified supplier products, categories, variants & 3D model seeds
```

---

## Environment Setup

1. Copy `.env.example` to `.env.local`:

   ```powershell
   Copy-Item .env.example .env.local
   ```

2. Configure public client-safe variables in `.env.local` (never put `service_role` or private secrets in `VITE_*` variables):

   | Variable | Description |
   |---|---|
   | `VITE_SUPABASE_URL` | Your Supabase project URL |
   | `VITE_SUPABASE_ANON_KEY` | Your Supabase public anon / publishable key |
   | `VITE_WHATSAPP_NUMBER` | Business WhatsApp digits with country code (e.g. `9198XXXXXXXX`) |
   | `VITE_BRAND_NAME` | Storefront brand title (`DOODLE GIFT HOUSE`) |
   | `VITE_STANDARD_SHIPPING_INR` | Optional flat shipping rate in INR (blank = confirmed manually on WhatsApp) |
   | `VITE_FREE_SHIPPING_THRESHOLD_INR` | Optional subtotal threshold for free shipping |

3. Install dependencies and run locally:

   ```powershell
   npm install
   npm run dev
   ```

---

## Supabase Database & Admin Setup

1. Create a new Supabase project (recommended region for India: `ap-south-1`).
2. Run migrations in exact order inside **Supabase SQL Editor** (or `supabase db push`):
   - `supabase/migrations/202612090001_initial_schema.sql` (10 tables + `private` schema)
   - `supabase/migrations/202612090002_rls_and_security.sql` (RLS policies + `private.is_admin()`)
   - `supabase/migrations/202612090003_storage_buckets_and_policies.sql` (public & private storage buckets)
   - `supabase/migrations/202612090004_order_rpc_and_grants.sql` (initial RPCs & Data API grants)
   - `supabase/migrations/202612090005_stage8_order_checkout_and_payments.sql` (shipping, checkout & payment readiness)
   - `supabase/migrations/202612090006_stage9_admin_dashboard.sql` (8 order statuses & admin confirmation RPC)
3. Seed categories, verified products, variants, and 3D model entries:
   - Run `supabase/seed.sql` in the SQL Editor.
4. Create your first Admin user:
   - Create an Email/Password user in **Supabase Dashboard -> Authentication -> Users**.
   - Register their UUID in `public.admin_users`:

     ```sql
     insert into public.admin_users (user_id, email, role, is_active)
     values ('<AUTH_USER_UUID>', 'admin@doodlegifthouse.com', 'super_admin', true);
     ```

5. Sign in at `/admin` using that email and password.

---

## Deployment

### Option A: Cloudflare Pages
1. Push this repository to GitHub (recommended working copy outside OneDrive, e.g. `C:\Dev\Doodlegifthouse`).
2. In **Cloudflare Dashboard -> Workers & Pages -> Create -> Pages -> Connect to Git**:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Environment variables:** Add `NODE_VERSION=24` plus your `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_WHATSAPP_NUMBER`, `VITE_BRAND_NAME`, and optional shipping variables.
3. `public/_redirects` handles SPA client routing (`/* /index.html 200`), and `public/_headers` applies security and asset cache headers.

### Option B: Vercel
1. Import the Git repository in Vercel.
2. Framework preset: **Vite** (`npm run build`, output `dist`).
3. Add the same `VITE_*` environment variables in Vercel Project Settings; `vercel.json` handles SPA rewrites and security headers.

---

## Backup & Maintenance Recommendations

- **Database Backups:** Enable Supabase automated daily backups (and Point-in-Time Recovery on Pro plans) or schedule weekly logical `pg_dump` exports of `public.products`, `public.customer_orders`, and `public.custom_designs`.
- **Private Customer Assets:** Periodically archive fulfilled print files from `customer-uploads-private` and `customer-designs-private`, and prune cancelled/aged temporary uploads per your retention policy.
- **Catalogue Regeneration:** Run `node scripts/generate-sitemap.mjs` after adding large product batches, and run `npm run lint && npm run build` before every deployment.

---

## Scripts

- `npm run dev` — Start Vite development server
- `npm run build` — Run TypeScript (`tsc -b`) and production bundle (`vite build`)
- `npm run lint` — Run `oxlint` static checks
- `npm run preview` — Preview the production `dist/` bundle locally
