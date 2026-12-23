-- Claims the fact checker was unsure about, waiting for the teacher to confirm or reject the verdict.
create table if not exists public.review_items (
  id text primary key,
  teacher_id text not null references public.teachers (id) on delete cascade,
  created_at text not null default public.utc_now_text(),
  source text not null check (source in ('check', 'kit')),
  -- The kit id (history) or null for a pasted answer.
  ref text,
  claim text not null,
  verdict text not null check (verdict in ('supported', 'contradicted', 'unverifiable')),
  confidence real not null,
  reason text not null default '',
  -- JSON array of source references shown as evidence.
  evidence text not null default '[]',
  status text not null default 'open' check (status in ('open', 'confirmed', 'corrected', 'dismissed')),
  -- The teacher's verdict and note when they resolve it.
  human_verdict text check (human_verdict in ('supported', 'contradicted', 'unverifiable')),
  note text not null default '',
  resolved_at text
);
create index if not exists review_items_teacher_status on public.review_items (teacher_id, status, created_at desc);

alter table public.review_items enable row level security;
revoke all on public.review_items from anon, authenticated;
