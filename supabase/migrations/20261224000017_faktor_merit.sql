-- 017: Merit tambahan (gandaan) bagi JK atau jawatan tertentu, cth. Penyelaras RMT ×1.5.
-- Mata jawatan = faktor tahap × berat peranan × faktor tempoh × merit JK × merit jawatan.
alter table public.jawatankuasa add column if not exists faktor_merit numeric(4,2) not null default 1 check (faktor_merit between 0.1 and 5);
alter table public.slot add column if not exists faktor_merit numeric(4,2) not null default 1 check (faktor_merit between 0.1 and 5);
