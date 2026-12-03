-- AGIH360 013: Takwim Tahunan.
--  takwim_kalendar = penggal, cuti sekolah/umum/negeri/peristiwa & hari sekolah ganti (per sekolah, boleh disunting)
--  takwim          = aktiviti ikut bidang (lajur takwim), diisi PK / SU bidang masing-masing → terus ke Buku Pengurusan

create table if not exists public.takwim_kalendar (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.sekolah(id) on delete cascade,
  tahun int not null check (tahun between 2020 and 2100),
  tarikh_mula date not null,
  tarikh_tamat date not null,
  nama text not null check (length(nama) between 1 and 200),
  jenis text not null check (jenis in ('penggal','cuti_sekolah','cuti_tambahan','cuti_umum','cuti_negeri','cuti_peristiwa','hari_sekolah')),
  check (tarikh_tamat >= tarikh_mula and tarikh_tamat - tarikh_mula <= 366)
);
create index if not exists takwim_kalendar_sekolah on public.takwim_kalendar(school_id, tahun);

create table if not exists public.takwim (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.sekolah(id) on delete cascade,
  tahun int not null check (tahun between 2020 and 2100),
  tarikh date not null,
  tarikh_tamat date,
  bidang_id uuid references public.bidang(id) on delete cascade,
  aktiviti text not null check (length(aktiviti) between 1 and 500),
  susunan int not null default 0,
  dikemaskini timestamptz not null default now(),
  check (tarikh_tamat is null or (tarikh_tamat >= tarikh and tarikh_tamat - tarikh <= 366))
);
create index if not exists takwim_sekolah on public.takwim(school_id, tahun, tarikh);

-- Admin/GB: semua lajur. PK/SU: lajur bidang sendiri (atau semua jika tiada bidang ditetapkan).
create or replace function public.urus_takwim(p_school uuid, p_bidang uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.sekolah_aktif(p_school) and exists(
    select 1 from public.ahli a where a.user_id = (select auth.uid()) and a.school_id = p_school
      and (a.peranan in ('admin','gb')
        or (a.peranan in ('pk','su') and (a.bidang_id is null or a.bidang_id = p_bidang)))
  ) and (p_bidang is null or exists(select 1 from public.bidang b where b.id = p_bidang and b.school_id = p_school))
$$;

alter table public.takwim enable row level security;
create policy takwim_baca on public.takwim for select using (public.ahli_sekolah(school_id));
create policy takwim_tambah on public.takwim for insert with check (public.urus_takwim(school_id, bidang_id));
create policy takwim_ubah on public.takwim for update using (public.urus_takwim(school_id, bidang_id)) with check (public.urus_takwim(school_id, bidang_id));
create policy takwim_buang on public.takwim for delete using (public.urus_takwim(school_id, bidang_id));

-- Kalendar (cuti & penggal): pengurus dokumen (admin, GB, PK, SU)
alter table public.takwim_kalendar enable row level security;
create policy takwim_kalendar_baca on public.takwim_kalendar for select using (public.ahli_sekolah(school_id));
create policy takwim_kalendar_tambah on public.takwim_kalendar for insert with check (public.urus_dokumen(school_id));
create policy takwim_kalendar_ubah on public.takwim_kalendar for update using (public.urus_dokumen(school_id)) with check (public.urus_dokumen(school_id));
create policy takwim_kalendar_buang on public.takwim_kalendar for delete using (public.urus_dokumen(school_id));

grant select, insert, update, delete on public.takwim, public.takwim_kalendar to authenticated;
