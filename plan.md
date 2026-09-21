# Saffi Boutique - Implementation Plan

> **Current business decisions (override older wording below):** Saffi Boutique;
> WhatsApp +92 325 992 68 07 for now; provisional 50% deposit / 50% balance;
> delivery to European countries and the USA; production 2–3 weeks plus delivery.
> Shipping inclusion and balance timing remain unconfirmed. See
> [client questions](docs/client-questions.md) for outstanding business input.

> **Implementation tracking:** See [phase status and verification](docs/implementation-status.md)
> and [details needing your correction](docs/needs-your-correction.md).
> The Next.js foundation is now the active application; the original Vite source
> is retained in `client/` as a reference. Phase numbers below are unchanged.

> Build plan for the full production site described in the Saffi
> Boutique specification.
>
> **Primary principle:** this is a small made-to-order studio, not a
> generic e-commerce platform. Every technical and design decision
> should make Shabir's existing sales process clearer, more trustworthy,
> and easier to manage without inventing unnecessary commerce machinery.

------------------------------------------------------------------------

## 0. Project goals and non-goals

### Goals

Build a mobile-first boutique website that:

-   Presents approximately fifteen handmade garments as a coherent,
    credible collection.
-   Converts TikTok/social visitors into structured order enquiries.
-   Makes pricing, worldwide shipping, production time, sizing, and
    customisation clear before a customer contacts Shabir.
-   Replaces unstructured WhatsApp measurement/order messages with a
    guided order form.
-   Preserves WhatsApp as the actual conversation and sales channel.
-   Stores products and submitted orders in Supabase.
-   Gives Shabir a deliberately small back office at `/studio`.
-   Allows Shabir to manage products and order status without touching
    code.
-   Loads quickly on mobile connections and avoids shipping
    full-resolution phone photos.
-   Is deployable as a real commercial website.

### Non-goals for v1

Do **not** build any of the following unless the specification changes:

-   Shopping cart.
-   Multi-item checkout.
-   Card payments.
-   Stripe or another payment processor.
-   Customer accounts.
-   Customer login.
-   Live chat.
-   Multiple staff/admin accounts.
-   Admin roles or permissions.
-   Complex analytics dashboard.
-   Inventory/stock management.
-   Discount codes.
-   Reviews.
-   Wishlist.
-   Automated email marketing.
-   Custom design-from-photo commissions until Shabir confirms that
    service exists.

These omissions are intentional. Do not "future-proof" the project by
quietly building half an e-commerce platform nobody asked for.

------------------------------------------------------------------------

# 1. Technical architecture

## 1.1 Stack

### Frontend

-   Next.js using the App Router.
-   TypeScript with strict typing.
-   Tailwind CSS.
-   Mobile-first responsive implementation.
-   Server Components by default.
-   Client Components only where browser state/interactivity is
    required, such as:
    -   image gallery;
    -   collection filters;
    -   measurement unit toggle;
    -   multi-step order form;
    -   image reordering in Studio;
    -   interactive admin controls.

### Backend/data

Supabase provides:

-   PostgreSQL database.
-   Supabase Auth for the single Studio account.
-   Supabase Storage for product images.

Use Next.js server-side code for privileged operations rather than
exposing service credentials to the browser.

### Hosting

Target:

1.  Cloudflare-compatible Next.js deployment if all required Next.js
    features are supported by the chosen adapter/runtime; or
2.  Netlify if it gives the cleaner production path.

Do not assume a provider merely because it is fashionable. Verify
current Next.js App Router support before deployment.

### Suggested project structure

``` text
saffi-boutique/
├── app/
│   ├── (public)/
│   │   ├── page.tsx
│   │   ├── collection/
│   │   │   └── page.tsx
│   │   ├── product/
│   │   │   └── [slug]/
│   │   │       └── page.tsx
│   │   ├── order/
│   │   │   └── [slug]/
│   │   │       └── page.tsx
│   │   ├── how-it-works/
│   │   │   └── page.tsx
│   │   └── about/
│   │       └── page.tsx
│   ├── studio/
│   │   ├── login/
│   │   ├── page.tsx
│   │   ├── products/
│   │   ├── products/new/
│   │   ├── products/[id]/
│   │   └── orders/
│   ├── api/
│   │   ├── orders/
│   │   └── studio/
│   ├── layout.tsx
│   ├── globals.css
│   ├── not-found.tsx
│   └── error.tsx
├── components/
│   ├── layout/
│   ├── home/
│   ├── collection/
│   ├── product/
│   ├── order/
│   ├── studio/
│   └── ui/
├── lib/
│   ├── supabase/
│   ├── repositories/
│   ├── validation/
│   ├── orders/
│   ├── images/
│   └── utils/
├── types/
├── public/
│   ├── measurement-guides/
│   └── static/
├── tests/
├── middleware.ts
├── .env.local
└── README.md
```

The exact folder names can evolve. Preserve separation of
responsibilities rather than worshipping folder diagrams.

## 1.2 Data-access pattern

Keep database access out of page/UI components where practical.

Suggested repositories:

``` text
lib/repositories/
├── products.repository.ts
└── orders.repository.ts
```

Responsibilities:

-   `products.repository.ts`
    -   fetch published products;
    -   fetch featured products;
    -   fetch product by slug;
    -   fetch related products;
    -   admin product CRUD;
    -   publish/unpublish.
