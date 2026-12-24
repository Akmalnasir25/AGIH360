-- 016: Tema / program bulanan takwim (cth. "Bulan Bahasa") — satu baris setiap bulan.
create table if not exists public.takwim_bulan (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.sekolah(id) on delete cascade,
  tahun int not null check (tahun between 2020 and 2100),
  bulan int not null check (bulan between 1 and 12),
  tema text not null check (length(tema) between 1 and 500),
  unique (school_id, tahun, bulan)
);

alter table public.takwim_bulan enable row level security;
drop policy if exists takwim_bulan_baca on public.takwim_bulan;
drop policy if exists takwim_bulan_tambah on public.takwim_bulan;
drop policy if exists takwim_bulan_ubah on public.takwim_bulan;
drop policy if exists takwim_bulan_buang on public.takwim_bulan;
create policy takwim_bulan_baca on public.takwim_bulan for select using (public.ahli_sekolah(school_id));
create policy takwim_bulan_tambah on public.takwim_bulan for insert with check (public.urus_dokumen(school_id));
create policy takwim_bulan_ubah on public.takwim_bulan for update using (public.urus_dokumen(school_id)) with check (public.urus_dokumen(school_id));
create policy takwim_bulan_buang on public.takwim_bulan for delete using (public.urus_dokumen(school_id));

grant select, insert, update, delete on public.takwim_bulan to authenticated;
