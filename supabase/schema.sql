-- =====================================================================
--  Stok Bakso Gepeng Mas Her — skema database Supabase
--  Jalankan SEKALI di Supabase > SQL Editor (paste semua, lalu Run).
--  Aman dijalankan ulang (idempotent) untuk bagian fungsi & policy.
-- =====================================================================

-- ---------- Tipe ----------
do $$ begin
  create type staff_role as enum ('owner','supervisor','dapur','outlet');
exception when duplicate_object then null; end $$;

do $$ begin
  create type tx_type as enum ('produksi','kirim','terima','pemakaian','rusak','retur','tester','opname');
exception when duplicate_object then null; end $$;

do $$ begin
  create type order_status as enum ('menunggu','disetujui','ditolak','dikirim','diterima','dibatalkan');
exception when duplicate_object then null; end $$;

-- ---------- Tabel ----------
create table if not exists locations (
  id text primary key,                       -- 'dapur','putroagung','mealhub'
  name text not null,
  kind text not null check (kind in ('dapur','outlet')),
  sort int not null default 0
);

create table if not exists items (
  id serial primary key,
  name text not null unique,
  unit text not null default 'Pcs',
  active boolean not null default true,
  sort int not null default 0
);

create table if not exists item_minimums (
  item_id int not null references items(id),
  location_id text not null references locations(id),
  min_qty numeric(12,2) not null default 0,
  primary key (item_id, location_id)
);

create table if not exists staff (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  role staff_role not null,
  location_id text references locations(id),   -- wajib untuk dapur/outlet
  active boolean not null default true,
  user_id uuid,
  last_login timestamptz,
  created_at timestamptz not null default now()
);

-- Akun terkunci (developer): tidak bisa diubah/dinonaktifkan dari aplikasi oleh siapa pun.
-- Hanya bisa diubah lewat Supabase SQL Editor.
alter table staff add column if not exists locked boolean not null default false;

create table if not exists settings (
  key text primary key,
  value text
);

create table if not exists orders (
  id bigserial primary key,
  kind text not null default 'minta' check (kind in ('minta','kirim')),  -- minta = penerima meminta; kirim = pengirim langsung kirim
  from_id text not null default 'dapur' references locations(id),         -- PENGIRIM
  outlet_id text not null references locations(id),                        -- PENERIMA (outlet)
  status order_status not null default 'menunggu',
  biz_date date not null,
  note text,
  requested_by uuid references staff(id), requested_by_name text, requested_at timestamptz not null default now(),
  approved_by uuid references staff(id),  approved_by_name text,  approved_at timestamptz,
  reject_reason text,
  shipped_by uuid references staff(id),   shipped_by_name text,   shipped_at timestamptz,
  received_by uuid references staff(id),  received_by_name text,  received_at timestamptz,
  receive_note text
);

create table if not exists order_lines (
  order_id bigint not null references orders(id) on delete cascade,
  item_id int not null references items(id),
  qty_req numeric(12,2) not null default 0,
  qty_acc numeric(12,2),
  qty_sent numeric(12,2),
  qty_recv numeric(12,2),
  primary key (order_id, item_id)
);

create table if not exists opnames (
  id bigserial primary key,
  location_id text not null references locations(id),
  biz_date date not null,
  note text,
  created_by uuid references staff(id), created_by_name text,
  created_at timestamptz not null default now()
);

create table if not exists opname_lines (
  opname_id bigint not null references opnames(id) on delete cascade,
  item_id int not null references items(id),
  system_qty numeric(12,2) not null,
  actual_qty numeric(12,2) not null,
  reason text,
  primary key (opname_id, item_id)
);

create table if not exists daily_counts (
  location_id text not null references locations(id),
  biz_date date not null,
  item_id int not null references items(id),
  sisa numeric(12,2) not null,
  pemakaian numeric(12,2) not null,
  created_by uuid references staff(id), created_by_name text,
  created_at timestamptz not null default now(),
  primary key (location_id, biz_date, item_id)
);

