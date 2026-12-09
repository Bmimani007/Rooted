# ROOTED · A Little Closer to Nature

A front-end demo of ROOTED, an AI-assisted plant store, garden-supplies shop and green-living services platform for urban India (MKT 502 ECDM, Group 4, IMT Hyderabad).

ROOTED sells **natural plants only**. There are no artificial plants anywhere in the catalogue, filters or content.

Everything runs in the browser. There is no server: data is seeded from JSON and saved in `localStorage`, so carts, orders, trials, bookings, designs and admin edits persist per browser. Payments are simulated ("Demo payment. No real charges.").

## Just want to look at it?

Open `ready-to-open/index.html` with a double-click. It is a prebuilt copy that works straight from your disk (no install, no server). The root `index.html` is the source template and shows a blank page if opened directly. Rebuild the ready-to-open copy with `npm run build:offline`.

## Run it

```bash
npm install
npm run dev            # http://localhost:5173
npm run build          # clean URLs (BrowserRouter) + dist/sitemap.xml + dist/robots.txt
npm run build:static   # hash URLs (#/shop/...) with relative paths, for any static host or a single-file host
npx vite preview       # serve dist/
```

Requires Node 18+.

### Which build to deploy

| Host | Build | Notes |
| --- | --- | --- |
| Netlify, Vercel, Cloudflare Pages | `npm run build` | Add a SPA fallback so every path serves `index.html` (Netlify: `/* /index.html 200` in `public/_redirects`; Vercel: already set in `vercel.json`). Set `SITE_URL=https://your-domain` when building so the sitemap and canonical URLs are right. |
| GitHub Pages, S3, any plain folder | `npm run build:static` | Uses `#/` URLs, so no server rewrites are needed. |

Deploy steps (Netlify example): push the folder to a Git repo, create a new site from it, build command `npm run build`, publish directory `dist`.

## Demo logins

- **Admin:** `/admin` with `admin@rooted.in` / `rooted123`
- **Customer:** any email and password on `/login`, or the sample accounts shown on that page.

## What is in it

- **Shop:** 209 products (87 plants, 70 accessories, 40 seed packets, 12 bundles). Adaptive filters, sort, quick view, load more, badges, product pages with tabs, a "Right for my space?" check, reviews and related items.
- **AI Space Designer** (`/design-my-space`): photo or questions, one total budget from ₹500 to ₹50,000+, space analysis, 6 to 8 picks, a budget plan (about 60% plants, 25% pots and stands, 15% soil and decor) with swaps, an editable design image with hotspots, download and save.
- **Plant Care Assistant** (`/care`): free chat with quick prompts, photo upload, care manuals and "My Plant Collection". No reminders or push notifications by design.
- **Try at home:** up to 3 active trials, refundable deposit, "Day X of Y" countdown, keep or return.
- **Book a Gardener** from ₹399 and **Monthly Care Plans** at ₹799, ₹1,299 and ₹2,499.
- **Cart and checkout:** coupon `ROOTED10`, free delivery above ₹999 (₹79 below), chemical-safety acknowledgement, collection consent, order timeline.
- **Community, blog (8 articles), About, Contact, FAQ, policies, account pages, admin panel.**

### The "AI"

Without a key, the site uses transparent rules in `src/services/aiService.ts` (plant scoring, budget split, layout, keyword-matched care knowledge with pet and child safety filters). This is also what the artifact and the offline `ready-to-open` copy use, because they have no server.

On Vercel, two serverless functions in `api/` add free Google Gemini:

- `api/care.js` answers the Plant Care Assistant. It gets the question, any photo, the shopper's plant collection, their Design My Space answers and the live catalogue, so it can name real ROOTED products. The rules stay: it asks for more information instead of guessing, ranks causes, never suggests chemicals around pets or children (the browser re-checks this too), sends poisoning cases to a vet, and offers Book a Gardener when an expert is needed.
- `api/space.js` reads an uploaded room photo (space type, light, floor and shelf space) and then decides where each recommended item should stand on that photo, so the real product images sit on the floor, shelves, railing or ceiling.

If Gemini fails, times out or hits the free limit, the site quietly falls back to the rules. The key is only read on the server and never reaches the browser.

Gemini's image generation and editing models are not on the free tier, so the design image is made by placing real ROOTED product images on the shopper's photo rather than generating a new photo. Turning on generated photos would need a paid Gemini plan.

#### Turning Gemini on (free, about 5 minutes)

1. Go to https://aistudio.google.com/apikey and sign in with a Google account.
2. Click **Create API key**, pick or create a project, and copy the key. Do not add billing; the free tier is enough for a class demo.
3. In Vercel, open the project, then **Settings → Environment Variables**.
4. Add `GEMINI_API_KEY` with the key as its value, for Production (and Preview if you like). Save.
5. Go to **Deployments**, open the menu on the latest one and click **Redeploy** (environment variables only apply to new deployments).
6. Check it: open `https://your-site.vercel.app/api/care` and you should see `{"configured":true}`. The chat will show "Answers by Gemini".

