"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { retryPhotoCleanup } from "@/app/studio/products/gallery-actions";
export function CleanupQueue({ paths }: { paths: string[] }) {
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  if (!paths.length) return null;
  return (
    <aside className="border p-4 space-y-3">
      <p>
        {paths.length} removed photo file(s) are waiting for storage cleanup.
      </p>
      <p role="status">{message}</p>
      {paths.map((path, index) => (
        <button
          key={path}
          className="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const result = await retryPhotoCleanup(path);
              setMessage(result.error || result.success || "");
              router.refresh();
            })
          }
        >
          Retry cleanup {index + 1}
        </button>
      ))}
    </aside>
  );
}
