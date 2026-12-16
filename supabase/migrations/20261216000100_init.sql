-- AeroMile Intelligence — schema inicial (PostgreSQL / Supabase)
-- Separação por usuário via Row Level Security (auth.uid()). Nenhuma credencial bancária é armazenada.

create type data_quality as enum ('REAL', 'HISTORICA', 'SIMULADA', 'ESTIMADA', 'PROJETADA');
create type program_category as enum ('banco', 'aerea', 'hibrido');
create type route_kind as enum ('direta', 'parceiro', 'condicionada', 'nao_confirmada');
create type ledger_type as enum ('saldo_inicial', 'acumulo', 'compra', 'clube', 'bonus', 'transferencia', 'emissao', 'expiracao', 'ajuste');
create type alert_type as enum ('preco_abaixo', 'milhas_abaixo', 'bonus_acima', 'campanha_compra', 'upgrade', 'vencimento');
create type alert_channel as enum ('interno', 'email', 'whatsapp', 'push');

-- Perfil financeiro (1:1 com auth.users)
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Usuário',
  monthly_spend_brl numeric(14, 2) not null default 0 check (monthly_spend_brl >= 0),
  usd_rate numeric(8, 4) not null default 5.4 check (usd_rate > 0),
  usd_rate_date date not null default current_date,
  current_card_id text,
  goal text not null default 'latam',
  spend_by_category jsonb not null default '[]',
  relationship jsonb not null default '{}',
  used_benefit_ids text[] not null default '{}',
  active_club_ids text[] not null default '{}',
  valuations jsonb not null default '{}',
  score_weights jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Saldos por programa
create table public.loyalty_balances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  program_id text not null,
  name text not null,
  category program_category not null,
  balance bigint not null default 0 check (balance >= 0),
  blocked bigint not null default 0 check (blocked >= 0),
  expired bigint not null default 0 check (expired >= 0),
  expires_at date,
  expiring_amount bigint check (expiring_amount >= 0),
  acquisition_cost_brl numeric(14, 2) not null default 0 check (acquisition_cost_brl >= 0),
  origin text not null default '',
  transferable boolean not null default false,
  rules text not null default '',
  notes text not null default '',
  quality data_quality not null default 'REAL',
  updated_at timestamptz not null default now(),
  unique (user_id, program_id)
);

-- Histórico de movimentações (base do CPM histórico e relatórios)
create table public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  program_id text not null,
  entry_date date not null,
  type ledger_type not null,
  points bigint not null,
  cost_brl numeric(14, 2) not null default 0 check (cost_brl >= 0),
  saved_brl numeric(14, 2),
  note text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index on public.ledger_entries (user_id, entry_date desc);

-- Campanhas ativas cadastradas pelo usuário (não há feed automático)
create table public.user_campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  from_program text not null,
  to_program text not null,
  bonus_pct numeric(6, 2) not null check (bonus_pct between 0 and 300),
  cap_miles bigint,
  valid_until date not null,
  source_url text,
  note text not null default '',
  created_at timestamptz not null default now()
);

-- Alertas e notificações
create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type alert_type not null,
  label text not null check (char_length(label) between 3 and 80),
  target text,
  threshold numeric(14, 2) not null check (threshold >= 0),
  channel alert_channel not null default 'interno',
  active boolean not null default true,
  last_triggered_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  alert_id uuid references public.alerts (id) on delete set null,
  title text not null,
  body text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Metas de viagem
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  target_miles bigint not null check (target_miles > 0),
  target_program text not null,
  target_month smallint not null check (target_month between 1 and 12),
  target_year smallint not null,
  destination_id text not null,
  created_at timestamptz not null default now()
);

-- Simulações salvas
create table public.simulations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  params jsonb not null,
  result jsonb,
  created_at timestamptz not null default now()
);

-- Log de atualizações (auditoria)
create table public.audit_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

-- Dados de referência compartilhados (somente leitura para usuários; escrita via service role)
create table public.transfer_routes (
  id text primary key,
  from_program text not null,
  to_program text not null,
  kind route_kind not null,
  ratio numeric(8, 3) not null check (ratio > 0),
  min_points bigint,
  credit_days text,
  fees text,
  eligibility text,
  restrictions text,
  quality data_quality not null,
  source text not null,
  source_url text,
  reference_date date not null,
  confidence text not null check (confidence in ('alta', 'media', 'baixa'))
);

create table public.price_observations (
  id bigint generated always as identity primary key,
  origin char(3) not null,
  destination char(3) not null,
  depart_month date not null,
  cabin text not null,
  observed_at timestamptz not null,
  price_min_brl numeric(12, 2),
  miles_min bigint,
  program text,
  provider text not null,
  quality data_quality not null default 'REAL'
);
create index on public.price_observations (origin, destination, depart_month, observed_at desc);

-- updated_at automático (função criada em 20261216000000_user_state.sql)
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger balances_touch before update on public.loyalty_balances for each row execute function public.touch_updated_at();

-- Row Level Security: cada usuário só acessa os próprios dados
do $$
declare t text;
begin
  foreach t in array array['profiles', 'loyalty_balances', 'ledger_entries', 'user_campaigns', 'alerts', 'notifications', 'goals', 'simulations'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "%1$s_owner_select" on public.%1$I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('create policy "%1$s_owner_insert" on public.%1$I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "%1$s_owner_update" on public.%1$I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('create policy "%1$s_owner_delete" on public.%1$I for delete to authenticated using ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

-- audit_log: somente inserção e leitura pelo dono (sem update/delete)
alter table public.audit_log enable row level security;
create policy "audit_log_owner_select" on public.audit_log for select to authenticated using ((select auth.uid()) = user_id);
create policy "audit_log_owner_insert" on public.audit_log for insert to authenticated with check ((select auth.uid()) = user_id);

alter table public.transfer_routes enable row level security;
create policy "routes_read" on public.transfer_routes for select to authenticated using (true);
alter table public.price_observations enable row level security;
create policy "prices_read" on public.price_observations for select to authenticated using (true);

-- Índices para as FKs de usuário
create index on public.loyalty_balances (user_id);
create index on public.user_campaigns (user_id);
create index on public.alerts (user_id);
create index on public.notifications (user_id, created_at desc);
create index on public.goals (user_id);
create index on public.simulations (user_id);
create index on public.audit_log (user_id, created_at desc);
create index on public.notifications (alert_id);