-- Semua pergerakan stok. Stok = SUM(qty) per lokasi & item. Tidak pernah diedit.
create table if not exists transactions (
  id bigserial primary key,
  at timestamptz not null default now(),
  biz_date date not null,
  location_id text not null references locations(id),
  item_id int not null references items(id),
  qty numeric(12,2) not null,           -- + masuk, - keluar
  type tx_type not null,
  order_id bigint references orders(id),
  opname_id bigint references opnames(id),
  note text,
  created_by uuid references staff(id),
  created_by_name text
);
create index if not exists tx_loc_item on transactions(location_id, item_id);
create index if not exists tx_date on transactions(biz_date);

-- ---------- Helper ----------
-- Hari bisnis: berganti jam 04.00 WIB
create or replace function biz_date_of(ts timestamptz) returns date
language sql immutable as $$ select ((ts at time zone 'Asia/Jakarta') - interval '4 hours')::date $$;

create or replace function today_biz() returns date
language sql stable as $$ select biz_date_of(now()) $$;

create or replace function me() returns staff
language sql stable security definer set search_path = public as $$
  select s.* from staff s
  where lower(s.email) = lower(coalesce(auth.jwt() ->> 'email','')) and s.active
  limit 1
$$;

create or replace function my_role() returns staff_role
language sql stable security definer set search_path = public as $$ select (me()).role $$;

create or replace function my_location() returns text
language sql stable security definer set search_path = public as $$ select (me()).location_id $$;

create or replace function is_boss() returns boolean
language sql stable security definer set search_path = public as $$ select coalesce(my_role() in ('owner','supervisor'), false) $$;

create or replace function is_owner() returns boolean
language sql stable security definer set search_path = public as $$ select coalesce(my_role() = 'owner', false) $$;

-- Boleh mengakses stok lokasi ini?
create or replace function can_loc(loc text) returns boolean
language sql stable security definer set search_path = public as $$
  select is_boss() or (my_location() is not null and my_location() = loc)
$$;

create or replace function stock_of(loc text, item int) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce(sum(qty),0) from transactions where location_id = loc and item_id = item
$$;

-- Tanggal bisnis: otomatis; hanya owner yang boleh mengganti
create or replace function resolve_date(p date) returns date
language plpgsql stable security definer set search_path = public as $$
begin
  if p is null or p = today_biz() then return today_biz(); end if;
  if not is_owner() then raise exception 'Hanya owner yang boleh mengganti tanggal'; end if;
  return p;
end $$;

create or replace function require_staff() returns staff
language plpgsql stable security definer set search_path = public as $$
declare s staff;
begin
  s := me();
  if s.id is null then raise exception 'Akun Anda belum terdaftar atau nonaktif. Hubungi owner.'; end if;
  return s;
end $$;

-- ---------- RLS ----------
alter table locations enable row level security;
alter table items enable row level security;
alter table item_minimums enable row level security;
alter table staff enable row level security;
alter table settings enable row level security;
alter table orders enable row level security;
alter table order_lines enable row level security;
alter table opnames enable row level security;
alter table opname_lines enable row level security;
alter table daily_counts enable row level security;
alter table transactions enable row level security;

drop policy if exists r on locations;      create policy r on locations      for select to authenticated using ((me()).id is not null);
drop policy if exists r on items;          create policy r on items          for select to authenticated using ((me()).id is not null);
drop policy if exists r on item_minimums;  create policy r on item_minimums  for select to authenticated using ((me()).id is not null);
drop policy if exists r on settings;       create policy r on settings       for select to authenticated using ((me()).id is not null);
drop policy if exists r on staff;          create policy r on staff          for select to authenticated using (is_boss() or lower(email) = lower(auth.jwt() ->> 'email'));
drop policy if exists r on transactions;   create policy r on transactions   for select to authenticated using (can_loc(location_id));
drop policy if exists r on daily_counts;   create policy r on daily_counts   for select to authenticated using (can_loc(location_id));
drop policy if exists r on opnames;        create policy r on opnames        for select to authenticated using (is_boss());
drop policy if exists r on opname_lines;   create policy r on opname_lines   for select to authenticated using (is_boss());
drop policy if exists r on orders;         create policy r on orders         for select to authenticated using (
  is_boss()
  or outlet_id = my_location()
  or requested_by = (me()).id
  or (from_id = my_location() and status in ('disetujui','dikirim','diterima'))
);
drop policy if exists r on order_lines;    create policy r on order_lines    for select to authenticated using (
  exists (select 1 from orders o where o.id = order_id)   -- ikut policy orders
);
-- Tidak ada policy insert/update/delete: semua perubahan lewat fungsi rpc_* di bawah.

