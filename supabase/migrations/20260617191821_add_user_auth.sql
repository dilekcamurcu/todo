-- Her görev bir kullanıcıya ait olacak.
alter table public.todos
  add column user_id uuid not null default auth.uid()
  references auth.users (id) on delete cascade;

create index if not exists todos_user_id_idx on public.todos (user_id);

-- Anonim erişime izin veren eski kuralları kaldır.
drop policy if exists "anon tüm görevleri okuyabilir"  on public.todos;
drop policy if exists "anon görev ekleyebilir"          on public.todos;
drop policy if exists "anon görev güncelleyebilir"      on public.todos;
drop policy if exists "anon görev silebilir"            on public.todos;

-- Giriş yapmış kullanıcılar yalnızca KENDİ görevlerine erişebilir.
create policy "kullanıcı kendi görevlerini okur"
  on public.todos for select
  to authenticated using ((select auth.uid()) = user_id);

create policy "kullanıcı kendi görevini ekler"
  on public.todos for insert
  to authenticated with check ((select auth.uid()) = user_id);

create policy "kullanıcı kendi görevini günceller"
  on public.todos for update
  to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "kullanıcı kendi görevini siler"
  on public.todos for delete
  to authenticated using ((select auth.uid()) = user_id);