-   `orders.repository.ts`
    -   create order;
    -   fetch admin orders;
    -   fetch order by reference;
    -   update order status.

This keeps Supabase-specific querying concentrated in one layer and
makes pages easier to reason about.

------------------------------------------------------------------------

# 2. Phase 0 - Resolve business decisions before coding dependent features

**Goal:** remove unknowns that would otherwise force guessed business
rules into code.

## 2.1 Get final information from Shabir

Resolve and record:

-   Exact brand spelling: `Saffi Boutique`.
-   Final domain name.
-   WhatsApp business number including country code.
-   TikTok URL.
-   Facebook URL.
-   Instagram URL if used.
-   Exact deposit amount or percentage.
-   How the remainder is collected.
-   Exact production-time wording.
-   Shipping method/carrier if worth mentioning.
-   Whether shipping really is included worldwide for every
    destination/product.
-   Whether any destinations are excluded.
-   Current fit/remake/alteration practice.
-   Exact standard sizes offered.
-   Exact measurement chart for each relevant garment/type.
-   Exact custom measurement fields Shabir needs.
-   Which fields are required versus optional.
-   Which garments permit:
    -   colour changes;
    -   sleeve-length changes;
    -   other customisation.
-   Whether custom design-from-photo commissions are offered.
-   The actual repeated customer questions from
    TikTok/Instagram/WhatsApp.
-   Which three or four products have the strongest TikTok performance.
-   Who makes the garments and what truthful craft/process details can
    be stated.
-   Whether a workshop/materials photo exists.
-   Final product names and prices.

## 2.2 Collect product assets

For all fifteen products collect:

-   Product name.
-   Price in USD.
-   Category.
-   Fabric.
-   Short one-line fabric/garment description.
-   Full description.
-   Production days.
-   Available standard sizes.
-   Whether custom sizing is available.
-   Customisable attributes.
-   Ordered photos.

Photo order should be:

1.  full-length catalogue image;
2.  embroidery/fabric detail;
3.  additional detail;
4.  back/side image where available.

## 2.3 Asset quality gate

Before building the final collection grid:

-   Confirm all first images use a sufficiently consistent
    angle/background.
-   Identify missing product images.
-   Reject accidental screenshots, WhatsApp-compressed duplicates, and
    obviously inconsistent thumbnails.
-   Preserve original source images separately.
-   Do not manually create fifteen different crop rules if one
    consistent shoot/crop convention can solve it.

### Phase 0 exit criteria

-   No unresolved measurement fields.
-   No guessed deposit policy.
-   No guessed customisation options.
-   At least one usable image per product.
-   Featured products identified from actual social performance.
-   Contact/social links known.
-   Decision on custom design-from-photo recorded as yes/no/pending.

------------------------------------------------------------------------

# 3. Phase 1 - Project foundation and design system

**Goal:** establish a stable shell before building pages.

## 3.1 Bootstrap

-   Create Next.js + TypeScript project.
-   Enable strict TypeScript.
-   Configure Tailwind.
-   Configure ESLint.
-   Add formatting conventions.
-   Create `.env.example`.
-   Ensure `.env.local` is ignored by Git.
-   Create public/private Supabase clients correctly.
-   Add base error handling.
-   Add production-safe environment validation.

## 3.2 Define design tokens

Create a small intentional system for:

-   background;
-   surface;
-   primary text;
-   secondary text;
-   border;
-   accent;
-   destructive/status colours;
-   font families;
-   heading scale;
-   body scale;
-   spacing;
-   border radius;
-   max content widths;
-   image aspect ratios.

Do not use a two-tone gradient headline.

The design should feel like an established small studio: restrained,
editorial, tactile, and trustworthy.

## 3.3 Global layout

Build:

-   public header;
-   mobile navigation;
-   desktop navigation;
-   footer;
-   content container;
-   section wrapper;
-   button variants;
-   link style;
-   product card shell;
-   form controls;
-   status/error messages;
-   loading/skeleton patterns.

Public navigation:

-   Home
-   Collection
-   How it works
-   About

Do **not** link `/studio`.

Footer:

-   navigation;
-   WhatsApp;
-   TikTok;
-   Facebook;
-   optional Instagram if active;
-   "Handmade in Pakistan, sent worldwide.";
-   copyright.

## 3.4 Accessibility baseline

From the beginning:

-   semantic headings;
-   visible keyboard focus;
-   sufficient contrast;
-   labelled controls;
-   alt text strategy;
-   no interaction requiring hover;
-   touch targets suitable for phones;
-   reduced-motion respect where animation exists.

### Phase 1 exit criteria

-   Site shell works on phone/tablet/desktop.
-   Public navigation is complete.
-   `/studio` is absent from public navigation.
-   No layout overflow at narrow phone width.
-   Design tokens are reused rather than duplicated arbitrary values.

------------------------------------------------------------------------

# 4. Phase 2 - Supabase schema, storage and security

**Goal:** establish the real data layer before pages depend on
hard-coded demo objects.

## 4.1 Products table

Recommended schema:

``` sql
products
- id uuid primary key
- slug text unique not null
- name text not null
- price_usd numeric(10,2) not null
- category text not null
- fabric text
- short_description text
- description text
- available_sizes text[]
- custom_available boolean default false
- customisable jsonb
- production_days integer
- published boolean default false
- featured_rank integer null
- created_at timestamptz default now()
- updated_at timestamptz default now()
```