Optional: set `GEMINI_MODEL` to choose another model (default `gemini-3.5-flash-lite`, about 15 requests a minute free). Free-tier data may be used by Google to improve its products, which the site tells shoppers before they send a photo. Never put the key in the code or in a `VITE_` variable.

### Images

Most products use real photos from Wikimedia Commons (`public/photos/`, with a half-size copy in `public/photos/sm/` for cards). Each one is credited on the product page and on `/credits`. Products without a good free photo use the drawn SVG illustrations (`src/lib/art.ts`). Images added through the admin form take priority over both.

### Speed

Product cards load the small photo copy, the catalogue and React libraries are split into their own long-cached files, and `vercel.json` sets one-year caching on `/assets/` and 30 days on `/photos/` and `/brand/`.

## Project structure

```
src/
  data/          products.seed.json (generated by scripts/generate-seed.mjs), catalog, content, care, articles
  services/      productService.ts (all data access), storage.ts, aiService.ts, analytics.ts
  context/       Store.tsx (cart, wishlist, user, UI state)
  components/    Layout, ui, CareChat, DesignCanvas, Icon
  pages/         one file per page or page group
  hooks/         useSeo (meta, Open Graph, JSON-LD), useReveal
  lib/           art.ts (product illustrations), scenes.ts (room backdrops)
scripts/         generate-seed.mjs, generate-sitemap.mjs
```

## Data schema (short)

All types are in `src/types.ts`.

- **Product:** `id, slug, sku, family ('plant' | 'accessory' | 'seed' | 'bundle'), category, subcategories[], name, shortDescription, description, price, salePrice, stock, status ('published' | 'draft'), images[], tags[], rating, reviewCount, isNew, bestSeller, giftable, variants[]`, plus one family block:
  - `plant`: botanical name, light, water, maintenance, petSafe, size, availability (`sale` | `trial` | `both`), trialDays, trialDeposit, care notes
  - `accessory`: material, nature (`organic` | `chemical` | `neutral`), safety text, organicAlternative, brand, dimensions, colour
  - `seed`: germination days, sowing season, sunlight, seeds per packet, difficulty
  - `bundle`: item ids
- **Order, Trial, Booking, Review, Coupon, User, CollectionPlant, SavedDesign, ChatMessage, CommunityPost, Article.**

`localStorage` keys are prefixed `rooted:` (for example `rooted:cart`, `rooted:orders`, `rooted:trials`, `rooted:products`).

## CSV import and export

Admin > Bulk import accepts CSV with these columns (download the template from the same page):

```
name, family, category, price, sale_price, stock, status, short_description, description, image_url, tags,
light, water, maintenance, pet_safe, availability, trial_days, trial_deposit, botanical_name,
material, nature, brand, dimensions, colour, germination_days, sowing_season, sunlight, seeds_per_packet, difficulty
```

- `tags` are separated by `|`.
- Only the columns for the row's family are needed (for example a seed row can leave plant and accessory columns empty).
- Chemical accessories (`nature=chemical`) must include safety text in `description`.
- The import shows a validation report and a preview before anything is saved.

## Connecting a real backend

All reads and writes go through `src/services/productService.ts`, which uses `src/services/storage.ts`. To move to a real API:

1. Replace the bodies of `getAllProducts`, `getProduct`, `saveProduct`, `createProduct`, `deleteProducts`, `bulkUpdate` and the `collection()` helpers (orders, trials, bookings, reviews and so on) with `fetch` calls to your API. Keep the same function names and return types and no page needs to change.
2. Add an `uploadImage(file): Promise<string>` that uploads to your storage (S3, Cloudinary) and returns a URL. Call it in the admin product form where `fileToDataUrl` is used today, and store the URL instead of the data URL.
3. Move admin login to real authentication (the demo credentials live in `productService.ts` as `ADMIN`).
4. Replace the demo payment step in `src/pages/Checkout.tsx` with Razorpay or similar.

## Analytics

`src/services/analytics.ts` exposes `track(event, params)` and already fires: `page_view`, `photo_uploaded`, `budget_set`, `design_generated`, `hotspot_clicked`, `recommendation_viewed`, `preview_used`, `add_to_cart`, `checkout_started`, `purchase_completed`, `trial_requested`, `trial_kept`, `trial_returned`, `gardener_booked`, `care_assistant_used`, `review_submitted`, `community_post_created` and `admin_product_added`. Events go to `window.dataLayer`, `gtag` and `fbq` (mapped to Meta's AddToCart, InitiateCheckout and Purchase where they match) only after the visitor picks "Accept all" on the cookie banner. A local log of recent events is shown on the admin dashboard.

To turn on Google Analytics 4 or the Meta Pixel, uncomment the placeholders in `index.html` and add your IDs.

## SEO

Every page sets its title, description, canonical URL, Open Graph and Twitter tags through `useSeo`. Product, FAQ, article, breadcrumb and organisation pages add JSON-LD. Admin, account, cart and checkout pages are `noindex`. `npm run build` writes `sitemap.xml` and `robots.txt` into `dist/`.
