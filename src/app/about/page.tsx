import type { Metadata } from "next";
import Link from "next/link";
import { currentTeacher } from "@/lib/auth/current";
import { PageShell } from "@/components/page-shell";
import { teacherLang } from "@/lib/profile";

export const metadata: Metadata = { title: "About · Panda Fact Checker" };

type Text = { en: string; hi: string; ta: string };

const STEPS: { title: Text; body: Text }[] = [
  {
    title: { en: "Split into claims", hi: "दावों में बाँटना", ta: "கூற்றுகளாகப் பிரித்தல்" },
    body: {
      en: "The answer is broken into single facts, so one wrong word cannot hide in a long paragraph.",
      hi: "उत्तर को एक-एक तथ्य में बाँटा जाता है, ताकि लंबे पैराग्राफ़ में एक गलत शब्द छिप न सके।",
      ta: "பதில் தனித்தனி உண்மைகளாகப் பிரிக்கப்படுகிறது; நீண்ட பத்தியில் ஒரு தவறான சொல் மறைய முடியாது.",
    },
  },
  {
    title: { en: "Find the page", hi: "पृष्ठ खोजना", ta: "பக்கத்தைக் கண்டறிதல்" },
    body: {
      en: "Each claim is looked up in 18,976 passages from the CBSE Class 10 and 12 books, by keyword and by meaning.",
      hi: "हर दावा CBSE कक्षा 10 और 12 की पुस्तकों के 18,976 अंशों में खोजा जाता है, शब्दों से भी और अर्थ से भी।",
      ta: "ஒவ்வொரு கூற்றும் CBSE 10, 12-ஆம் வகுப்புப் புத்தகங்களின் 18,976 பகுதிகளில் சொல்லாலும் பொருளாலும் தேடப்படுகிறது.",
    },
  },
  {
    title: { en: "Judge each claim", hi: "हर दावे पर निर्णय", ta: "ஒவ்வொரு கூற்றையும் மதிப்பிடுதல்" },
    body: {
      en: "Supported, contradicted or can't verify, with how sure the checker is. It is told not to use its own knowledge.",
      hi: "समर्थित, विरोधाभासी या जाँच नहीं हो सकी, और जाँचकर्ता कितना निश्चित है। उसे अपना ज्ञान इस्तेमाल न करने को कहा गया है।",
      ta: "ஆதரிக்கப்பட்டது, முரண்படுகிறது அல்லது சரிபார்க்க முடியவில்லை; எவ்வளவு உறுதி என்பதும் காட்டப்படும். தன் சொந்த அறிவைப் பயன்படுத்தக் கூடாது என்று அதற்குச் சொல்லப்பட்டுள்ளது.",
    },
  },
  {
    title: { en: "Check sums and references", hi: "गणना और संदर्भ जाँचना", ta: "கணக்குகளையும் மேற்கோள்களையும் சரிபார்த்தல்" },
    body: {
      en: "Sums are worked out again, and chapters, examples and figures are looked up in the books. This part uses no AI.",
      hi: "गणनाएँ दोबारा की जाती हैं, और अध्याय, उदाहरण व चित्र पुस्तकों में देखे जाते हैं। इस हिस्से में AI नहीं है।",
      ta: "கணக்குகள் மீண்டும் செய்யப்படுகின்றன; அத்தியாயங்கள், எடுத்துக்காட்டுகள், படங்கள் புத்தகங்களில் தேடப்படுகின்றன. இந்தப் பகுதியில் AI இல்லை.",
    },
  },
  {
    title: { en: "Correct the answer", hi: "उत्तर सुधारना", ta: "பதிலைத் திருத்துதல்" },
    body: {
      en: "Mistakes are fixed, made-up references are taken out, and each fact is linked to its page.",
      hi: "गलतियाँ सुधारी जाती हैं, गढ़े हुए संदर्भ हटाए जाते हैं, और हर तथ्य अपने पृष्ठ से जोड़ा जाता है।",
      ta: "தவறுகள் திருத்தப்படுகின்றன, புனையப்பட்ட மேற்கோள்கள் நீக்கப்படுகின்றன, ஒவ்வொரு உண்மையும் அதன் பக்கத்துடன் இணைக்கப்படுகிறது.",
    },
  },
  {
    title: { en: "Ask you when unsure", hi: "शंका हो तो आपसे पूछना", ta: "உறுதியில்லை என்றால் உங்களிடம் கேட்டல்" },
    body: {
      en: "Claims the books do not settle, or verdicts under 60% sure, wait on the Review page for you.",
      hi: "जिन दावों का निर्णय पुस्तकों से नहीं होता, या जो 60% से कम निश्चित हैं, वे समीक्षा पृष्ठ पर आपकी प्रतीक्षा करते हैं।",
      ta: "புத்தகங்களால் தீர்மானிக்க முடியாத கூற்றுகளும் 60%-க்குக் குறைவான உறுதியுள்ள முடிவுகளும் மீளாய்வுப் பக்கத்தில் உங்களுக்காகக் காத்திருக்கும்.",
    },
  },
];