Use `customisable` as structured JSON rather than an untyped pile of
strings if product-specific choices need values.

Example:

``` json
[
  {
    "key": "colour",
    "label": "Colour",
    "type": "select",
    "options": ["Black", "Emerald", "Burgundy"]
  },
  {
    "key": "sleeve_length",
    "label": "Sleeve length",
    "type": "select",
    "options": ["Standard", "Longer"]
  }
]
```

## 4.2 Product images

Prefer a separate table over a raw ordered array because reordering,
metadata, and deletion become cleaner.

``` sql
product_images
- id uuid primary key
- product_id uuid references products(id) on delete cascade
- storage_path text not null
- alt_text text
- sort_order integer not null
- width integer
- height integer
- created_at timestamptz default now()
```

The image with the lowest `sort_order` is the collection thumbnail.

## 4.3 Orders table

``` sql
orders
- id uuid primary key
- reference text unique not null
- product_id uuid references products(id)
- fit_type text not null
- measurements jsonb
- measurement_unit text
- size text
- customisations jsonb
- customer_name text not null
- email text not null
- whatsapp text not null
- country text not null
- notes text
- status text default 'new'
- created_at timestamptz default now()
- updated_at timestamptz default now()
```

Allowed v1 statuses:

-   `new`
-   `in_production`
-   `shipped`

Do not add twelve pseudo-logistics states just because databases enjoy
columns.

## 4.4 Reference generation

Required human-facing format:

``` text
AF-YYMM-NNNN
```

Example:

``` text
AF-2609-0147
```

Requirements:

-   generated server-side;
-   unique;
-   not derived solely from `orders.count + 1`;
-   safe under concurrent submissions;
-   stored in `orders.reference`;
-   returned to the confirmation UI.

Implement using a database-safe sequence/counter or another atomic
strategy.

## 4.5 Supabase Storage

Create product-image bucket.

Rules:

-   public read access for published product imagery or use an
    intentional public-delivery strategy;
-   write/delete only for authenticated Studio admin;
-   no public arbitrary uploads.

## 4.6 Row Level Security

Enable RLS.

Public:

-   can read published products and their images;
-   cannot read draft products;
-   cannot read orders;
-   cannot update anything.

Order creation:

-   preferably goes through server-side validated application code;
-   browser must never receive Supabase service-role credentials.

Studio:

-   authenticated Shabir account can manage products/images/orders.

## 4.7 Seed data

Create seed/import script for initial fifteen products.

### Phase 2 exit criteria

-   Database migrations/schema reproducible.
-   RLS verified.
-   Draft products inaccessible publicly.
-   Orders inaccessible publicly.
-   Product image upload path established.
-   Reference generation tested for uniqueness.

------------------------------------------------------------------------

# 5. Phase 3 - Public catalogue foundation

**Goal:** make real product data browsable before adding ordering
complexity.

## 5.1 Product repository

Implement:

-   `getPublishedProducts()`
-   `getProductBySlug(slug)`
-   `getFeaturedProducts()`
-   `getRelatedProducts(productId, category, limit)`
-   `getCategories()`

Define explicit return types.

## 5.2 Product card

Card contains:

-   first ordered image;
-   product name;
-   USD price;
-   one-line fabric description;
-   "View piece".

Do not include:

-   sequence numbers;
-   arrow suffixes;
-   fake scarcity;
-   sale badges unless genuinely required.

## 5.3 Image component

Requirements:

-   responsive `sizes`;
-   correct aspect ratio;
-   lazy-load below fold;
-   meaningful alt text;
-   no layout shift;
-   optimized delivery.

### Phase 3 exit criteria

-   All fifteen products can be loaded from Supabase.
-   Draft product is hidden publicly.
-   Card thumbnails consistently use first image.
-   No hard-coded product arrays remain in public catalogue code.

------------------------------------------------------------------------

# 6. Phase 4 - Home page

**Goal:** establish trust quickly for social-media visitors.

## 6.1 Hero

Use the strongest TikTok-performing flagship product.

Include:

-   full-bleed/full-width hero image;
-   plain-language headline;
-   one short contextual line;
-   primary CTA: `See the collection`;
-   secondary CTA: `How ordering works`.

Avoid:

-   generic luxury clichés;
-   gradient headline text;
-   autoplay video;
-   unnecessary carousel.

## 6.2 Trust bar

Immediately after hero:

-   `Handmade to order - 2-3 weeks`
-   `Worldwide shipping included in the price`
-   `Deposit now, remainder on delivery`

Render as calm facts, not giant trust badges.

Make these values data/config driven if business wording may change.

## 6.3 Featured pieces

Show 3-4 products.

Selection order should reflect real TikTok performance, stored through
`featured_rank` or equivalent.

## 6.4 Collection teaser

Copy direction:

`Fifteen pieces, each one different.`

Link to `/collection`.

Do not hard-code `fifteen` if Shabir is likely to change the live
product count. Either intentionally preserve the brand statement or
derive the count.

## 6.5 Mobile QA

Test home page at:

-   320px;
-   360px;
-   390px;
-   430px;
-   tablet;
-   desktop.

### Phase 4 exit criteria

-   Hero CTA works.
-   Trust facts visible without hunting.
-   Featured products come from real data.
-   Largest content image is optimized.
-   Home page feels complete without relying on desktop-only
    composition.

------------------------------------------------------------------------

# 7. Phase 5 - Collection page

