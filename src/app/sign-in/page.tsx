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
          <h1 className="max-w-2xl font-display text-4xl font-bold leading-[1.1] sm:text-5xl lg:text-6xl">Is that AI answer right by the NCERT book?</h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
            Paste an answer from ChatGPT, Gemini or any AI tool. Every claim is checked against the CBSE Class 10 and 12 textbooks, with the page that settles it. You get the mistakes marked and a corrected answer.
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element -- an animated SVG: the image optimiser would stop it */}
          <img src="/red-pen.svg" width={640} height={300} alt="A notebook page: “The SI unit of resistance is the volt”, with volt circled in red and corrected to ohm, and “Electric power is P = VI” ticked." className="mt-8 h-auto w-full max-w-xl" />
        </section>
        <div className="flex flex-col gap-4">
          <SignInCard />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