-- View stok (mengikuti RLS pemanggil)
create or replace view v_stock with (security_invoker = on) as
  select location_id, item_id, sum(qty) as qty from transactions group by location_id, item_id;

-- ---------- RPC ----------
-- Dipanggil saat login: mengembalikan profil & mencatat login
create or replace function rpc_whoami() returns json
language plpgsql volatile security definer set search_path = public as $$
declare s staff;
begin
  s := me();
  if s.id is null then return null; end if;
  update staff set user_id = auth.uid(), last_login = now() where id = s.id;
  return json_build_object('id', s.id, 'name', s.name, 'role', s.role, 'location_id', s.location_id, 'email', s.email, 'today', today_biz());
end $$;

-- Helper: catat 1 transaksi
create or replace function _tx(s staff, loc text, item int, q numeric, t tx_type, d date, ord bigint, opn bigint, nt text) returns void
language sql security definer set search_path = public as $$
  insert into transactions(biz_date, location_id, item_id, qty, type, order_id, opname_id, note, created_by, created_by_name)
  values (d, loc, item, q, t, ord, opn, nt, s.id, s.name)
$$;

-- 1. Produksi dapur.  p_lines: [{"item_id":1,"qty":100}]
create or replace function rpc_produksi(p_lines jsonb, p_note text default null, p_date date default null) returns int
language plpgsql security definer set search_path = public as $$
declare s staff; d date; l jsonb; n int := 0;
begin
  s := require_staff();
  if not (s.role in ('owner','supervisor') or (s.role = 'dapur')) then raise exception 'Tidak punya akses input produksi'; end if;
  d := resolve_date(p_date);
  for l in select * from jsonb_array_elements(p_lines) loop
    if (l->>'qty')::numeric > 0 then
      perform _tx(s, 'dapur', (l->>'item_id')::int, (l->>'qty')::numeric, 'produksi', d, null, null, p_note);
      n := n + 1;
    end if;
  end loop;
  if n = 0 then raise exception 'Isi minimal 1 item'; end if;
  return n;
end $$;