**Goal:** create a coherent catalogue for approximately fifteen
garments.

## 7.1 Filtering

Generate category chips from actual published product data.

Requirements:

-   `All` option;
-   one chip per real category;
-   active state;
-   filtering without confusing page resets;
-   URL query parameter optional but preferable if it makes filtered
    states shareable.

Do not invent placeholder categories.

## 7.2 Grid

Responsive target:

-   phone: 1 column;
-   tablet: 2 columns;
-   desktop: 3 columns.

Ensure first-image consistency.

## 7.3 Empty state

If a filter has no products due to data changes:

-   show a calm empty message;
-   offer `View all pieces`.

### Phase 5 exit criteria

-   Filters work from real categories.
-   Grid is coherent on mobile.
-   Every card reaches the correct slug.
-   No draft products leak into the grid.

------------------------------------------------------------------------

# 8. Phase 6 - Product detail page

**Goal:** answer the buyer's important questions before she opens
WhatsApp.

## 8.1 Dynamic route

Route:

``` text
/product/[slug]
```

Handle:

-   valid published product;
-   unknown slug -\> 404;
-   draft product -\> public 404/not available.

## 8.2 Gallery

Mobile:

-   swipeable;
-   visible position indicator if useful;
-   full-length image first.

Desktop:

-   main image;
-   thumbnail strip;
-   keyboard-accessible image selection.

Preserve database `sort_order`.

## 8.3 Product information

Show:

-   name;
-   price;
-   `including worldwide shipping` directly beside/under price;
-   fabric;
-   `Made in Pakistan, by hand`;
-   production time;
-   description;
-   available sizes;
-   product-specific customisation tags/options.

## 8.4 Actions

Primary:

`Order this piece`

Destination:

``` text
/order/[slug]
```

Secondary:

`Questions before ordering? Message us on WhatsApp`

Generate WhatsApp link with useful initial context, e.g. product
name/URL, without pretending the user has already ordered.

## 8.5 Related pieces

Show 2-3 published products:

-   same category;
-   excluding current product;
-   sensible fallback if category has fewer products.

## 8.6 Custom design path

Do not implement until Shabir confirms the service.

If confirmed later, add as a separately scoped feature rather than
hiding it inside unrelated order logic.

### Phase 6 exit criteria

-   Gallery works by touch and keyboard.
-   Shipping inclusion is unmissable.
-   Product-specific customisation renders from data.
-   WhatsApp contact includes product context.
-   Related products are valid and published.

------------------------------------------------------------------------

# 9. Phase 7 - Order form domain model and validation

**Goal:** define the complicated part before building its UI.

## 9.1 Form state

Model form state explicitly.

Example:

``` ts
type FitType = "standard" | "custom";
type MeasurementUnit = "cm" | "in";

interface OrderDraft {
  productId: string;
  fitType: FitType;
  measurementUnit: MeasurementUnit;
  size?: string;
  measurements: Record<string, number | string>;
  customisations: Record<string, string>;
  customerName: string;
  email: string;
  whatsapp: string;
  country: string;
  notes?: string;
}
```

## 9.2 Measurement configuration

Do not hard-code arbitrary measurements globally.

Create a configuration driven by the actual garment requirements
received from Shabir.

Each measurement definition should support:

-   key;
-   label;
-   required;
-   hint;
-   diagram asset;
-   min/max sanity values if appropriate;
-   applicable garment/category if measurement sets vary.

## 9.3 Validation

Use one shared validation schema where possible.

Validate:

-   product exists and is published;
-   fit type;
-   standard size belongs to product's available sizes;
-   required custom measurements;
-   measurement unit;
-   required product customisations;
-   customer name;
-   email;
-   WhatsApp number;
-   country;
-   notes length;
-   malformed/oversized input.

Server must validate independently of client validation.

### Phase 7 exit criteria

-   Form data has explicit TypeScript types.
-   Validation schema exists.
-   Product options cannot be forged into invalid values merely by
    editing browser requests.
-   Measurement definitions come from confirmed business data.

------------------------------------------------------------------------

# 10. Phase 8 - Order form UI

**Goal:** make a high-friction bespoke ordering process understandable
on a phone.

Route:

``` text
/order/[slug]
```

## 10.1 Persistent product context

Keep visible:

-   product thumbnail;
-   product name;
-   price including shipping.

Buyer should never wonder which garment she is configuring.

## 10.2 Step indicator

Three steps:

1.  Fit
2.  Customisation & contact
3.  Review

On mobile, keep it compact.

Do not allow a progress indicator to consume half the screen like an
airport departure board.

## 10.3 Step 1 - Fit

Selector:

-   Standard size
-   Custom measurements

### Standard size

Show:

-   S/M/L/XL or actual product sizes;
-   inline garment measurement chart;
-   clear selection state.

### Custom measurements

Show confirmed measurement fields.

Each field includes:

-   label;
-   value input;
-   short plain-language hint;
-   measurement diagram;
-   validation feedback.

### Unit toggle

One toggle for the entire step:

-   cm
-   inches

Choose one canonical storage strategy:

-   either store original entered value + unit;
-   or normalize to one canonical unit server-side while retaining
    entered unit for review.

Do not silently reinterpret numbers when toggling units. If values are
converted, make conversion explicit and predictable.

## 10.4 Step 2 - Customisation

Render only options supported by the current product.

Examples:

-   colour;
-   sleeve length;
-   other confirmed product-specific options.

