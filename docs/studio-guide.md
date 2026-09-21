# Studio guide

## Sign in

Open `/studio/login` and use the assigned account. See [login setup](studio-login.md) for recovery. Never share passwords or server keys. Sign out when finished on a shared computer.

## Dresses and photos

Open Products to create or edit a dress. Confirm the name, USD price, material, description, actual sizes and allowed customisations. Prices can change later; saved enquiries retain their original price.

Choose photos and save/upload. The first photo is the cover. Drag photos or use Earlier/Later, then save the order. Delete only photos you intend to remove; the final photo of a published dress cannot be removed. If cleanup fails, retry the cleanup action. After the gallery database upgrade, pending cleanup also survives a refresh.

Use published status to control public visibility. Drafts are hidden. Check the public product page after saving. Keep dress1 as the home feature unless intentionally replacing it; collection visibility is separate. Temporary prices remain labelled on the site until launch content is approved.

Only enter sizes and custom options the client actually offers. Without sizing, the dress uses direct WhatsApp enquiry. With valid sizing, customers can submit the saved enquiry form. Do not enable custom measurements before the client approves the measurement requirements.

## Enquiries

Open Orders to search by reference or filter by status. Open an enquiry to see the original dress/price, selected fit, measurements and customer contact details. Use the WhatsApp link to review and send your message yourself. Change status to New, In production or Shipped as appropriate.

A saved enquiry is not proof of payment. Confirm the deposit and production agreement through your business process. The website does not collect payments or automatically send WhatsApp messages. Customers should retain their reference; refreshing the form clears its in-memory confirmation.

## Acceptance checks before launch

- Sign in and out on the deployed domain; verify a signed-out visitor cannot access Studio or orders.
- Add a draft dress with photos, edit its price, reorder/change the cover, delete a photo and confirm drafts stay hidden.
- Publish a reviewed dress and check it on the public collection/product page; then restore its intended visibility.
- On Android and iPhone, check navigation, gallery swipes, image layout, WhatsApp links and the keyboard/form experience.
- With an approved test dress, complete standard/custom fit flows, check validation, save an enquiry and verify its details/status in Studio.
- Retry a submission after a network interruption and verify the same reference; never use a real customer's details for tests.
- Confirm client prices, sizes, shipping/payment policies, privacy contact and retention expectations.

See [client questions](client-questions.md) and [deployment checklist](deployment.md). Database setup is already applied; do not rerun setup.sql.

## Descriptions and reporting problems

Describe only confirmed dress details. Do not put customer measurements, private contact details, passwords, API keys or payment credentials in descriptions. Avoid unsupported claims about materials, delivery dates or refunds.

To report a problem, record the page/action, time, visible error and enquiry reference if relevant. Share a screenshot only after hiding personal information. Never send environment files, passwords or customer measurement sheets in a general issue report.