-- 2. Buat order. p_kind 'minta' (penerima meminta, perlu ACC) | 'kirim' (pengirim langsung kirim).
--    p_approve=true hanya untuk owner/supervisor (order mendesak)
create or replace function rpc_order_create(
  p_kind text, p_from text, p_to text, p_lines jsonb,
  p_note text default null, p_approve boolean default false, p_date date default null
) returns bigint
language plpgsql security definer set search_path = public as $$
declare s staff; oid bigint; l jsonb; n int := 0; d date; q numeric;
begin
  s := require_staff();
  if p_kind not in ('minta','kirim') then raise exception 'Jenis order tidak dikenal'; end if;
  if p_from is null or p_to is null or p_from = p_to then raise exception 'Pengirim dan penerima harus berbeda'; end if;
  if (select kind from locations where id = p_to) is distinct from 'outlet' then raise exception 'Penerima harus outlet'; end if;
  if not exists (select 1 from locations where id = p_from) then raise exception 'Pengirim tidak dikenal'; end if;
  if p_kind = 'minta' and not (s.role in ('owner','supervisor') or (s.role = 'outlet' and s.location_id = p_to)) then
    raise exception 'Hanya outlet penerima (atau owner/supervisor) yang boleh meminta barang';
  end if;
  if p_kind = 'kirim' and not (s.role in ('owner','supervisor') or s.location_id = p_from) then
    raise exception 'Hanya lokasi pengirim (atau owner/supervisor) yang boleh mengirim barang';
  end if;
  d := resolve_date(p_date);

  insert into orders(kind, from_id, outlet_id, biz_date, note, requested_by, requested_by_name)
  values (p_kind, p_from, p_to, d, p_note, s.id, s.name) returning id into oid;

  for l in select * from jsonb_array_elements(p_lines) loop
    q := (l->>'qty')::numeric;
    if q > 0 then
      insert into order_lines(order_id, item_id, qty_req) values (oid, (l->>'item_id')::int, q);
      n := n + 1;
    end if;
  end loop;
  if n = 0 then raise exception 'Isi minimal 1 item'; end if;

  if p_kind = 'kirim' then
    -- kiriman langsung: stok pengirim berkurang sekarang, penerima tinggal konfirmasi
    update order_lines set qty_acc = qty_req, qty_sent = qty_req where order_id = oid;
    for l in select * from jsonb_array_elements(p_lines) loop
      q := (l->>'qty')::numeric;
      if q > 0 then
        perform _tx(s, p_from, (l->>'item_id')::int, -q, 'kirim', d, oid, null, 'Kirim ke ' || (select name from locations where id = p_to));
      end if;
    end loop;
    update orders set status = 'dikirim',
      approved_by = s.id, approved_by_name = s.name, approved_at = now(),
      shipped_by = s.id, shipped_by_name = s.name, shipped_at = now()
    where id = oid;
  elsif p_approve then
    if s.role not in ('owner','supervisor') then raise exception 'Hanya owner/supervisor yang boleh ACC'; end if;
    update order_lines set qty_acc = qty_req where order_id = oid;
    update orders set status = 'disetujui', approved_by = s.id, approved_by_name = s.name, approved_at = now() where id = oid;
  end if;
  return oid;
end $$;

