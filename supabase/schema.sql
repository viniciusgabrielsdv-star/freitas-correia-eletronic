-- Freitas Correia Eletronic — schema relacional (Postgres/Supabase)
-- tvs (1) -> expenses (N) | tvs (1) -> sales (0..1)
create table if not exists public.tvs (
  id uuid primary key default gen_random_uuid(),
  brand text not null,
  model text not null,
  screen_size_inches integer check (screen_size_inches > 0),
  defect_description text,
  purchase_price numeric(12,2) not null default 0 check (purchase_price >= 0),
  purchase_date date not null default current_date,
  status text not null default 'comprada' check (status in ('comprada','em_conserto','pronta','vendida')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  tv_id uuid not null references public.tvs(id) on delete cascade,
  description text not null,
  category text not null default 'peca' check (category in ('peca','mao_de_obra','outro')),
  amount numeric(12,2) not null check (amount >= 0),
  expense_date date not null default current_date,
  created_at timestamptz not null default now()
);
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  tv_id uuid not null unique references public.tvs(id) on delete cascade,
  sale_price numeric(12,2) not null check (sale_price > 0),
  sale_date date not null default current_date,
  buyer_name text,
  payment_method text,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists idx_tvs_model on public.tvs (model);
create index if not exists idx_tvs_brand on public.tvs (brand);
create index if not exists idx_tvs_status on public.tvs (status);
create index if not exists idx_expenses_tv_id on public.expenses (tv_id);
create index if not exists idx_sales_tv_id on public.sales (tv_id);
create or replace function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists trg_tvs_updated_at on public.tvs;
create trigger trg_tvs_updated_at before update on public.tvs for each row execute function public.set_updated_at();
create or replace view public.vw_tv_finance as select t.*, coalesce((select sum(e.amount) from public.expenses e where e.tv_id = t.id), 0) as total_expenses, s.sale_price, s.sale_date, case when s.sale_price is not null then s.sale_price - t.purchase_price - coalesce((select sum(e.amount) from public.expenses e where e.tv_id = t.id), 0) end as profit from public.tvs t left join public.sales s on s.tv_id = t.id;
alter table public.tvs enable row level security;
alter table public.expenses enable row level security;
alter table public.sales enable row level security;
drop policy if exists "acesso_interno" on public.tvs;
drop policy if exists "acesso_interno" on public.expenses;
drop policy if exists "acesso_interno" on public.sales;
create policy "acesso_interno" on public.tvs for all using (true) with check (true);
create policy "acesso_interno" on public.expenses for all using (true) with check (true);
create policy "acesso_interno" on public.sales for all using (true) with check (true);
