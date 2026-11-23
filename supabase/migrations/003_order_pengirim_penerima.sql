-- v0.4.0 — Order dengan Pengirim → Penerima yang jelas
-- Jalankan di Supabase > SQL Editor (sekali). Aman dijalankan ulang.
--
-- Dua jenis order:
--   'minta' : penerima (outlet) meminta barang ke pengirim (Dapur atau outlet lain).
--             Alur: Menunggu ACC → Di-ACC → Dikirim (oleh pengirim) → Diterima (oleh penerima).
--   'kirim' : pengirim (Dapur / outlet) langsung mengirim stok ke outlet.
--             Alur: langsung Dikirim (stok pengirim berkurang saat dibuat) → Diterima.
-- Kolom outlet_id = PENERIMA, from_id = PENGIRIM.

alter table orders add column if not exists from_id text references locations(id) not null default 'dapur';
alter table orders add column if not exists kind text not null default 'minta';
do $$ begin
  alter table orders add constraint orders_kind_chk check (kind in ('minta','kirim'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table orders add constraint orders_route_chk check (from_id <> outlet_id);
exception when duplicate_object then null; end $$;

-- Siapa boleh melihat order:
--   owner/supervisor: semua
--   penerima: semua order ke lokasinya
--   pengirim: order dari lokasinya yang sudah di-ACC (atau yang ia buat sendiri)
drop policy if exists r on orders;
create policy r on orders for select to authenticated using (
  is_boss()
  or outlet_id = my_location()
  or requested_by = (me()).id
  or (from_id = my_location() and status in ('disetujui','dikirim','diterima'))
);

-- Buat order
drop function if exists rpc_order_create(text, jsonb, text, boolean, date);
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

-- Kirim (order permintaan yang sudah di-ACC) — oleh staf lokasi pengirim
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

-- Terima — oleh staf lokasi penerima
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

-- Pengaturan email owner (dipakai tombol "Minta ACC via Email")
insert into settings(key, value) values ('owner_email', '') on conflict do nothing;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
