import type { Metadata } from "next";
import { Fredoka, Inter, Noto_Nastaliq_Urdu, Noto_Sans_Devanagari, Noto_Sans_Tamil } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
// LearningPanda's app screens (sign-in, dashboard) use Fredoka for headings and buttons.
const fredoka = Fredoka({ variable: "--font-fredoka", subsets: ["latin"], weight: ["500", "600", "700"] });
const devanagari = Noto_Sans_Devanagari({ variable: "--font-devanagari", subsets: ["devanagari"], weight: ["400", "500", "600", "700"] });
// Tamil content (written from the English NCERT pages; there is no Tamil edition).
// Urdu books and chapter titles (Nastaliq script).
const urdu = Noto_Nastaliq_Urdu({ variable: "--font-urdu", subsets: ["arabic"], weight: ["400", "700"], preload: false });
const tamil = Noto_Sans_Tamil({ variable: "--font-tamil", subsets: ["tamil"], weight: ["400", "500", "600", "700"], preload: false });

export const metadata: Metadata = {
  title: "Panda Fact Checker",
  description: "Fact-check AI-generated answers about CBSE Class 10 and 12 content against the NCERT textbooks: claim by claim, with evidence, confidence and corrections.",
};

/**
 * Applies the teacher's saved light/dark choice before the first paint, so the page never flashes the
 * wrong theme. With no saved choice, the device setting (prefers-color-scheme) decides.
 */
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("ptc-theme");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${fredoka.variable} ${devanagari.variable} ${tamil.variable} ${urdu.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
