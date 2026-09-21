import { requireStudioAdmin } from "@/lib/studio/auth";
import { updatePassword } from "../actions";
import { SubmitButton } from "@/components/studio/submit-button";

export default async function Password({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  await requireStudioAdmin();
  const { message } = await searchParams;
  return (
    <>
      <h1 className="text-3xl">Set your password</h1>
      <p>Use at least 12 characters.</p>
      {message && (
        <p role="alert">
          {message === "invalid"
            ? "Use 12–128 characters and make sure both passwords match."
            : "Unable to save. Try again, or request a fresh password link."}
        </p>
      )}
      <form action={updatePassword} className="space-y-4">
        <label className="block">
          New password
          <input
            className="block w-full border p-3"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
          />
        </label>
        <label className="block">
          Confirm password
          <input
            className="block w-full border p-3"
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
          />
        </label>
        <SubmitButton>Save password</SubmitButton>
      </form>
    </>
  );
}