-- 3. ACC order (boleh ubah jumlah).  p_lines: [{"item_id":1,"qty":80}]  qty 0 = dicoret
create or replace function rpc_order_approve(p_order bigint, p_lines jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare s staff; l jsonb;
begin
  s := require_staff();
  if s.role not in ('owner','supervisor') then raise exception 'Hanya owner/supervisor yang boleh ACC'; end if;
  if (select status from orders where id = p_order) <> 'menunggu' then raise exception 'Order sudah diproses'; end if;
  for l in select * from jsonb_array_elements(p_lines) loop
    insert into order_lines(order_id, item_id, qty_req, qty_acc)
    values (p_order, (l->>'item_id')::int, 0, (l->>'qty')::numeric)
    on conflict (order_id, item_id) do update set qty_acc = excluded.qty_acc;
  end loop;
  update order_lines set qty_acc = qty_req where order_id = p_order and qty_acc is null;
  if not exists (select 1 from order_lines where order_id = p_order and qty_acc > 0) then raise exception 'Semua item 0. Pakai Tolak saja.'; end if;
  update orders set status = 'disetujui', approved_by = s.id, approved_by_name = s.name, approved_at = now() where id = p_order;
end $$;

create or replace function rpc_order_reject(p_order bigint, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare s staff;
begin
  s := require_staff();
  if s.role not in ('owner','supervisor') then raise exception 'Hanya owner/supervisor'; end if;
  if (select status from orders where id = p_order) <> 'menunggu' then raise exception 'Order sudah diproses'; end if;
  update orders set status = 'ditolak', reject_reason = p_reason, approved_by = s.id, approved_by_name = s.name, approved_at = now() where id = p_order;
end $$;

create or replace function rpc_order_cancel(p_order bigint) returns void
language plpgsql security definer set search_path = public as $$
declare s staff; o orders;
begin
  s := require_staff();
  select * into o from orders where id = p_order;
  if o.status <> 'menunggu' then raise exception 'Order sudah diproses, tidak bisa dibatalkan'; end if;
  if not (s.role in ('owner','supervisor') or o.requested_by = s.id) then raise exception 'Tidak punya akses'; end if;
  update orders set status = 'dibatalkan' where id = p_order;
end $$;

-- 4. Dapur kirim.  p_lines: [{"item_id":1,"qty":80}]  (jumlah yang benar-benar dikirim)
create or replace function rpc_order_ship(p_order bigint, p_lines jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare s staff; o orders; l jsonb; q numeric; d date;
begin
  s := require_staff();
  select * into o from orders where id = p_order for update;
  if not (s.role in ('owner','supervisor') or s.location_id = o.from_id) then
    raise exception 'Hanya staf lokasi pengirim (atau owner/supervisor) yang boleh mengirim';
  end if;
  if o.status <> 'disetujui' then raise exception 'Order belum di-ACC atau sudah dikirim'; end if;
  d := today_biz();
  for l in select * from jsonb_array_elements(p_lines) loop
    q := coalesce((l->>'qty')::numeric, 0);
    if q < 0 then raise exception 'Jumlah tidak boleh minus'; end if;
    update order_lines set qty_sent = q where order_id = p_order and item_id = (l->>'item_id')::int;
    if q > 0 then perform _tx(s, o.from_id, (l->>'item_id')::int, -q, 'kirim', d, p_order, null, 'Kirim ke ' || (select name from locations where id = o.outlet_id)); end if;
  end loop;
  update order_lines set qty_sent = 0 where order_id = p_order and qty_sent is null;
  update orders set status = 'dikirim', shipped_by = s.id, shipped_by_name = s.name, shipped_at = now() where id = p_order;
end $$;

-- 5. Outlet terima.  p_lines: [{"item_id":1,"qty":80}]
create or replace function rpc_order_receive(p_order bigint, p_lines jsonb, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare s staff; o orders; l jsonb; q numeric; d date;
begin
  s := require_staff();
  select * into o from orders where id = p_order for update;
  if not (s.role in ('owner','supervisor') or (s.role = 'outlet' and s.location_id = o.outlet_id)) then raise exception 'Tidak punya akses'; end if;
  if o.status <> 'dikirim' then raise exception 'Order belum dikirim atau sudah diterima'; end if;
  d := today_biz();
  for l in select * from jsonb_array_elements(p_lines) loop
    q := coalesce((l->>'qty')::numeric, 0);
    if q < 0 then raise exception 'Jumlah tidak boleh minus'; end if;
    update order_lines set qty_recv = q where order_id = p_order and item_id = (l->>'item_id')::int;
    if q > 0 then perform _tx(s, o.outlet_id, (l->>'item_id')::int, q, 'terima', d, p_order, null, 'Terima dari ' || (select name from locations where id = o.from_id)); end if;
  end loop;
  update order_lines set qty_recv = 0 where order_id = p_order and qty_recv is null;
  update orders set status = 'diterima', received_by = s.id, received_by_name = s.name, received_at = now(), receive_note = p_note where id = p_order;
end $$;

-- 6. Sisa harian outlet → pemakaian otomatis.  p_lines: [{"item_id":1,"qty":12}]
--    Kirim ulang di hari yang sama = menggantikan laporan sebelumnya.
create or replace function rpc_sisa(p_location text, p_lines jsonb, p_date date default null) returns void
language plpgsql security definer set search_path = public as $$
declare s staff; d date; l jsonb; item int; sisa numeric; stok numeric;
begin
  s := require_staff();
  if not (s.role in ('owner','supervisor') or (s.role = 'outlet' and s.location_id = p_location)) then raise exception 'Tidak punya akses'; end if;
  d := resolve_date(p_date);
  delete from transactions where location_id = p_location and biz_date = d and type = 'pemakaian';
  delete from daily_counts where location_id = p_location and biz_date = d;
  for l in select * from jsonb_array_elements(p_lines) loop
    item := (l->>'item_id')::int;
    sisa := (l->>'qty')::numeric;
    if sisa is null or sisa < 0 then raise exception 'Sisa harus diisi (boleh 0)'; end if;
    stok := stock_of(p_location, item);
    insert into daily_counts(location_id, biz_date, item_id, sisa, pemakaian, created_by, created_by_name)
    values (p_location, d, item, sisa, stok - sisa, s.id, s.name);
    if stok - sisa <> 0 then perform _tx(s, p_location, item, -(stok - sisa), 'pemakaian', d, null, null, 'Sisa fisik ' || sisa); end if;
  end loop;
end $$;

-- 7. Rusak / retur / tester.  p_kind: 'rusak' | 'retur' | 'tester'
create or replace function rpc_keluar_lain(p_location text, p_kind tx_type, p_lines jsonb, p_note text default null, p_date date default null) returns void
language plpgsql security definer set search_path = public as $$
declare s staff; d date; l jsonb; n int := 0;
begin
  s := require_staff();
  if p_kind not in ('rusak','retur','tester') then raise exception 'Jenis tidak dikenal'; end if;
  if not can_loc(p_location) then raise exception 'Tidak punya akses lokasi ini'; end if;
  if coalesce(trim(p_note),'') = '' then raise exception 'Keterangan wajib diisi'; end if;
  d := resolve_date(p_date);
  for l in select * from jsonb_array_elements(p_lines) loop
    if (l->>'qty')::numeric > 0 then
      perform _tx(s, p_location, (l->>'item_id')::int, -(l->>'qty')::numeric, p_kind, d, null, null, p_note);
      n := n + 1;
    end if;
  end loop;
  if n = 0 then raise exception 'Isi minimal 1 item'; end if;
end $$;

-- 8. Stok opname (owner/supervisor).  p_lines: [{"item_id":1,"qty":95,"reason":"..."}]
create or replace function rpc_opname(p_location text, p_lines jsonb, p_note text default null, p_date date default null) returns bigint
language plpgsql security definer set search_path = public as $$
declare s staff; d date; l jsonb; oid bigint; item int; act numeric; sys numeric;
begin
  s := require_staff();
  if s.role not in ('owner','supervisor') then raise exception 'Hanya owner/supervisor'; end if;
  d := resolve_date(p_date);
  insert into opnames(location_id, biz_date, note, created_by, created_by_name) values (p_location, d, p_note, s.id, s.name) returning id into oid;
  for l in select * from jsonb_array_elements(p_lines) loop
    item := (l->>'item_id')::int;
    act := (l->>'qty')::numeric;
    if act is null then continue; end if;
    sys := stock_of(p_location, item);
    if act <> sys and coalesce(trim(l->>'reason'),'') = '' and coalesce(trim(p_note),'') = '' then
      raise exception 'Alasan wajib diisi untuk item yang selisih';
    end if;
    insert into opname_lines(opname_id, item_id, system_qty, actual_qty, reason) values (oid, item, sys, act, nullif(trim(l->>'reason'),''));
    if act <> sys then perform _tx(s, p_location, item, act - sys, 'opname', d, null, oid, coalesce(nullif(trim(l->>'reason'),''), p_note)); end if;
  end loop;
  return oid;
end $$;

-- ---------- Admin (owner saja) ----------
create or replace function rpc_staff_save(p_id uuid, p_email text, p_name text, p_role staff_role, p_location text, p_active boolean) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  if not is_owner() then raise exception 'Hanya owner'; end if;
  if p_role in ('dapur','outlet') and p_location is null then raise exception 'Staf dapur/outlet wajib punya lokasi'; end if;
  if p_role = 'dapur' then p_location := 'dapur'; end if;
  if p_role in ('owner','supervisor') then p_location := null; end if;
  if p_id is not null and (select locked from staff where id = p_id) then
    raise exception 'Akun ini terkunci (developer) dan tidak bisa diubah dari aplikasi';
  end if;
  if p_id is null then
    insert into staff(email, name, role, location_id, active) values (lower(trim(p_email)), trim(p_name), p_role, p_location, p_active) returning id into rid;
  else
    if p_id = (me()).id and (not p_active or p_role <> 'owner') then raise exception 'Tidak bisa menonaktifkan/menurunkan akun sendiri'; end if;
    update staff set email = lower(trim(p_email)), name = trim(p_name), role = p_role, location_id = p_location, active = p_active where id = p_id returning id into rid;
  end if;
  return rid;
end $$;

create or replace function rpc_item_save(p_id int, p_name text, p_unit text, p_active boolean, p_sort int) returns int
language plpgsql security definer set search_path = public as $$
declare rid int;
begin
  if not is_owner() then raise exception 'Hanya owner'; end if;
  if p_id is null then
    insert into items(name, unit, active, sort) values (trim(p_name), p_unit, p_active, coalesce(p_sort, 999)) returning id into rid;
  else
    update items set name = trim(p_name), unit = p_unit, active = p_active, sort = coalesce(p_sort, sort) where id = p_id returning id into rid;
  end if;
  return rid;
end $$;

create or replace function rpc_min_save(p_item int, p_location text, p_min numeric) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'Hanya owner'; end if;
  insert into item_minimums(item_id, location_id, min_qty) values (p_item, p_location, coalesce(p_min,0))
  on conflict (item_id, location_id) do update set min_qty = excluded.min_qty;
end $$;

create or replace function rpc_setting_save(p_key text, p_value text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'Hanya owner'; end if;
  insert into settings(key, value) values (p_key, p_value) on conflict (key) do update set value = excluded.value;
end $$;

-- Hanya user login yang boleh memanggil RPC
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
grant select on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;

-- ---------- Realtime ----------
do $$ begin
  alter publication supabase_realtime add table transactions, orders, daily_counts;
exception when others then null; end $$;

-- ---------- Data awal ----------
insert into locations(id, name, kind, sort) values
  ('dapur','Dapur Utama','dapur',1),
  ('putroagung','Putroagung','outlet',2),
  ('mealhub','Mealhub','outlet',3)
on conflict (id) do nothing;

insert into items(name, unit, sort) values
  ('Bakso Gepeng','Pcs',1),
  ('Bakso Kasar Kecil','Pcs',2),
  ('Bakso Urat Jumbo','Pcs',3),
  ('Bakso Keju','Pcs',4),
  ('Bakso Kotak','Pcs',5),
  ('Tahu Bakso','Pcs',6),
  ('Mie Samba Kuning','Pcs',7),
  ('Mie Samba Hijau','Pcs',8),
  ('Ayam Merah','Pcs',9),
  ('Ayam Coklat','Pcs',10),
  ('Ayam Putih','Pcs',11),
  ('Bumbu Kuah Bakso','Pcs',12),
  ('Bihun','Bal',13),
  ('Tetelan','Pcs',14),
  ('Sumsum','Pcs',15),
  ('Isian Pangsit','Pcs',16),
  ('Gohyong','Pcs',17),
  ('Daging Asap','Pcs',18),
  ('Gorengan','Pcs',19)
on conflict (name) do nothing;

-- Batas minimum stok dapur (dari Dashboard lama). Outlet = 0.
insert into item_minimums(item_id, location_id, min_qty)
select i.id, 'dapur', m.q from items i join (values
  ('Bakso Gepeng',500),('Bakso Kasar Kecil',150),('Bakso Urat Jumbo',100),('Bakso Keju',75),
  ('Bakso Kotak',100),('Tahu Bakso',150),('Mie Samba Kuning',30),('Mie Samba Hijau',30),
  ('Ayam Merah',5),('Ayam Coklat',3),('Ayam Putih',5),('Bumbu Kuah Bakso',10),('Bihun',2),
  ('Tetelan',10),('Sumsum',10),('Isian Pangsit',10),('Gohyong',0),('Daging Asap',0),('Gorengan',0)
) as m(n,q) on m.n = i.name
on conflict do nothing;

insert into settings(key, value) values ('owner_wa', '') on conflict do nothing;
insert into settings(key, value) values ('owner_email', '') on conflict do nothing;
