# Studio sign-in setup

The assigned account is `numanraza259@gmail.com`. Database assignment is complete.
The user confirmed successful real-account sign-in and sign-out. The instructions
below are retained for setup and recovery; there is no need to repeat them now.

## Local setup

1. In Supabase Authentication > URL Configuration, add
   `http://localhost:3000/auth/callback` to the allowed Redirect URLs.
2. Ensure `.env.local` has `NEXT_PUBLIC_SITE_URL=http://localhost:3000`.
   Keep `STUDIO_ADMIN_USER_ID` set to the assigned account UUID.
3. Run `pnpm dev`, then open `http://localhost:3000/studio/login`.
4. Expand **Set up or reset your password**, enter the assigned email and click
   **Send password link**. This sends email only when you submit the form.
5. Open the email link in the same browser, set a password of at least 12
   characters and save it. Check spam if the email does not arrive.
6. Sign out, then sign in with the new password. Confirm `/studio` opens.

The flow uses Supabase's default recovery email template and PKCE code exchange.
Custom templates must preserve the Supabase confirmation URL. A link opened in
another browser or after expiry cannot complete the exchange; request a new one.
Email delivery and initial verification still need testing with the real mailbox.
If the account remains unverified, complete its Supabase email verification before
sign-in; do not bypass the verification check in code.

For deployment, configure the real HTTPS site URL and exact callback allowlist
entry, and configure reliable Auth email delivery.

## Access and remaining checks

Studio validates the user with Supabase on the server and checks the configured
account UUID plus email verification on every protected page/action. Database
RLS remains the independent authority for catalogue/order access. Keep the local
UUID and database allowlist synchronized during any future account transfer.
Session refresh applies to Studio/Auth routes; private responses are not cached.
Studio has no public navigation link and is excluded from indexing.

Automated tests cover anonymous, expired, wrong-account and unverified access.
Real-account sign-in and sign-out are confirmed by the user. Mailbox recovery
and session expiry still need dedicated end-to-end verification. Product editing is available at `/studio/products`; photo management and order enquiries are also available in Studio.

Implementation references: [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client),
[password authentication](https://supabase.com/docs/guides/auth/passwords).
