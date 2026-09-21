import { signIn, requestPassword, signOut } from "../actions";
import { SubmitButton } from "@/components/studio/submit-button";

const messages: Record<string, string> = {
  invalid:
    "Unable to sign in. Check your email and password and ensure your email is verified.",
  denied:
    "This account does not have Studio access. Sign out to use the assigned account.",
  sent: "If this email is registered, a password setup link has been requested. Open it in this same browser.",
  retry:
    "The request could not be completed. Please wait a moment and try again.",
  expired:
    "This link is invalid or expired, or was opened in a different browser. Request a new link below.",
  signout: "Sign-out could not be completed. Please try again.",
};
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  const { message } = await searchParams;
  return (
    <>
      <h1 className="text-3xl">Saffi Boutique Studio</h1>
      <p>Sign in to manage your boutique.</p>
      {message && messages[message] && <p role="status">{messages[message]}</p>}
      <form action={signIn} className="space-y-4">
        <label className="block">
          Email
          <input
            className="block w-full border p-3"
            name="email"
            type="email"
            autoComplete="username"
            required
            maxLength={254}
          />
        </label>
        <label className="block">
          Password
          <input
            className="block w-full border p-3"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={256}
          />
        </label>
        <SubmitButton>Sign in</SubmitButton>
      </form>
      <details>
        <summary className="cursor-pointer">
          Set up or reset your password
        </summary>
        <form action={requestPassword} className="space-y-4 mt-4">
          <p>Enter your registered email to request a password setup link.</p>
          <label className="block">
            Email
            <input
              className="block w-full border p-3"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
            />
          </label>
          <SubmitButton>Send password link</SubmitButton>
        </form>
      </details>
      {(message === "denied" || message === "signout") && (
        <form action={signOut}>
          <SubmitButton>Sign out</SubmitButton>
        </form>
      )}
    </>
  );
}
