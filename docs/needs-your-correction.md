# Business details and remaining client input

## Applied from your answers

| Detail        | Current website setting                   | Status                                              |
| ------------- | ----------------------------------------- | --------------------------------------------------- |
| Brand         | Saffi Boutique                            | Confirmed                                           |
| WhatsApp      | +92 325 992 68 07                         | Use for now                                         |
| Payment split | 50% of dress price upfront, 50% remaining | Provisional, as requested                           |
| Delivery area | European countries and the USA            | Confirmed scope; exact countries/exclusions pending |
| Production    | 2-3 weeks; delivery time additional       | Confirmed                                           |

The second payment's due date is not assumed. Shipping costs are described as
confirmed on WhatsApp until the client says whether shipping is included.
The preview no longer claims worldwide or included shipping.

## Ask the client

Use [the client question list](client-questions.md). It covers payment timing,
shipping costs/countries, production start, product details, sizing,
customisation, aftercare, maker details, social links, domain and Studio email.
You do not need to ask the client technical database implementation questions.

## Photo mapping completed

Dress1 is the home hero. Dress2 through dress15 form the collection. Each .0 photo is the cover, followed by .1, .2, and so on. All 70 photos are connected.

See [dress names and mapping](dress-catalogue.md). The names are suggestions based on the photos. Materials are marked unconfirmed; temporary prices were approved for publication. Actual sizing is blank until the client confirms it.

| Folder  | Suggested name         | Sample USD price (confirm) |
| ------- | ---------------------- | -------------------------- |
| dress1  | Turquoise Royal Dress  | 180                        |
| dress2  | Emerald Mosaic Dress   | 165                        |
| dress3  | Olive Rose Dress       | 195                        |
| dress4  | Ruby Garden Dress      | 172                        |
| dress5  | Fuchsia Gold Dress     | 188                        |
| dress6  | Burgundy Mosaic Dress  | 178                        |
| dress7  | Teal Mosaic Dress      | 185                        |
| dress8  | Plum Mosaic Dress      | 160                        |
| dress9  | Sky Blue Scarlet Dress | 200                        |
| dress10 | Forest Scarlet Dress   | 155                        |
| dress11 | Ruby Celebration Dress | 168                        |
| dress12 | Marigold Scarlet Dress | 162                        |
| dress13 | Lilac Mint Dress       | 176                        |
| dress14 | Midnight Saffron Dress | 198                        |
| dress15 | Sapphire Fuchsia Dress | 170                        |

## Implementation notes

- Current details are centralized in lib/site.ts.
- Enquiry persistence is implemented. Dresses without confirmed sizing currently use direct WhatsApp enquiry.
- The old Vite source is retained as historical reference; current settings apply
  to the active Next.js app.
- Supabase, hosting and backup setup remain developer tasks. Account ownership and
  business retention expectations will be confirmed separately.
