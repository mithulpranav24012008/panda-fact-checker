"""Find the book-back questions in every chapter and write data/processed/questions.jsonl.

A chapter's questions come from three places in its content.md:
  1. Exercise headings: "EXERCISE 2.1", "Exercises", "Intext Questions", "Understanding the Text",
     "अभ्यास", "प्रश्नावली", "Answer the following questions"… The block runs to the next section,
     activity or example heading.
  2. After a summary heading ("What you have learnt", "Summary", "सारांश"…): the summary paragraphs are
     skipped and the block starts at the first paragraph that looks like questions (Science books put
     their end-of-chapter exercises there with no heading of their own).
  3. In-text question boxes, marked "## ?" in Science books: the questions just before the marker.
Each block is split into numbered questions (1., 2., …; numbers must go up). Where the extracted text lost
the first numbers (e.g. it starts at "10."), the leading text is split at question marks / options.

The text is used to check example and exercise references (src/factcheck/citations.ts).

Usage: python3 -I scripts/ingest/questions.py
"""
import glob, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA_REPO = os.path.abspath(os.path.join(ROOT, os.environ.get("DATA_REPO_PATH", "../ncert-cbse-10-12")))
EXTRA = os.path.join(ROOT, "data", "extra-books")
OUT = os.path.join(ROOT, "data", "processed", "questions.jsonl")
BOOKS = os.path.join(ROOT, "data", "processed", "books.json")

EXERCISE_HEAD = re.compile(
    r"(?i)^(?:q?\s*[\divx]+[.)]?\s*)?("
    r"(?:miscellaneous\s+)?exercises?\b.*|intext\s+questions?|review\s+questions?|questions(?:\s+for\s+practice)?|"
    r"(?:long|short)\s+answer\s+questions|numerical\s+questions|multiple\s+choice\s+questions|"
    r"answer\s+the\s+following\s+questions?.*|understanding\s+the\s+(?:text|poem)|reading\s+with\s+insight|"
    r"thinking\s+about\s+(?:the\s+)?(?:text|poem|play|language)|talking\s+about\s+the\s+text|"
    r"read\s+the\s+passage.*answer\s+the\s+questions.*|"
    r".*अभ्यास.*|प्रश्नावली.*|.*के\s+लिए\s+प्रश्न|नीचे\s+दिए\s+गए\s+प्रश्नों.*|प्रश्न\s*[-–]?\s*अभ्यास"
    r")\s*$"
)
SUMMARY_HEAD = re.compile(r"(?i)^(what\s+you\s+have\s+learnt|summary|सारांश|आपने\s+क्या\s+सीखा|points\s+to\s+ponder)\s*$")
STOP_HEAD = re.compile(r"(?i)^(\d+(\.\d+)+\s+\S|activity\b|example\b|chapter\b|unit\b|appendix\b|answers?\b|glossary\b|keywords?\b|projects?\b|\d+\s+[A-Z])")
PAGE = re.compile(r"<!--\s*page\s+(\d+)\s*-->")
# Markers that appear inside the running text (no heading) in many English and Hindi books.
INLINE = re.compile(
    r"(EXERCISE\s+\d+(?:\.\d+)?|Exercise\s+\d+\.\d+|Thinking about the (?:Text|Poem|Play|Language)|Understanding the (?:Text|Poem)|"
    r"Reading with Insight|Talking about the (?:Text|Poem)|प्रश्नावली\s*\d+(?:\.\d+)?|अभ्यास\s+(?:कविता|पाठ)\s+के\s+साथ|"
    r"प्रश्न[-–\s]?अभ्यास|पाठ\s+के\s+साथ|कविता\s+के\s+साथ)"
)
DEVANAGARI_DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")
NUM = re.compile(r"(?:(?<=\s)|^)(\d{1,2})[.)]\s+(?=\S)")


