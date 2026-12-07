-- 014: Sub-bahagian dalam JK (cth. 3K → Kebersihan / Kesihatan / Keselamatan),
-- jawatan "ahli kumpulan" (Semua Guru, Semua Guru Kelas, ahli panitia …) tanpa lantikan individu,
-- dan seksyen Buku Pengurusan untuk Bab Maklumat Am.
alter table public.slot add column if not exists bahagian text;
alter table public.slot add column if not exists kumpulan text;
alter table public.buku_seksyen add column if not exists bab text;