const LIMITS: Text[] = [
  {
    en: "It only knows the books indexed here. A true fact that is not in them is marked “can't verify”.",
    hi: "यह केवल यहाँ शामिल पुस्तकों को जानता है। जो सही तथ्य उनमें नहीं है, उस पर “जाँच नहीं हो सकी” लिखा आता है।",
    ta: "இங்குள்ள புத்தகங்களை மட்டுமே இது அறியும். அவற்றில் இல்லாத சரியான உண்மை “சரிபார்க்க முடியவில்லை” எனக் குறிக்கப்படும்.",
  },
  {
    en: "How sure it is, is its own estimate. The Review page shows how often you agreed with it.",
    hi: "वह कितना निश्चित है, यह उसका अपना अनुमान है। समीक्षा पृष्ठ दिखाता है कि आप उससे कितनी बार सहमत हुए।",
    ta: "எவ்வளவு உறுதி என்பது அதன் சொந்த மதிப்பீடு. நீங்கள் எத்தனை முறை ஒப்புக்கொண்டீர்கள் என்பதை மீளாய்வுப் பக்கம் காட்டும்.",
  },
  {
    en: "Many Hindi pages were read from scans, so their text can have small errors.",
    hi: "कई हिन्दी पृष्ठ स्कैन से पढ़े गए हैं, इसलिए उनके पाठ में छोटी गलतियाँ हो सकती हैं।",
    ta: "பல இந்திப் பக்கங்கள் ஸ்கேனிலிருந்து படிக்கப்பட்டவை; எனவே சிறு பிழைகள் இருக்கலாம்.",
  },
  {
    en: "Answers you paste are sent to Google's Gemini to be checked. Do not paste personal details.",
    hi: "आपके चिपकाए उत्तर जाँच के लिए Google के Gemini को भेजे जाते हैं। निजी जानकारी न चिपकाएँ।",
    ta: "நீங்கள் ஒட்டும் பதில்கள் சரிபார்ப்பதற்காக Google-இன் Gemini-க்கு அனுப்பப்படும். தனிப்பட்ட விவரங்களை ஒட்ட வேண்டாம்.",
  },
];

export const instant = false;

