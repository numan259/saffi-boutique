# Managing the dresses

Open `/studio`, sign in and select **Manage products**.

All 15 imported dresses are now published at temporary prices, with the original 70 photos.
Dress1 remains the home feature. Each .0 photo is first in its gallery.
Temporary prices were authorized by the user. Fabrics, sizes and customisations
still await client confirmation.

Choose **Edit product** to review photos and edit the name, slug, price, category,
fabric, descriptions, sizes, customisations and production days. Save changes
preserves the existing draft/published state. Errors retain the entered fields.
If another session changes the product, reload before saving to avoid overwriting it.

Use **Add a dress** to create a draft. The slug is initially generated from its
name. Existing slugs remain stable; changing a published slug requires acknowledging
that the URL changes. Duplicate slugs are rejected.

Publishing requires a confirmed price, fabric, description, at least one photo, and approval to display the details. Products without sizing
options use a WhatsApp enquiry until sizing is configured. Unpublish returns a
product to draft. All 15 imported dresses have now been published at the temporary prices, as authorized by the user.

The public website now reads published Supabase products. Saved price and detail
changes appear on the next page load. Unpublishing hides the product. Current
prices are labelled temporary; they can be edited anytime.
Photo upload is available when creating a dress and in the edit gallery. Choose
up to 10 JPEG/PNG/WebP photos (16 MB combined), then save the new draft or click
Upload photos on an existing dress. Images are resized and converted to WebP.
The first uploaded photo is the cover; later uploads append to the gallery.
Photo previews appear before upload. Existing-dress uploads show network progress
followed by a processing/saving message. Drag photos or use Earlier/Later buttons,
then click Save photo order. The first image becomes the public collection thumbnail.
Delete asks for confirmation. Unpublish a dress before removing its final photo.
If file cleanup fails after the gallery record is removed, use Retry storage cleanup
before leaving the page. Avoid editing one gallery in multiple tabs simultaneously.
Order enquiries are available at `/studio/orders`.
Authenticated editing and mobile layout still need browser QA.

## Repeating the import

Dry run: `node --env-file=.env.local scripts/import-catalogue.mjs`

Apply: `node --env-file=.env.local scripts/import-catalogue.mjs --apply`

The importer validates all source files before writing, creates missing drafts,
and uploads content-addressed WebP objects into the private bucket. Existing product
fields and image positions are preserved; published products are skipped. It can
resume after an interruption. It does not reset edits, remove records, or publish.
Run only one import process at a time. Credentials are read from the ignored env file.

## Gallery database upgrade

Run `supabase/gallery-hardening.sql` in a new SQL Editor query to enable transactional reordering/deletion and cleanup jobs that survive refresh. Do not rerun setup.sql. Existing controls use the older fallback until this upgrade is applied; avoid concurrent gallery editing meanwhile. Local import assets live in `assets/preview/images/dresses` and are not publicly served.
