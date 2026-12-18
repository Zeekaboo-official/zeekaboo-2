"use client";
// Shown when a page could not be drawn (for example the database did not answer). The visitor can try again.
import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/primitives";

export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset(): void }) {
  useEffect(() => { console.error("Page could not be loaded:", error); }, [error]);
  return (
    <section className="container-page py-24 text-center" role="alert">
      <h1 className="text-4xl">This page could not be loaded</h1>
      <p className="mx-auto mt-4 max-w-md text-[15px] text-ink-3">Sorry, something went wrong on our side. Please try again in a moment.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3"><Button onClick={() => reset()}>Try again</Button><ButtonLink href="/" variant="secondary">Back to home</ButtonLink></div>
      {error.digest && <p className="mt-6 text-xs text-ink-3">Error reference: {error.digest}</p>}
    </section>
  );
}
