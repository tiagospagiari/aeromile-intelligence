-- Snapshot do estado do app por usuário (sincronização do MVP).
-- As tabelas normalizadas de 20261216000000_init.sql ficam para a próxima etapa (relatórios no servidor, alertas por e-mail).
create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create table public.user_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null,
  version int not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.user_state enable row level security;
create policy "user_state_select" on public.user_state for select to authenticated using ((select auth.uid()) = user_id);
create policy "user_state_insert" on public.user_state for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "user_state_update" on public.user_state for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "user_state_delete" on public.user_state for delete to authenticated using ((select auth.uid()) = user_id);
create trigger user_state_touch before update on public.user_state for each row execute function public.touch_updated_at();
