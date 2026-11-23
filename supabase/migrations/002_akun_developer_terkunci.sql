-- v0.1.1 — Akun developer terkunci
-- Jalankan di Supabase > SQL Editor (sekali). Aman dijalankan ulang.

alter table staff add column if not exists locked boolean not null default false;

create or replace function rpc_staff_save(p_id uuid, p_email text, p_name text, p_role staff_role, p_location text, p_active boolean) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  if not is_owner() then raise exception 'Hanya owner'; end if;
  if p_id is not null and (select locked from staff where id = p_id) then
    raise exception 'Akun ini terkunci (developer) dan tidak bisa diubah dari aplikasi';
  end if;
  if p_role in ('dapur','outlet') and p_location is null then raise exception 'Staf dapur/outlet wajib punya lokasi'; end if;
  if p_role = 'dapur' then p_location := 'dapur'; end if;
  if p_role in ('owner','supervisor') then p_location := null; end if;
  if p_id is null then
    insert into staff(email, name, role, location_id, active) values (lower(trim(p_email)), trim(p_name), p_role, p_location, p_active) returning id into rid;
  else
    if p_id = (me()).id and (not p_active or p_role <> 'owner') then raise exception 'Tidak bisa menonaktifkan/menurunkan akun sendiri'; end if;
    update staff set email = lower(trim(p_email)), name = trim(p_name), role = p_role, location_id = p_location, active = p_active where id = p_id returning id into rid;
  end if;
  return rid;
end $$;

revoke execute on function rpc_staff_save(uuid, text, text, staff_role, text, boolean) from public, anon;
grant execute on function rpc_staff_save(uuid, text, text, staff_role, text, boolean) to authenticated;

-- Akun developer: akses penuh (owner), terkunci
insert into staff (email, name, role, active, locked)
values ('jasawebcustom@gmail.com', 'Developer (itpio)', 'owner', true, true)
on conflict (email) do update set role = 'owner', active = true, locked = true, name = 'Developer (itpio)';

-- Cek hasil
select name, email, role, active, locked from staff order by locked desc, name;
