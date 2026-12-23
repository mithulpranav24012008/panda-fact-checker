import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentTeacher } from "@/lib/auth/current";
import { SignInCard } from "@/components/sign-in-card";
import { ThemeToggle } from "@/components/theme-toggle";
import { SiteFooter } from "@/components/site-footer";
import { BrandMark } from "@/components/site-nav";

export const metadata: Metadata = {
  title: "Sign in · Panda Fact Checker",
};

/** Reads the session cookie before rendering (to redirect signed-out visitors), so this route renders per request. */
export const instant = false;

export default async function SignInPage() {
  if (await currentTeacher()) redirect("/");
  return (
    <>
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <BrandMark />
        <ThemeToggle />
      </header>
      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_28rem] lg:py-16">
        <section>
          <span className="chip text-sm text-ink">For teachers</span>
          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.12] sm:text-5xl lg:text-6xl">
            Is that AI answer
            <br />
            <span className="text-gradient">right by the</span>
            <br />
            NCERT book?
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            Paste an answer from ChatGPT, Gemini or any AI tool. Each claim is checked against the CBSE Class 10 and 12 NCERT
            textbooks: supported, contradicted or can&apos;t be verified, with the page that decides it. Wrong sums and made-up
            chapter references are caught too, and you get a corrected answer.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="What it covers">
            <li className="chip">CBSE Class 10 &amp; 12</li>
            <li className="chip chip-green">Claim-by-claim evidence</li>
            <li className="chip chip-gold">Human review for unsure claims</li>
          </ul>
        </section>
        <div className="flex flex-col gap-4">
          <SignInCard />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