def clean(text):
    text = PAGE.sub(" ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def questionish(p):
    return bool(re.search(r"\?|\(a\)|\(i\)|^\s*1[.)]\s|(कीजिए|बताइए|लिखिए|समझाइए|दीजिए|कीजिये|लिखें|बताएँ)\s*[।.]?\s*$|^(why|how|what|explain|describe|define|state|write|find|calculate|show|prove|give|name|discuss|list|compare|distinguish)\b", p, re.I))


def split_numbered(block):
    """[(number, text)] for '1. … 2. …' with numbers going up; leading unnumbered text gets the missing numbers."""
    hits, want = [], None
    for m in NUM.finditer(block):
        n = int(m.group(1))
        if want is None:
            if n > 12:
                continue
            hits.append((n, m.start(), m.end()))
            want = n + 1
        elif n == want or n == want + 1:  # allow one skipped number (a lost line)
            hits.append((n, m.start(), m.end()))
            want = n + 1
    out = []
    if not hits:
        parts = split_unnumbered(block)
        return [(i + 1, p) for i, p in enumerate(parts)]
    first_n, first_start = hits[0][0], hits[0][1]
    lead = block[:first_start].strip()
    if lead and first_n > 1:
        parts = split_unnumbered(lead)
        if len(parts) == first_n - 1:
            out += [(i + 1, p) for i, p in enumerate(parts)]
        else:
            out.append((f"1–{first_n - 1}", lead))
    for i, (n, s, e) in enumerate(hits):
        end = hits[i + 1][1] if i + 1 < len(hits) else len(block)
        out.append((n, block[e:end].strip()))
    return out


def split_unnumbered(text):
    """Split run-together questions at '?' or after a last option '(d) …' followed by a capital letter."""
    cuts = {m.end() for m in re.finditer(r"\?(?=\s+[A-Z\u0900-\u097F])", text)}
    cuts |= {m.end() for m in re.finditer(r"\(d\)\s[^()?]{1,60}?(?=\s+[A-Z][a-z])", text)}
    parts, last = [], 0
    for c in sorted(cuts):
        parts.append(text[last:c])
        last = c
    parts.append(text[last:])
    return [p.strip() for p in parts if len(p.strip()) > 15]


def blocks_of(md):
    """[(label, text_with_page_markers)] question blocks of one chapter."""
    md = md.translate(DEVANAGARI_DIGITS)
    lines = md.split("\n")
    heads = [(i, re.sub(r"^#+\s*", "", l).strip()) for i, l in enumerate(lines) if l.startswith("#")]
    out = []
    for k, (i, h) in enumerate(heads):
        nxt = next((j for j, h2 in heads[k + 1:] if STOP_HEAD.match(h2) or EXERCISE_HEAD.match(h2) or SUMMARY_HEAD.match(h2) or h2 == "?"), len(lines))
        if EXERCISE_HEAD.match(h) and not re.search(r"(?i)feedback|question of trust|questions in search|new techniques", h):
            out.append((h, "\n".join(lines[i + 1 : nxt])))
        elif SUMMARY_HEAD.match(h):
            body = lines[i + 1 : nxt]
            paras = "\n".join(body).split("\n\n")
            start = next((x for x, p in enumerate(paras) if questionish(PAGE.sub("", p).strip())), None)
            if start is not None:
                out.append(("Exercises", "\n\n".join(paras[start:])))
        elif h == "?":
            # In-text questions: the paragraph before the marker, from its last "S" question icon.
            prev = "\n".join(lines[max(0, heads[k - 1][0] + 1) if k else 0 : i])
            para = prev.strip().split("\n\n")[-1] if prev.strip() else ""
            m = list(re.finditer(r"(?:^|(?<=[.\s]))S(?=[A-Z][a-z])", para))
            if m:
                out.append(("In-text questions", para[m[-1].end():]))
    # Inline markers: from each marker to the next one, the next heading or 6,000 characters.
    marks = list(INLINE.finditer(md))
    for k, m in enumerate(marks):
        end = marks[k + 1].start() if k + 1 < len(marks) else len(md)
        nh = re.search(r"\n#+ ", md[m.end():end])
        end = min(end, m.end() + (nh.start() if nh else end), m.end() + 6000)
        out.append((m.group(1), md[m.end():end]))
    return out


EXAMPLE = re.compile(r"(?:(?<=\s)|^)(?:Example|EXAMPLE|उदाहरण)\s+(\d{1,2}(?:\.\d{1,2})?)\s*[:.]?\s+(?=\S)")
SOLUTION = re.compile(r"(?:(?<=\s)|^)(?:Solution|SOLUTION|Answer|हल)\s*[:.]?\s+")


def examples_of(md):
    """[(number, question, book_solution, start_pos)] worked examples with the book's own solution."""
    marks = list(EXAMPLE.finditer(md))
    out = []
    for k, m in enumerate(marks):
        end = marks[k + 1].start() if k + 1 < len(marks) else len(md)
        stop = re.search(r"\n#+\s|(?:EXERCISE|प्रश्नावली)\s+\d", md[m.end():end])
        end = min(end, m.end() + (stop.start() if stop else end), m.end() + 6000)
        span = md[m.end():end]
        sol = SOLUTION.search(span)
        if not sol or sol.start() < 10:
            continue
        out.append((m.group(1), span[: sol.start()], span[sol.end():], m.start()))
    return out


def page_at(raw, pos):
    pages = [(m.start(), int(m.group(1))) for m in PAGE.finditer(raw)]
    pg = 1
    for at, n in pages:
        if at <= pos:
            pg = n
    return pg


def main():
    books = {b["book_code"]: b for b in json.load(open(BOOKS, encoding="utf-8"))}
    files = sorted(glob.glob(f"{DATA_REPO}/cbse/class-*/*/*/ch*/content.md")) + sorted(glob.glob(f"{EXTRA}/cbse/class-*/*/*/ch*/content.md"))
    rows, seen = [], set()
    for f in files:
        code = os.path.basename(os.path.dirname(os.path.dirname(f))).split("-")[0]
        ch = int(re.match(r"ch(\d+)", os.path.basename(os.path.dirname(f))).group(1))
        book = books.get(code)
        if not book or not any(c["chapter"] == ch for c in book["chapters"]):
            continue  # not in the library (e.g. Urdu, or a stray chapter)
        md = open(f, encoding="utf-8").read().translate(DEVANAGARI_DIGITS)
        title = next(c["title"] for c in book["chapters"] if c["chapter"] == ch)
        for label, block in blocks_of(md):
            raw = block
            for n, text in split_numbered(raw):
                t = clean(text)
                if len(t) < 12 or len(t) > 3000:
                    continue
                pos = raw.find(text[:40]) if text else 0
                page = page_at(md, md.find(raw[:200]) + max(0, pos))
                label_clean = re.sub(r"\s+", " ", label).strip().title() if label.isupper() else re.sub(r"\s+", " ", label).strip()
                key = (code, ch, label_clean, str(n), t[:60])
                if key in seen:
                    continue
                seen.add(key)
                rows.append({
                    "id": f"{code}-{ch:02d}-{len([r for r in rows if r['book_code'] == code and r['chapter'] == ch]) + 1:03d}",
                    "kind": "exercise",
                    "book_code": code, "class": book["class"], "subject": book["subject"], "medium": book["medium"],
                    "book_title": book["title"], "chapter": ch, "chapter_title": title,
                    "exercise": label_clean, "number": str(n), "page": page, "text": t,
                })
        # Worked examples, with the book's own solution.
        seen_examples = set()
        for n, question, solution, at in examples_of(md):
            q, sol = clean(question), clean(solution)
            if len(q) < 12 or len(sol) < 8 or n in seen_examples:
                continue  # a later "Example 2" is usually a reference back to it
            seen_examples.add(n)
            rows.append({
                "id": f"{code}-{ch:02d}-e{n.replace('.', '_')}",
                "kind": "example",
                "book_code": code, "class": book["class"], "subject": book["subject"], "medium": book["medium"],
                "book_title": book["title"], "chapter": ch, "chapter_title": title,
                "exercise": "उदाहरण" if book["medium"] == "hi" else "Examples", "number": n, "page": page_at(md, at),
                "text": q[:3000], "book_solution": sol[:6000],
            })
    # Stable ids: book-chapter-kind-sequence, in reading order within each chapter.
    counters = {}
    for r in rows:
        k = (r["book_code"], r["chapter"], r["kind"])
        counters[k] = counters.get(k, 0) + 1
        r["id"] = f"{r['book_code']}-{r['chapter']:02d}-{'x' if r['kind'] == 'exercise' else 'e'}{counters[k]:03d}"
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as fh:
        for r in rows:
            fh.write(json.dumps(r, ensure_ascii=False) + "\n")
    print(f"{len(rows)} questions from {len({(r['book_code'], r['chapter']) for r in rows})} chapters -> {OUT}")


if __name__ == "__main__":
    main()