export default async function AboutPage() {
  const teacher = await currentTeacher();
  const lang = teacher ? await teacherLang(teacher.id) : "en";
  const T = (x: Text) => x[lang];
  return (
    <PageShell
      lang={lang}
      teacher={teacher?.name}
      title="About"
      titleHi="परिचय"
      intro="Panda Fact Checker checks AI-generated answers about CBSE Class 10 and 12 content against the NCERT textbooks, claim by claim."
      introHi="पांडा फ़ैक्ट चेकर CBSE कक्षा 10 और 12 के बारे में AI के उत्तरों की NCERT पुस्तकों से दावा-दर-दावा जाँच करता है।"
    >
      <section className="rounded-card border border-card-border bg-card p-6 shadow-card">
        <h2 className="font-display text-xl font-bold">{T({ en: "How a check works", hi: "जाँच कैसे होती है", ta: "சரிபார்ப்பு எப்படி நடக்கிறது" })}</h2>
        <ol className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {STEPS.map((s, i) => (
            <li key={s.title.en} className="flex gap-3">
              <span className="w-5 shrink-0 font-display text-xl font-bold leading-6 text-brand">{i + 1}</span>
              <span>
                <span className="font-semibold text-ink">{T(s.title)}</span>
                <span className="mt-1 block text-sm text-muted">{T(s.body)}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
      <section className="rounded-card border border-card-border bg-card p-6 shadow-card">
        <h2 className="font-display text-xl font-bold">{T({ en: "How well it does", hi: "यह कितना सही है", ta: "இது எவ்வளவு சரியாகச் செய்கிறது" })}</h2>
        <p className="mt-2 text-muted">
          {T({
            en: "We tested it on 110 answers that were not used to improve it. It caught 63 of the 70 with a planted mistake, and wrongly flagged 2 of the 40 correct ones. It is weakest on swapped opposites, such as higher and lower: 6 of 10.",
            hi: "हमने इसे 110 ऐसे उत्तरों पर परखा जो इसे सुधारने में इस्तेमाल नहीं हुए थे। जान-बूझकर गलती डाले गए 70 में से 63 इसने पकड़े, और 40 सही उत्तरों में से 2 को गलत बताया। उलटे शब्दों (जैसे ज़्यादा और कम) में यह सबसे कमज़ोर है: 10 में से 6।",
            ta: "இதை மேம்படுத்தப் பயன்படுத்தாத 110 பதில்களில் சோதித்தோம். வேண்டுமென்றே தவறு சேர்த்த 70-இல் 63-ஐக் கண்டுபிடித்தது; சரியான 40-இல் 2-ஐத் தவறாகக் குறித்தது. எதிர்ச்சொற்கள் மாறும்போது (அதிகம், குறைவு போன்றவை) இது பலவீனமானது: 10-இல் 6.",
          })}
        </p>
      </section>
      <section className="rounded-card border border-card-border bg-card p-6 shadow-card">
        <h2 className="font-display text-xl font-bold">{T({ en: "Limits", hi: "सीमाएँ", ta: "வரம்புகள்" })}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
          {LIMITS.map((l) => (
            <li key={l.en}>{T(l)}</li>
          ))}
        </ul>
      </section>
      <p className="text-sm text-muted">
        {T({
          en: "Textbooks © NCERT. We keep the name you sign in with, your classes, subjects and language, and your review list, encrypted. Built by Team Render Nest for PS01 of the LearningPanda National AI Agents Hackathon 2026.",
          hi: "पाठ्यपुस्तकें © NCERT। हम आपका नाम, कक्षाएँ, विषय, भाषा और समीक्षा सूची एन्क्रिप्ट करके रखते हैं। LearningPanda National AI Agents Hackathon 2026 के PS01 के लिए Team Render Nest ने बनाया।",
          ta: "பாடநூல்கள் © NCERT. உங்கள் பெயர், வகுப்புகள், பாடங்கள், மொழி, மீளாய்வுப் பட்டியல் ஆகியவற்றை மறையாக்கம் செய்து வைத்திருக்கிறோம். LearningPanda National AI Agents Hackathon 2026-இன் PS01-க்காக Team Render Nest உருவாக்கியது.",
        })}{" "}
        <Link href="/" className="text-brand underline underline-offset-2 hover:decoration-2">
          {T({ en: "Check an answer", hi: "उत्तर जाँचें", ta: "ஒரு பதிலைச் சரிபார்க்கவும்" })}
        </Link>
      </p>
    </PageShell>
  );
}
