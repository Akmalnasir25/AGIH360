-- 015: Pulihkan jawatan (slot) yang dibuang, berserta guru yang memegangnya.
-- arkib() kini menyimpan pemegang tahun semasa (guru_arkib) & masa dibuang sebelum lantikan digugurkan.

alter table public.slot add column if not exists guru_arkib uuid references public.guru(id) on delete set null;
alter table public.slot add column if not exists diarkib_pada timestamptz;
alter table public.jawatankuasa add column if not exists diarkib_pada timestamptz;

create or replace function public.arkib(p_jadual text, p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_school uuid; v_bidang uuid; v_tahun int; v_kini timestamptz := now();
begin
  if p_jadual = 'jawatankuasa' then
    select school_id, bidang_id into v_school, v_bidang from public.jawatankuasa where id = p_id;
  elsif p_jadual = 'slot' then
    select s.school_id, j.bidang_id into v_school, v_bidang from public.slot s join public.jawatankuasa j on j.id = s.jawatankuasa_id where s.id = p_id;
  else raise exception 'Jadual tidak sah'; end if;
  if v_school is null or not public.urus_bidang(v_school, v_bidang) then raise exception 'Tiada kebenaran'; end if;
  select tahun_semasa into v_tahun from public.sekolah where id = v_school;
  if p_jadual = 'jawatankuasa' then
    -- Hanya jawatan yang masih aktif ikut diarkib bersama JK (yang telah dibuang lebih awal kekal berasingan)
    update public.slot s set guru_arkib = l.guru_id
      from public.lantikan l where l.slot_id = s.id and l.tahun = v_tahun and s.jawatankuasa_id = p_id and not s.diarkib;
    update public.slot set diarkib = true, diarkib_pada = v_kini where jawatankuasa_id = p_id and not diarkib;
    delete from public.lantikan where tahun = v_tahun and slot_id in (select id from public.slot where jawatankuasa_id = p_id);
    update public.jawatankuasa set diarkib = true, diarkib_pada = v_kini where id = p_id;
  else
    update public.slot s set guru_arkib = (select l.guru_id from public.lantikan l where l.slot_id = p_id and l.tahun = v_tahun)
      where s.id = p_id;
    delete from public.lantikan where tahun = v_tahun and slot_id = p_id;
    update public.slot set diarkib = true, diarkib_pada = v_kini where id = p_id;
  end if;
end $$;

-- Pulihkan lantikan daripada guru_arkib (jika guru masih wujud & jawatan belum diisi)
create or replace function public._pulih_lantikan(p_school uuid, p_slot_ids uuid[])
returns int language plpgsql security definer set search_path = public as $$
declare v_tahun int; v_n int;
begin
  select tahun_semasa into v_tahun from public.sekolah where id = p_school;
  insert into public.lantikan(school_id, tahun, slot_id, guru_id, dilantik_oleh)
    select p_school, v_tahun, s.id, s.guru_arkib, auth.uid() from public.slot s
    where s.id = any(p_slot_ids) and s.guru_arkib is not null
  on conflict (tahun, slot_id) do nothing;
  get diagnostics v_n = row_count;
  update public.slot set guru_arkib = null where id = any(p_slot_ids);
  return v_n;
end $$;
revoke execute on function public._pulih_lantikan(uuid, uuid[]) from public, anon, authenticated;

create or replace function public.pulih_jk(p_jk uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_school uuid; v_bidang uuid; v_nama text; v_pada timestamptz; v_ids uuid[];
begin
  select school_id, bidang_id, nama, diarkib_pada into v_school, v_bidang, v_nama, v_pada from public.jawatankuasa where id = p_jk;
  if v_school is null or not public.urus_bidang(v_school, v_bidang) then raise exception 'Tiada kebenaran'; end if;
  -- JK diarkib selepas 015: pulihkan hanya jawatan yang dibuang bersama JK; sebelum 015: semua (tingkah laku lama)
  select array_agg(id) into v_ids from public.slot
    where jawatankuasa_id = p_jk and diarkib and (v_pada is null or diarkib_pada = v_pada);
  update public.jawatankuasa set diarkib = false, diarkib_pada = null where id = p_jk;
  update public.slot set diarkib = false, diarkib_pada = null where id = any(coalesce(v_ids, '{}'));
  perform public._pulih_lantikan(v_school, coalesce(v_ids, '{}'));
  perform public._log(v_school, 'arkib', format('Jawatankuasa dipulihkan: %s', v_nama));
end $$;

-- Senarai jawatan yang dibuang satu-satu (JK masih aktif), terbaru dahulu
create or replace function public.senarai_slot_arkib(p_school uuid)
returns table(id uuid, jk_id uuid, jk_nama text, bidang_id uuid, peranan text, label text, bahagian text, guru text, diarkib_pada timestamptz)
language sql stable security definer set search_path = public as $$
  select s.id, j.id, j.nama, j.bidang_id, p.nama, s.label, s.bahagian, g.nama, s.diarkib_pada
  from public.slot s
  join public.jawatankuasa j on j.id = s.jawatankuasa_id and not j.diarkib
  left join public.peranan_jk p on p.id = s.peranan_id
  left join public.guru g on g.id = s.guru_arkib
  where s.school_id = p_school and s.diarkib and public.pengurus_sekolah(p_school)
  order by s.diarkib_pada desc nulls last, j.nama
  limit 300
$$;

create or replace function public.pulih_slot(p_slot uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_school uuid; v_bidang uuid; v_jk text;
begin
  select s.school_id, j.bidang_id, j.nama into v_school, v_bidang, v_jk
    from public.slot s join public.jawatankuasa j on j.id = s.jawatankuasa_id where s.id = p_slot;
  if v_school is null or not public.urus_bidang(v_school, v_bidang) then raise exception 'Tiada kebenaran'; end if;
  update public.slot set diarkib = false, diarkib_pada = null where id = p_slot;
  perform public._pulih_lantikan(v_school, array[p_slot]);
  perform public._log(v_school, 'arkib', format('Jawatan dipulihkan: %s', v_jk));
end $$;

revoke execute on function public.senarai_slot_arkib(uuid), public.pulih_slot(uuid) from public, anon;
grant execute on function public.senarai_slot_arkib(uuid), public.pulih_slot(uuid), public.pulih_jk(uuid) to authenticated;
