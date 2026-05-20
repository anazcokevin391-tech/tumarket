-- ============================================================
-- TúMarket - Schema Supabase
-- Ejecutar en el SQL Editor de tu proyecto Supabase
-- ============================================================

-- Habilitar extensiones necesarias
create extension if not exists "uuid-ossp";

-- ============================================================
-- TABLA: profiles (extiende auth.users)
-- ============================================================
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text not null,
  full_name text not null,
  role text not null default 'cajero' check (role in ('admin', 'supervisor', 'cajero')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Políticas RLS para profiles
create policy "Usuarios ven su propio perfil" on public.profiles
  for select using (auth.uid() = id);

create policy "Admin ve todos los perfiles" on public.profiles
  for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

create policy "Admin y supervisor ven perfiles activos" on public.profiles
  for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'supervisor'))
  );

create policy "Admin gestiona perfiles" on public.profiles
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

create policy "Usuario actualiza su propio perfil" on public.profiles
  for update using (auth.uid() = id);

-- Trigger para crear perfil automáticamente al registrarse
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    coalesce(new.raw_user_meta_data->>'role', 'cajero')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- TABLA: categories
-- ============================================================
create table public.categories (
  id uuid default uuid_generate_v4() primary key,
  name text not null unique,
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;

create policy "Todos los autenticados ven categorías" on public.categories
  for select using (auth.uid() is not null);

create policy "Admin y supervisor gestionan categorías" on public.categories
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'supervisor'))
  );

-- Categorías iniciales típicas de supermercado
insert into public.categories (name) values
  ('Lácteos'),
  ('Carnes y Embutidos'),
  ('Frutas y Verduras'),
  ('Panadería y Repostería'),
  ('Bebidas'),
  ('Limpieza y Hogar'),
  ('Higiene Personal'),
  ('Congelados'),
  ('Conservas y Enlatados'),
  ('Snacks y Confites'),
  ('Cereales y Desayuno'),
  ('Aceites y Condimentos'),
  ('Otros');

-- ============================================================
-- TABLA: products
-- ============================================================
create table public.products (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  sku text unique,
  category_id uuid references public.categories(id) on delete set null,
  purchase_price numeric(10,2) not null default 0 check (purchase_price >= 0),
  sale_price numeric(10,2) not null default 0 check (sale_price >= 0),
  stock integer not null default 0 check (stock >= 0),
  min_stock integer not null default 5 check (min_stock >= 0),
  unit text not null default 'unidad',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products enable row level security;

create policy "Todos los autenticados ven productos activos" on public.products
  for select using (auth.uid() is not null);

create policy "Admin y supervisor gestionan productos" on public.products
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'supervisor'))
  );

-- Trigger para updated_at
create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger products_updated_at
  before update on public.products
  for each row execute function public.update_updated_at();

-- ============================================================
-- TABLA: sales
-- ============================================================
create table public.sales (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) on delete set null,
  total numeric(10,2) not null default 0,
  subtotal numeric(10,2) not null default 0,
  payment_method text not null check (payment_method in ('efectivo', 'tarjeta', 'transferencia')),
  cash_received numeric(10,2),
  change_amount numeric(10,2),
  notes text,
  status text not null default 'completed' check (status in ('completed', 'cancelled')),
  created_at timestamptz not null default now()
);

alter table public.sales enable row level security;

create policy "Cajeros ven sus propias ventas" on public.sales
  for select using (auth.uid() = user_id);

create policy "Admin y supervisor ven todas las ventas" on public.sales
  for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'supervisor'))
  );

create policy "Usuarios autenticados crean ventas" on public.sales
  for insert with check (auth.uid() is not null);

create policy "Admin cancela ventas" on public.sales
  for update using (
    exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'supervisor'))
  );

-- ============================================================
-- TABLA: sale_items
-- ============================================================
create table public.sale_items (
  id uuid default uuid_generate_v4() primary key,
  sale_id uuid references public.sales(id) on delete cascade not null,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10,2) not null,
  purchase_price numeric(10,2) not null default 0,
  subtotal numeric(10,2) not null
);

alter table public.sale_items enable row level security;

create policy "Ver items de ventas propias" on public.sale_items
  for select using (
    exists (select 1 from public.sales where id = sale_id and user_id = auth.uid())
  );

create policy "Admin y supervisor ven todos los items" on public.sale_items
  for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'supervisor'))
  );

create policy "Insertar items en ventas propias" on public.sale_items
  for insert with check (auth.uid() is not null);

-- ============================================================
-- FUNCIÓN: procesar venta y actualizar stock
-- ============================================================
create or replace function public.process_sale(
  p_user_id uuid,
  p_payment_method text,
  p_cash_received numeric,
  p_notes text,
  p_items jsonb
)
returns uuid as $$
declare
  v_sale_id uuid;
  v_subtotal numeric := 0;
  v_item jsonb;
  v_product record;
begin
  -- Calcular subtotal
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_subtotal := v_subtotal + (v_item->>'subtotal')::numeric;
  end loop;

  -- Crear venta
  insert into public.sales (user_id, total, subtotal, payment_method, cash_received, change_amount, notes)
  values (
    p_user_id,
    v_subtotal,
    v_subtotal,
    p_payment_method,
    p_cash_received,
    case when p_payment_method = 'efectivo' then p_cash_received - v_subtotal else null end,
    p_notes
  )
  returning id into v_sale_id;

  -- Insertar items y actualizar stock
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    -- Verificar stock
    select * into v_product from public.products where id = (v_item->>'product_id')::uuid;
    if v_product.stock < (v_item->>'quantity')::integer then
      raise exception 'Stock insuficiente para %', v_product.name;
    end if;

    -- Insertar item
    insert into public.sale_items (sale_id, product_id, product_name, quantity, unit_price, purchase_price, subtotal)
    values (
      v_sale_id,
      (v_item->>'product_id')::uuid,
      v_item->>'product_name',
      (v_item->>'quantity')::integer,
      (v_item->>'unit_price')::numeric,
      (v_item->>'purchase_price')::numeric,
      (v_item->>'subtotal')::numeric
    );

    -- Descontar stock
    update public.products
    set stock = stock - (v_item->>'quantity')::integer
    where id = (v_item->>'product_id')::uuid;
  end loop;

  return v_sale_id;
end;
$$ language plpgsql security definer;

-- ============================================================
-- VISTA: sales_with_profile (para reportes)
-- ============================================================
create or replace view public.sales_summary as
select
  s.id,
  s.created_at,
  s.total,
  s.subtotal,
  s.payment_method,
  s.status,
  p.full_name as seller_name,
  (
    select coalesce(sum(si.subtotal - (si.purchase_price * si.quantity)), 0)
    from public.sale_items si
    where si.sale_id = s.id
  ) as profit
from public.sales s
left join public.profiles p on p.id = s.user_id;
