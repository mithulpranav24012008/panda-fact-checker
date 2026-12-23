import type { ReactNode } from "react";
import type { UiLang } from "@/lib/ui-text";
import { LangProvider, PageHeading, ShellFooter, ShellHeader } from "./ui-lang";

/**
 * Header, content and footer for every signed-in page. `lang` is the teacher's saved language:
 * the menu, heading and footer are shown in it.
 */
export function PageShell({
  teacher,
  title,
  titleHi,
  intro,
  introHi,
  lang = "en",
  children,
}: {
  teacher?: string | null;
  title: string;
  /** Hindi title and intro, shown when the teacher's language is Hindi (Tamil comes from src/lib/ta-strings.ts). */
  titleHi?: string;
  intro?: ReactNode;
  introHi?: string;
  lang?: UiLang;
  children: ReactNode;
}) {
  return (
    <LangProvider initial={lang}>
      <div className="flex min-h-full flex-col">
        <header className="z-20 bg-surface/70 backdrop-blur-md print:hidden sm:sticky sm:top-0">
          <ShellHeader teacher={teacher} />
        </header>
        <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
          <PageHeading title={title} titleHi={titleHi} intro={intro} introHi={introHi} />
          {children}
        </main>
        <ShellFooter />
      </div>
    </LangProvider>
  );
}