Do not display disabled/fake choices for products that cannot be
customised.

## 10.5 Step 2 - Contact

Fields:

-   name;
-   email;
-   WhatsApp number with country code;
-   delivery country;
-   notes.

Country selector should be usable by keyboard and mobile.

## 10.6 Step 3 - Review

Show every relevant field back to the customer.

Sections:

-   garment;
-   price;
-   fit type;
-   standard size OR all measurements;
-   unit;
-   customisations;
-   name;
-   email;
-   WhatsApp;
-   delivery country;
-   notes.

Provide `Edit` controls returning to the relevant step without erasing
later data.

Require an explicit final submit action.

## 10.7 Unsaved form resilience

Consider preserving draft state in session storage so accidental
refresh/navigation does not erase ten measurements.

Do not store sensitive customer form data indefinitely in local storage.

### Phase 8 exit criteria

-   Full form works on a small phone.
-   Back/forward between steps preserves state.
-   Unit behavior is tested.
-   Review page contains all submitted information.
-   Product-specific options behave correctly.
-   Refresh behavior is deliberate.

------------------------------------------------------------------------

# 11. Phase 9 - Order submission, persistence and WhatsApp handoff

**Goal:** turn the form into a durable order record and a useful
WhatsApp conversation.

## 11.1 Submission endpoint/server action

On submit:

1.  Re-fetch/verify product.
2.  Validate all submitted data server-side.
3.  Reject impossible product options.
4.  Generate unique reference.
5.  Insert order into Supabase.
6.  Return reference and normalized order summary.
7.  Show confirmation.
8.  Provide/open WhatsApp handoff.

Do not write the order only after WhatsApp opens. Database persistence
must succeed first.

## 11.2 WhatsApp summary

Generate a compact, readable message.

Example structure:

``` text
Saffi Boutique order enquiry
Reference: AF-2609-0147

Piece: [Product name]
Price: $[price] - worldwide shipping included

Fit: Custom measurements
Unit: cm
Shoulder: ...
Bust: ...
Waist: ...
...

Customisation:
Colour: ...
Sleeve length: ...

Customer:
Name: ...
Country: ...

Notes:
...
```

Do not include unnecessary internal IDs.

Encode the message safely for the WhatsApp deep link.

## 11.3 Confirmation screen

Show:

-   success state;
-   order reference prominently;
-   short explanation of what happens next;
-   `Continue on WhatsApp` button;
-   fallback copy/reference if WhatsApp fails to open.

Do not claim an order is paid or accepted. It is an order
enquiry/submission until Shabir confirms and requests deposit.

## 11.4 Duplicate submission protection

Prevent accidental double-click/retry creating multiple orders:

-   disable submit while pending;
-   use idempotency token or another server-safe duplicate strategy
    where practical.

### Phase 9 exit criteria

-   Order row is created.
-   Reference is unique.
-   WhatsApp message contains the complete useful summary.
-   Failure to open WhatsApp does not lose the order/reference.
-   Duplicate tapping does not casually create duplicate orders.

------------------------------------------------------------------------

# 12. Phase 10 - How It Works page

**Goal:** answer operational questions before the buyer has to ask them.

Write plain sections in this order:

1.  How to order.
2.  Deposit amount.
3.  When the remainder is paid.
4.  Production timeline.
5.  Shipping.
6.  Import duties.
7.  Fit/help after delivery.

Required fit wording:

> If something isn't right when it arrives, message us on WhatsApp and
> we'll sort it out.

Do not expand this into a legalistic returns promise Shabir never made.

## 12.1 FAQ

Only add FAQ entries sourced from real recurring questions.

Possible structure, but **not content to invent**:

``` text
Question
Answer
```

Store FAQ in code initially unless Shabir genuinely needs to edit it
often. A CMS for six paragraphs would be humanity discovering
bureaucracy twice.

### Phase 10 exit criteria

-   All business claims confirmed.
-   No guessed refund/return promise.
-   Duties language makes clear they vary by destination.
-   FAQ contains only observed questions.

------------------------------------------------------------------------

# 13. Phase 11 - About page

**Goal:** add credible human context.

Include:

-   short story of Saffi Boutique;
-   handmade-in-Pakistan context;
-   who makes the pieces;
-   truthful craft tradition/process;
-   workshop/materials photo if available.

Avoid:

-   invented heritage;
-   generic luxury language;
-   fake team photography;
-   enormous founder biography.

### Phase 11 exit criteria

-   Copy is specific to the actual maker.
-   At least one authentic process/workspace visual used if available.
-   Claims can be defended as true.

------------------------------------------------------------------------

# 14. Phase 12 - Studio authentication

**Goal:** protect the back office without building enterprise identity
management for one person.

Route:

``` text
/studio
```

## 14.1 Authentication

Use Supabase Auth:

-   email;
-   password;
-   one Shabir account.

Requirements:

-   unauthenticated `/studio/*` -\> login;
-   authenticated admin -\> dashboard;
-   logout;
-   session refresh;
-   protected server operations.

Do not rely only on hiding links.

## 14.2 Search-engine exclusion

For Studio routes:

-   `noindex`;
-   `nofollow` where appropriate;
-   exclude from sitemap.

Security still comes from authentication, not robots metadata.

### Phase 12 exit criteria

-   Public user cannot access Studio data.
-   Direct URL guessing does not bypass auth.
-   Studio absent from sitemap/navigation.
-   Logout works.

