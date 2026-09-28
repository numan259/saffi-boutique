# Studio guide

## Sign in

Open `/studio/login` and use the assigned account. See [login setup](studio-login.md) for recovery. Never share passwords or server keys. Sign out when finished on a shared computer.

## Dresses and photos

Open Products to create or edit a dress. Confirm the name, USD price, material, description, actual sizes and allowed customisations. Prices can change later; saved enquiries retain their original price.

Choose photos and save/upload. The first photo is the cover. Drag photos or use Earlier/Later, then save the order. Delete only photos you intend to remove; the final photo of a published dress cannot be removed. If cleanup fails, retry the cleanup action. After the gallery database upgrade, pending cleanup also survives a refresh.

Use published status to control public visibility. Drafts are hidden. Check the public product page after saving. Keep dress1 as the home feature unless intentionally replacing it; collection visibility is separate. Temporary prices remain labelled on the site until launch content is approved.

Only enter sizes and custom options the client actually offers. Without sizing, the dress uses direct WhatsApp enquiry. With valid sizing, customers can submit the saved enquiry form. Do not enable custom measurements before the client approves the measurement requirements.

## Orders and payments

Studio home shows how many paid orders are ready to start, and a red box if a
payment needs attention. Open **Orders** to search by reference or filter by
payment ("Not paid yet", "Paid", "Refunded"...) and progress (New, In production,
Shipped, Cancelled).

Each order shows two separate things:

- **Payment**, set only by Stripe: *Not paid yet* means the customer has not
  finished paying. Do not start work. *Paid* means the money is confirmed.
  *Enquiry* means an older WhatsApp enquiry with no online payment.
- **Progress**, which you set: New → In production → Shipped, or Cancelled.
  The system refuses In production or Shipped until the order is paid.

The order page also shows the measurements, the delivery address the customer
entered on Stripe, every payment attempt, and a history of status changes.

- **Refund:** press *Open in Stripe* and refund there. The order updates by itself.
- **Order looks unpaid but the customer says they paid:** press *Check payment
  with Stripe*.
- **Red alert "charged twice":** refund the extra payment in Stripe, then press
  *Mark as handled*.
- **Dispute:** answer it in the Stripe Dashboard before its deadline.
- **Contact:** use *Message customer on WhatsApp* (or email) and quote the reference.

Older enquiries (before online payment) keep the old process: agree payment
with the customer yourself before starting production.

## Acceptance checks before launch

- Sign in and out on the deployed domain; verify a signed-out visitor cannot access Studio or orders.
- Add a draft dress with photos, edit its price, reorder/change the cover, delete a photo and confirm drafts stay hidden.
- Publish a reviewed dress and check it on the public collection/product page; then restore its intended visibility.
- On Android and iPhone, check navigation, gallery swipes, image layout, WhatsApp links and the keyboard/form experience.
- With an approved test dress, complete standard/custom fit flows, pay with a Stripe test card and verify payment, address and status in Studio (see [payments](payments.md)).
- Retry a submission after a network interruption and verify the same reference; never use a real customer's details for tests.
- Work through [launch-todo.md](launch-todo.md).

See [client questions](client-questions.md) and [deployment checklist](deployment.md). Database setup is already applied; do not rerun setup.sql.

## Descriptions and reporting problems

Describe only confirmed dress details. Do not put customer measurements, private contact details, passwords, API keys or payment credentials in descriptions. Avoid unsupported claims about materials, delivery dates or refunds.

To report a problem, record the page/action, time, visible error and enquiry reference if relevant. Share a screenshot only after hiding personal information. Never send environment files, passwords or customer measurement sheets in a general issue report.
