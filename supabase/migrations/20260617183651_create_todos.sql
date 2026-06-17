-- todos tablosu
create table if not exists public.todos (
  id         bigint generated always as identity primary key,
  text       text not null check (char_length(text) between 1 and 500),
  done       boolean not null default false,
  created_at timestamptz not null default now()
);

-- yeni eklenenler en üstte gözüksün diye index
create index if not exists todos_created_at_idx on public.todos (created_at desc);

-- Row Level Security'yi aç
alter table public.todos enable row level security;

-- Kimlik doğrulaması olmayan basit bir demo olduğu için
-- anonim (anon) kullanıcılara tam erişim veriyoruz.
create policy "anon tüm görevleri okuyabilir"
  on public.todos for select
  to anon using (true);

create policy "anon görev ekleyebilir"
  on public.todos for insert
  to anon with check (true);

create policy "anon görev güncelleyebilir"
  on public.todos for update
  to anon using (true) with check (true);

create policy "anon görev silebilir"
  on public.todos for delete
  to anon using (true);
