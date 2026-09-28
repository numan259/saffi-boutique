# Details needing your correction

Updated: 2026-09-19. Write answers in the final column, or send them in the chat.
Blank answers remain pending; they are not treated as approval.

## Launch-critical details

| Item                | Current state / why confirmation is needed                                                                                                | Your correction |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| Brand               | Plan says **Saffi Boutique**. Active Next.js branding now uses this consistently.                                                         |                 |
| WhatsApp            | Old `923001234567` was a placeholder and is not used by the new app. Need actual business number with country code.                       |                 |
| Deposit             | Amount/percentage and method unknown.                                                                                                     |                 |
| Remainder           | Old pages contradicted each other: on delivery vs before delivery. New preview says timing is confirmed before production.                |                 |
| Shipping            | Confirm worldwide inclusion, exclusions, duties wording, carrier and delivery estimates.                                                  |                 |
| Production time     | Preview records range from 14–22 days; home says 2–3 weeks. Confirm actual wording and when the clock starts.                             |                 |
| Fit/alterations     | Confirm real help, remake/alteration/refund practice. No return promise has been invented.                                                |                 |
| Standard sizes      | Existing S/M/L/XL chart is demonstration data. Confirm body versus garment measurements, ease and per-product sizes.                      |                 |
| Custom measurements | Preview requires bust, waist, hips, shoulder, sleeve, total length and height. Confirm required/optional fields and garment differences.  |                 |
| Customisation       | Confirm which products allow colour, sleeve, neckline, skirt/trouser/coat length and allowed choices.                                     |                 |
| Product records     | All 15 names, USD prices, descriptions, fabric claims and production days need checking against actual garments.                          |                 |
| Photo mapping       | Do not assume `dress1` matches the first JSON record. Assign each folder to its actual product and select its cover image.                |                 |
| Featured pieces     | Choose 3–4 products based on actual social performance. Current preview uses the first three records.                                     |                 |
| Maker story         | Confirm who makes the garments, workshop location and craft claims. An unattributed demo quotation was removed.                           |                 |
| Social links        | TikTok, Facebook, optional Instagram. No invented links.                                                                                  |                 |
| Domain              | Final domain and preferred www/non-www address.                                                                                           |                 |
| Studio/database     | Supabase project and Shabir's account identity are required for live integration. Put credentials in `.env.local`, not this file or chat. |                 |
| Business/privacy    | Confirm operating entity, customer contact and retention/backup expectations before launch pages are finalized.                           |                 |
| Photo commissions   | Yes/no/pending. Remains outside v1 until confirmed.                                                                                       |                 |

## Product review

Use the photo folder column to map the actual garment. Do not infer it from row order.

| Current preview product    | Current USD price | Correct name / price / fabric | Photo folder and cover |
| -------------------------- | ----------------- | ----------------------------- | ---------------------- |
| Emerald Embroidered Gown   | 180               |                               |                        |
| Saffron Mirror Kurta       | 165               |                               |                        |
| Indigo Velvet Jora         | 195               |                               |                        |
| Rose Garden Dress          | 172               |                               |                        |
| Cobalt Sequin Pair         | 188               |                               |                        |
| Plum Velvet Maxi           | 178               |                               |                        |
| Ivory Thread Coat          | 185               |                               |                        |
| Teal Brocade Frock         | 160               |                               |                        |
| Black & Gold Formal Set    | 200               |                               |                        |
| Coral Chiffon Layer        | 155               |                               |                        |
| Midnight Embroidered Kurta | 168               |                               |                        |
| Pistachio Eid Dress        | 162               |                               |                        |
| Rust Ikat Ensemble         | 176               |                               |                        |
| Violet Handwork Gown       | 198               |                               |                        |
| Sandstone Embroidered Set  | 170               |                               |                        |

Original source assets: 70 JPG files across `dress1`–`dress15`, about 155 MiB.
They are preserved outside `public/` and are not shipped to visitors.
After mapping is confirmed, generate optimized derivatives and retain originals.

## Decisions already implemented

- Next.js App Router as specified in the plan.
- No cart, card payments, customer login or speculative commerce features.
- Sample catalogue clearly marked as preview and excluded from indexing.
- No placeholder WhatsApp destination or fabricated order success.
- Form state is kept in memory only; refresh clears it. No persistent storage of measurements/contact data.
- Existing Vite files preserved for reference while the Next.js application becomes active.
