"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { pick, type UiLang } from "@/lib/ui-text";
import { BrandMark, SiteNav } from "./site-nav";
import { SiteFooter } from "./site-footer";

/**
 * The interface language of a page. It starts from the teacher's saved language; a form on the page can
 * change it, so the menu and heading follow.
 */
const Ctx = createContext<{ lang: UiLang; setLang: (l: UiLang) => void } | null>(null);

export function LangProvider({ initial, children }: { initial: UiLang; children: ReactNode }) {
  const [lang, setLang] = useState<UiLang>(initial);
  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>;
}

/** Null outside a page shell. */
export function usePageLang() {
  return useContext(Ctx);
}

export function ShellHeader({ teacher }: { teacher?: string | null }) {
  const lang = usePageLang()?.lang ?? "en";
  return (
    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-1 gap-y-2 px-4 py-3 sm:px-6">
      <BrandMark lang={lang} />
      <SiteNav teacher={teacher} lang={lang} />
    </div>
  );
}

export function ShellFooter() {
  return <SiteFooter lang={usePageLang()?.lang ?? "en"} />;
}

/** The page heading; plain-text titles and intros are shown in the page's language. */
export function PageHeading({ title, titleHi, intro, introHi }: { title: string; titleHi?: string; intro?: ReactNode; introHi?: string }) {
  const lang = usePageLang()?.lang ?? "en";
  return (
    <div>
      <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{pick(lang, title, titleHi ?? title)}</h1>
      {intro && <div className="mt-3 max-w-prose text-lg leading-relaxed text-muted">{typeof intro === "string" ? pick(lang, intro, introHi ?? intro) : intro}</div>}
    </div>
  );
}