------------------------------------------------------------------------

# 15. Phase 13 - Studio dashboard and product management

**Goal:** let Shabir maintain the catalogue from his phone.

## 15.1 Dashboard

Keep dashboard simple:

-   products;
-   draft/published state;
-   recent/new orders;
-   direct links to manage products/orders.

No analytics graphs.

## 15.2 Product list

For each product:

-   thumbnail;
-   name;
-   category;
-   price;
-   draft/published status;
-   edit;
-   publish/unpublish.

## 15.3 Add/edit product

Fields:

-   name;
-   slug;
-   price;
-   category;
-   fabric;
-   short description;
-   full description;
-   images;
-   available sizes;
-   custom sizing available;
-   customisable options;
-   production days;
-   published.

Validation:

-   unique slug;
-   positive price;
-   sensible production days;
-   at least one image before publish;
-   required core fields before publish.

Draft can be more permissive.

## 15.4 Slug behavior

Generate slug from name initially.

If editing a published product's slug, warn that changing it changes the
URL.

Prefer preserving existing slug unless Shabir intentionally changes it.

### Phase 13 exit criteria

-   Shabir can create draft.
-   Shabir can edit it.
-   Shabir can publish/unpublish.
-   Public site reflects published state.
-   Product editing works comfortably from a phone.

------------------------------------------------------------------------

# 16. Phase 14 - Studio image management

**Goal:** make phone-camera uploads painless.

## 16.1 Upload flow

Studio should support:

-   multiple images;
-   phone photo picker;
-   upload progress;
-   preview;
-   drag/reorder;
-   delete;
-   first image automatically treated as catalogue thumbnail.

Provide an explicit label such as:

`First image = collection thumbnail`

## 16.2 Processing

On upload:

-   validate MIME type;
-   reject unsupported files;
-   enforce reasonable maximum source size;
-   normalize orientation;
-   resize oversized images;
-   compress;
-   generate appropriate web format/variant if the deployment pipeline
    supports it.

Never ship a 12 MB phone image directly to every TikTok visitor.

## 16.3 Reordering

Persist `sort_order` transactionally enough to avoid duplicate ordering
values.

### Phase 14 exit criteria

-   Upload works from Android/iPhone browser.
-   Reorder persists after refresh.
-   First image changes collection thumbnail.
-   Deleted image disappears from Storage and DB safely.
-   Public images are appropriately optimized.

------------------------------------------------------------------------

# 17. Phase 15 - Studio orders view

**Goal:** give Shabir a searchable record beyond WhatsApp history.

## 17.1 Orders list

Show:

-   reference;
-   product;
-   customer name;
-   country;
-   created date;
-   status.

Sort newest first.

## 17.2 Filtering/search

Keep v1 useful but small:

-   search reference;
-   search customer name/WhatsApp if needed;
-   filter status.

## 17.3 Order detail

Show the exact submitted information:

-   product;
-   fit;
-   measurements;
-   unit;
-   size;
-   customisations;
-   customer contact;
-   country;
-   notes;
-   reference;
-   created time;
-   status.

Include a `Message on WhatsApp` action.

## 17.4 Status update

Allowed transitions do not need a complex workflow engine.

Shabir can set:

-   New
-   In production
-   Shipped

Record `updated_at`.

### Phase 15 exit criteria

-   Every website submission is visible.
-   Search by reference works.
-   Status persists.
-   Measurement data remains readable.
-   WhatsApp contact is one tap away.

------------------------------------------------------------------------

# 18. Phase 16 - SEO and social sharing

**Goal:** make shared links look credible even though cold-search
acquisition is not the main strategy.

## 18.1 Metadata

Implement:

-   site title template;
-   meta descriptions;
-   canonical URLs;
-   Open Graph;
-   Twitter/social card metadata where appropriate.

## 18.2 Product metadata

Each product page should generate:

-   product name;
-   description;
-   primary image;
-   canonical URL.

This matters because products will be shared through social/WhatsApp.

## 18.3 Sitemap

Include public pages and published products.

Exclude:

-   `/studio`;
-   draft products;
-   order confirmation/private state.

## 18.4 Robots

Allow public pages.

Disallow/index-exclude Studio.

## 18.5 Structured data

Consider appropriate Product structured data only if the fields
accurately describe the made-to-order product and pricing. Do not invent
availability/reviews.

### Phase 16 exit criteria

-   Shared product link has correct image/title.
-   Drafts not indexed.
-   Studio not indexed.
-   Canonicals correct.

------------------------------------------------------------------------

# 19. Phase 17 - Performance and resilience

**Goal:** make the site behave well for social-mobile traffic.

## 19.1 Performance

Audit:

-   LCP hero image;
-   image dimensions;
-   image `sizes`;
-   font loading;
-   JavaScript bundle;
-   client-component boundaries;
-   unnecessary third-party scripts.

Prefer server-rendered catalogue/product content.

## 19.2 Loading states

Provide sensible loading feedback for:

-   collection;
-   product page;
-   form submit;
-   Studio product save;
-   image upload;
-   order status update.

## 19.3 Error states

Handle:

-   Supabase temporarily unavailable;
-   image upload failure;
-   order submission failure;
-   WhatsApp launch failure;
-   invalid product slug;
-   deleted/unpublished product;
-   expired Studio session.

Error messages should tell the user what to do next.

## 19.4 Observability

