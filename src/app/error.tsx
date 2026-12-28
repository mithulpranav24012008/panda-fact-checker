"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";

/** Shown when a page fails to load, in place of the browser's blank error screen. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  useEffect(() => console.error(error), [error]);
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-4 px-4 py-16 sm:px-6">
      <h1 className="font-display text-4xl font-bold">That page did not load.</h1>
      <p className="text-lg text-muted">It is usually a short hiccup. Nothing you saved is lost.</p>
      <p className="mt-2 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() =>
            startTransition(() => {
              router.refresh();
              reset();
            })
          }
          className="btn-primary rounded-pill px-6 py-3 font-bold"
        >
          Try again
        </button>
        <Link href="/" className="rounded-pill border border-line px-6 py-3 font-bold text-ink no-underline hover:border-brand">Back to Fact check</Link>
      </p>
    </main>
  );
}
