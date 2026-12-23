/**
 * Which edition of each book to offer for the teacher's language. Most NCERT books come in an English and
 * a Hindi edition of the same chapters; the pickers show only the one in the teacher's language (Hindi →
 * Hindi edition; English, Tamil or "both" → English edition, since NCERT has no Tamil
 * edition). A book is still shown when its counterpart in that language does not exist (e.g. Computerised
 * Accounting has no Hindi edition, and the Hindi and Sanskrit language books have no English one).
 */
export function editionMedium(language: string | undefined | null): "en" | "hi" {
  return language === "hi" ? "hi" : "en";
}

export function booksForLanguage<B extends { book_code: string; medium: string; pair_book_code: string | null }>(books: B[], language: string | undefined | null): B[] {
  const want = editionMedium(language);
  const codes = new Set(books.map((b) => b.book_code));
  return books.filter((b) => {
    if (b.medium === want) return true;
    if (b.medium !== "en" && b.medium !== "hi") return true; // Sanskrit, French…: one edition only
    // The other edition: drop it only if its counterpart in the wanted language is here.
    const pairInWanted = books.some((o) => o.medium === want && (o.pair_book_code === b.book_code || (b.pair_book_code != null && o.book_code === b.pair_book_code)));
    return !(pairInWanted && codes.size > 1);
  });
}
