import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = { title: "Page not found · Panda Fact Checker" };

export default function NotFound() {
  return (
    <>
      <header className="mx-auto w-full max-w-7xl px-4 py-3 sm:px-6">
        <BrandMark />
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-4 px-4 py-16 sm:px-6">
        <h1 className="font-display text-4xl font-bold sm:text-5xl">This page isn&apos;t in the book.</h1>
        <p className="text-lg text-muted">The address may be mistyped, or the chapter may not exist.</p>
        <p className="mt-2 flex flex-wrap gap-3">
          <Link href="/" className="btn-primary rounded-pill px-6 py-3 font-bold no-underline">Check an answer</Link>
          <Link href="/syllabus" className="rounded-pill border border-line px-6 py-3 font-bold text-ink no-underline hover:border-brand">Browse the textbooks</Link>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
