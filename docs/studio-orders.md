# Enquiries and order management

Open `/studio/orders` (or **View order enquiries** from Studio).
The newest enquiries appear first. Search by reference or filter by status.
Open a reference to see the original dress price, contact information, sizes,
measurements, customisations and notes. Use **Message customer on WhatsApp**
to open a conversation; the website does not send the message automatically.

Set an enquiry to **New**, **In production** or **Shipped**, then save.
Only status is editable; the submitted price and customer details remain intact.
If another session changes the record first, reload and retry the update.

## Customer submission

Products with configured sizes or custom sizing expose the three-step form.
The server rechecks publication, current price and allowed options before saving.
The database allocates the reference. A saved confirmation includes a WhatsApp
link and a plain-text summary that can be copied if WhatsApp cannot open.
This is an enquiry, not payment or acceptance of an order.

Retries from the same unchanged form return the original reference and stored
summary, including the original price even if the dress price changes afterward.
Editing the form starts a new submission key. Reloading clears in-memory details
and the retry key; keep the reference after a successful submission.

The current imported dresses still have no confirmed sizes. They continue to
offer a direct WhatsApp enquiry until sizes or custom sizing are configured in
Studio. Do not invent size charts or measurement instructions to enable the form.

## Verification and launch follow-up

Live HTTP testing verified an enquiry insert, retry after a price change, exactly
one saved row, unchanged summary/reference, and denied anonymous order access.
Temporary test records were removed; the consumed reference is not reused.
Local PostgreSQL tests verify admin-only status updates and protected order facts.
Real signed-in browser status editing and phone QA remain pending.

The endpoint bounds request size and has a per-process request limiter. Before
deployment, configure a shared edge limiter and trusted proxy IP handling; the
local limiter alone does not provide distributed abuse protection. No customer
data or credentials are deliberately logged or stored in browser local storage.
