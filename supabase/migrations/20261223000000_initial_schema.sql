-- The whole app's data in one Postgres database (Supabase).
-- The app server connects directly (DATABASE_URL) and does its own sign-in; nothing is exposed to the
-- Supabase Data API, so every table has RLS on with no policies and the API roles get no grants.

create extension if not exists vector with schema extensions;

-- Times are stored as UTC text 'YYYY-MM-DD HH24:MI:SS', the same format the app used with SQLite.
create or replace function public.utc_now_text() returns text
language sql stable set search_path = '' as $$
  select to_char(timezone('utc', now()), 'YYYY-MM-DD HH24:MI:SS')
$$;

-- ---------------------------------------------------------------- app data (teachers' own work)

create table public.teachers (
  id text primary key,
  name text not null,
  created_at text not null default public.utc_now_text(),
  device text,
  profile text
);
create index teachers_device on public.teachers (device, name);

-- ---------------------------------------------------------------- NCERT content (loaded by scripts/db/load-content.ts)

-- The book catalog (classes → subjects → books → chapters), one row per book as in data/processed/books.json.
create table public.catalog_books (
  book_code text primary key,
  sort integer not null,
  entry jsonb not null
);

-- Book passages for search: keyword (weighted tsvector) and meaning (384-d multilingual-e5-small vectors).
create table public.chunks (
  rowid integer primary key,
  id text unique not null,
  book_code text not null,
  class integer not null,
  subject text not null,
  medium text not null,
  part text not null,
  chapter integer,
  chapter_title text not null,
  section text,
  page_start integer,
  page_end integer,
  quality text not null,
  pair_book_code text,
  overlap_chars integer not null default 0,
  text text not null,
  embedding extensions.vector(384),
  tsv tsvector generated always as (
    setweight(to_tsvector('simple', coalesce(chapter_title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(section, '')), 'B') ||
    setweight(to_tsvector('simple', text), 'D')
  ) stored
);
create index chunks_filter on public.chunks (class, subject, medium);
create index chunks_chapter on public.chunks (book_code, chapter);
create index chunks_tsv on public.chunks using gin (tsv);
create index chunks_embedding on public.chunks using hnsw (embedding extensions.vector_cosine_ops);

-- Words of the book text and how many passages contain them (spelling suggestions).
create table public.chunk_vocab (
  term text primary key,
  doc integer not null
);

-- Book-back questions and worked examples (used to check references).
create table public.questions (
  rowid integer primary key,
  id text unique not null,
  kind text not null check (kind in ('exercise', 'example')),
  book_code text not null,
  book_title text not null,
  class integer not null,
  subject text not null,
  medium text not null,
  chapter integer not null,
  chapter_title text not null,
  exercise text not null,
  number text not null,
  page integer,
  text text not null,
  book_solution text,
  tsv tsvector generated always as (
    setweight(to_tsvector('simple', text), 'A') ||
    setweight(to_tsvector('simple', coalesce(book_solution, '')), 'C') ||
    setweight(to_tsvector('simple', chapter_title), 'B') ||
    setweight(to_tsvector('simple', exercise), 'B')
  ) stored
);
create index questions_place on public.questions (book_code, chapter);
create index questions_tsv on public.questions using gin (tsv);

-- ---------------------------------------------------------------- lock down the Data API

alter table public.teachers enable row level security;
alter table public.catalog_books enable row level security;
alter table public.chunks enable row level security;
alter table public.chunk_vocab enable row level security;
alter table public.questions enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke execute on function public.utc_now_text() from anon, authenticated, public;
