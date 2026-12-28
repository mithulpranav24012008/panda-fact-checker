"use client";

import { pick, type UiLang } from "@/lib/ui-text";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { PandaMark } from "./panda-mark";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  { href: "/", label: "Fact check", hi: "तथ्य जाँच" },
  { href: "/review", label: "Review", hi: "समीक्षा" },
  { href: "/syllabus", label: "Textbooks", hi: "पाठ्यपुस्तकें" },
  { href: "/about", label: "About", hi: "परिचय" },
  { href: "/settings", label: "Settings", hi: "सेटिंग्स" },
];

/** Main navigation, the signed-in teacher's name and sign-out. */
export function SiteNav({ teacher, lang = "en" }: { teacher?: string | null; lang?: UiLang }) {
  const path = usePathname();
  const router = useRouter();
  const signOut = async () => {
    await fetch("/api/auth/sign-out", { method: "POST" });
    router.replace("/sign-in");
    router.refresh();
  };
  return (
    <>
      <nav aria-label={pick(lang, "Menu", "मेनू")} className="order-2 -mx-1 flex w-full items-center justify-between gap-0.5 overflow-x-auto text-[13px] lg:order-1 lg:mx-0 lg:ml-auto lg:w-auto lg:gap-1 lg:text-sm">
        {LINKS.map((l) => {
          const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={`whitespace-nowrap rounded-pill px-2 py-1.5 font-semibold no-underline transition-colors lg:px-3 ${active ? "bg-brand-tint text-brand" : "text-muted hover:text-ink"}`}
            >
              {pick(lang, l.label, l.hi)}
            </Link>
          );
        })}
      </nav>
      <div className="order-1 ml-auto flex items-center gap-1 text-sm lg:order-2 lg:ml-0">
        {teacher && (
          <>
            <span className="hidden max-w-[10rem] truncate border-l border-line pl-3 text-muted lg:inline" title={teacher}>{teacher}</span>
            <button type="button" onClick={signOut} className="whitespace-nowrap rounded-pill px-2 py-1.5 font-bold text-ink lg:px-3 hover:bg-brand-tint">
              {pick(lang, "Sign out", "साइन आउट")}
            </button>
          </>
        )}
        <ThemeToggle lang={lang} />
      </div>
    </>
  );
}

export function BrandMark({ lang = "en" }: { lang?: UiLang }) {
  return (
    <Link href="/" className="group flex items-center gap-2.5 no-underline">
      <PandaMark className="h-11 w-11 shrink-0" />
      <span>
        <span className="block font-display text-base font-extrabold leading-tight tracking-tight text-ink">Panda Fact Checker</span>
        <span className="hidden text-xs text-muted sm:block">{pick(lang, "For teachers · CBSE Class 10 & 12", "शिक्षकों के लिए · CBSE कक्षा 10 और 12")}</span>
      </span>
    </Link>
  );
}