At minimum:

-   production error logging;
-   server-side error context without leaking customer personal data;
-   deployment logs.

No giant analytics platform is required.

### Phase 17 exit criteria

-   Core public pages remain usable under slow network simulation.
-   No enormous image payloads.
-   Errors do not produce blank screens.
-   Customer PII is not casually dumped into logs.

------------------------------------------------------------------------

# 20. Phase 18 - Security and privacy review

**Goal:** protect customer/order data and admin access.

Checklist:

-   Supabase service role never shipped to client.
-   `.env.local` ignored.
-   RLS enabled.
-   Admin writes require authenticated server context.
-   Order input validated server-side.
-   No HTML injection through notes/descriptions.
-   Upload file types validated.
-   Upload paths cannot overwrite arbitrary files.
-   Studio protected from unauthenticated access.
-   Rate-limit order submission if abuse appears or implement a
    lightweight protection from the start.
-   Add anti-bot protection only if actual spam warrants it.
-   Do not expose order lookup publicly by sequential reference.
-   Avoid customer PII in URLs.
-   Avoid PII in analytics.
-   Define retention/backup expectations for orders.

Also create the basic privacy/legal pages required for the jurisdictions
in which the business actually operates/sells once business details are
confirmed. Do not fabricate legal entity details.

### Phase 18 exit criteria

-   Security checklist reviewed.
-   Public browser cannot query all orders.
-   Secrets absent from client bundle/repository.
-   Studio authorization tested manually.

------------------------------------------------------------------------

# 21. Phase 19 - Testing

**Goal:** test the customer journey, not merely isolated buttons.

## 21.1 Unit tests

Prioritize:

-   order reference formatting/generation helper;
-   measurement conversion;
-   validation;
-   WhatsApp summary generation;
-   product customisation validation.

## 21.2 Integration tests

Test:

-   published product retrieval;
-   draft exclusion;
-   order creation;
-   order status update;
-   image ordering where practical.

## 21.3 End-to-end customer tests

Critical flow:

``` text
Home
-> Collection
-> Product
-> Order
-> Standard/custom fit
-> Contact/customisation
-> Review
-> Submit
-> Confirmation
-> WhatsApp handoff
```

Test both:

-   standard-size order;
-   custom-measurement order.

## 21.4 Admin E2E

Test:

``` text
Studio login
-> Create draft product
-> Upload/reorder images
-> Publish
-> Verify public product
-> Open submitted order
-> Change status
-> Logout
```

## 21.5 Device/browser matrix

At minimum:

-   Chrome Android.
-   Safari iPhone.
-   Chrome desktop.
-   Safari desktop if available.
-   Firefox desktop.
-   Narrow 320px viewport.
-   Common 360-430px mobile widths.

## 21.6 Manual content QA

For every product verify:

-   correct name;
-   correct price;
-   shipping wording;
-   fabric;
-   images/order;
-   production time;
-   sizes;
-   customisation options;
-   WhatsApp link;
-   related pieces.

### Phase 19 exit criteria

-   Critical E2E path passes.
-   No known blocker on Android/iPhone.
-   Real product data manually checked.
-   Shabir performs at least one test order himself.

------------------------------------------------------------------------

# 22. Phase 20 - Production deployment

**Goal:** launch safely as a real business site.

## 22.1 Production Supabase

-   Create/confirm production project.
-   Apply schema/migrations.
-   Configure Storage.
-   Configure Auth.
-   Create Shabir admin account.
-   Apply RLS.
-   Seed/import products.
-   Verify backups/recovery options appropriate to chosen Supabase plan.

## 22.2 Hosting

-   Deploy production build.
-   Configure environment variables in host.
-   Confirm no secrets in browser.
-   Configure custom domain.
-   Enable HTTPS.
-   Configure redirects (`www`/non-`www`) consistently.

## 22.3 Domain

Choose a name sufficiently distinct from `Safa's Boutique`.

Before purchase:

-   check availability;
-   check obvious brand confusion;
-   check social naming consistency.

## 22.4 Final smoke test on production

Test from a real phone on mobile data:

1.  TikTok-style external link opens home page.
2.  Collection loads.
3.  Product loads.
4.  Order form completes.
5.  Order reaches database.
6.  WhatsApp opens correctly.
7.  Shabir sees order in Studio.
8.  Status update works.
9.  Product edit works.
10. Image upload from phone works.

### Phase 20 exit criteria

-   Production domain live.
-   HTTPS valid.
-   Real order flow tested end-to-end.
-   Shabir can operate Studio without developer help.

------------------------------------------------------------------------

# 23. Phase 21 - Handover

**Goal:** make the site usable after the developer walks away.

Create a short Studio guide for Shabir:

-   how to log in;
-   how to add a product;
-   how to reorder photos;
-   why the first photo matters;
-   how to publish/unpublish;
-   how to view an order;
-   how to change status;
-   how to message a customer;
-   what not to put in product descriptions;
-   how to report a problem.

Also document developer operations:

-   local setup;
-   required environment variables;
-   Supabase project setup;
-   schema/migration process;
-   deployment process;
-   domain/DNS;
-   image-storage structure;
-   backup considerations.

------------------------------------------------------------------------

# 24. Post-launch validation

The site is not finished merely because deployment produced a green
checkmark.

During the first real orders, observe:

-   Where customers abandon the order form.
-   Which measurement hints still trigger WhatsApp questions.
-   Whether customers understand shipping is included.
-   Whether customers understand deposit/remainder timing.
-   Whether Shabir actually uses Studio orders or falls back entirely to
    WhatsApp.
-   Whether the generated WhatsApp summary is easy for Shabir to
    process.
-   Which products receive most clicks/orders.
-   Whether image payloads are reasonable on mobile.
-   Whether customers request multi-item ordering often enough to
    justify a cart later.

Changes after launch should respond to observed behavior, not
speculative feature hunger.

------------------------------------------------------------------------

# 25. Deferred feature backlog

These features require a business decision or demonstrated need before
implementation.

## 25.1 Custom design-from-photo

**Blocked by:** confirmation from Shabir.

If approved:

-   add entry path;
-   image upload/reference photo;
-   description/notes;
-   quote-request state;
-   separate from fixed-price product order if price is not
    predetermined.

## 25.2 Card payments

**Blocked by:** legal/payment structure involving uncle Nazir/UK
operation.

Do not start Stripe integration until:

-   merchant/legal entity decided;
-   bank ownership decided;
-   refund/payment process decided;
-   supported country/entity confirmed.

## 25.3 Cart / multi-item orders

Add only if real customers repeatedly need it.

This would materially change:

-   order model;
-   WhatsApp summary;
-   payment assumptions;
-   admin order view;
-   pricing model.

Treat it as a separate version, not a checkbox.

## 25.4 Customer accounts

No current justification.

Reconsider only if customers need:

-   order tracking;
-   saved measurements;
-   repeat ordering;
-   payment history.

## 25.5 Analytics

Basic privacy-respecting traffic measurement can be considered after
launch if Shabir will actually use the information.

Do not build an admin analytics dashboard by default.

------------------------------------------------------------------------

# 26. Definition of done

Saffi Boutique v1 is complete when all of the following are true:

### Customer-facing

-   [ ] Home page uses real flagship imagery and confirmed trust facts.
-   [ ] Collection contains all published products and real category
    filters.
-   [ ] Product pages contain correct price, shipping, fabric,
    production time, images, sizes, and customisation.
-   [ ] WhatsApp pre-order questions work from product pages.
-   [ ] Standard-size ordering works.
-   [ ] Custom-measurement ordering works using Shabir's confirmed
    fields.
-   [ ] cm/inch handling works.
-   [ ] Review step shows the complete order.
-   [ ] Submission generates a unique `AF-YYMM-NNNN` reference.
-   [ ] Submission is persisted before WhatsApp handoff.
-   [ ] WhatsApp receives a clean order summary.
-   [ ] How It Works reflects Shabir's real policies.
-   [ ] About page contains authentic maker information.
-   [ ] Public site is mobile-first and usable at 320px width.
-   [ ] Product sharing metadata is correct.

### Studio

-   [ ] `/studio` requires authentication.
-   [ ] Shabir can add/edit a product.
-   [ ] Shabir can upload/reorder/delete product images.
-   [ ] First image controls collection thumbnail.
-   [ ] Shabir can draft/publish/unpublish.
-   [ ] Shabir can view every submitted order.
-   [ ] Shabir can search an order by reference.
-   [ ] Shabir can change status between new/in production/shipped.
-   [ ] Shabir can open WhatsApp from an order.

### Technical

-   [ ] Supabase RLS protects private data.
-   [ ] Service credentials are server-only.
-   [ ] Product images are compressed/optimized.
-   [ ] Draft products are not publicly accessible/indexed.
-   [ ] Studio is excluded from search indexing.
-   [ ] Order data is validated server-side.
-   [ ] Core unit/integration/E2E tests pass.
-   [ ] Production error states are usable.
-   [ ] Production deployment works on real Android and iPhone browsers.
-   [ ] README and Shabir handover instructions exist.

------------------------------------------------------------------------

# 27. Recommended build order summary

Build in this order:

1.  Resolve business unknowns and collect real product data.
2.  Bootstrap Next.js and establish the design system.
3.  Create Supabase schema, Storage, Auth foundation, and RLS.
4.  Implement repositories/data access.
5.  Build public product card/catalogue primitives.
6.  Build Home.
7.  Build Collection.
8.  Build Product Detail.
9.  Define order form types, measurement configuration, and validation.
10. Build the three-step Order Form.
11. Implement order persistence, reference generation, and WhatsApp
    handoff.
12. Build How It Works.
13. Build About.
14. Protect `/studio` with Supabase Auth.
15. Build Studio dashboard and product CRUD.
16. Build Studio image upload/reordering/compression.
17. Build Studio orders and status management.
18. Add SEO/social metadata.
19. Run performance, security, accessibility, and privacy passes.
20. Add automated tests and perform full manual E2E testing.
21. Deploy production Supabase + hosting + domain.
22. Test the complete flow from a real phone on mobile data.
23. Hand over Studio usage to Shabir.
24. Observe real customer behavior before adding anything from the
    deferred backlog.

------------------------------------------------------------------------

# 28. Guiding rule for implementation decisions

When deciding whether to add something, ask:

> Does this make the existing TikTok -\> product -\> structured order
> -\> WhatsApp -\> deposit -\> production -\> delivery journey clearer,
> faster, safer, or easier for Shabir to manage?

If the answer is no, it probably does not belong in v1.

The finished site should feel smaller and more intentional than a
generic e-commerce template. That restraint is part of the product, not
missing functionality.
