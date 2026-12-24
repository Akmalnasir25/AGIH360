export type JenisSekolah = 'SK' | 'SMK'
export type Peranan = 'admin' | 'gb' | 'pk' | 'su' | 'guru'
export type StatusGuru = 'aktif' | 'cuti' | 'bertukar'

export interface Sekolah {
  id: string
  kod: string
  nama: string
  jenis: JenisSekolah
  alamat: string | null
  daerah: string | null
  negeri: string | null
  logo_url: string | null
  /** Imej kepala surat penuh (data URL) — untuk cetakan */
  kepala_surat?: string | null
  /** Pilihan reka bentuk Buku Pengurusan (lihat lib/tema.ts) */
  reka_buku?: unknown
  telefon?: string | null
  faks?: string | null
  /** E-mel rasmi sekolah (lalai: KOD@moe.edu.my) */
  emel?: string | null
  nama_ketua: string | null
  jawatan_ketua: string | null
  tahun_semasa: number
}

export interface Tetapan {
  school_id: string
  w_mengajar: number
  ambang_tinggi: number
  ambang_rendah: number
  faktor_peperiksaan: number
  minit_semasa: number
  had_jawatan: number
  guna_faktor_gred: boolean
}

export interface Tahap { id: string; nama: string; faktor: number; susunan: number }
export interface PerananJK { id: string; nama: string; berat: number; susunan: number }
export interface Tempoh { id: string; nama: string; faktor: number; susunan: number }
export interface Gred { id: string; kod: string; peranan: string | null; faktor: number; susunan: number }
export interface Bidang { id: string; nama: string; warna: string; susunan: number }

export interface Guru {
  id: string
  nama: string
  emel: string | null
  telefon: string | null
  gred_id: string | null
  masa_seminggu: number
  kelas_peperiksaan: boolean
  status: StatusGuru
  dikecualikan: boolean
  tag: string | null
  kepakaran: string | null
}

export interface Jawatankuasa {
  id: string
  bidang_id: string
  nama: string
  tahap_id: string
  tempoh_id: string
  wajib: boolean
  catatan: string | null
  susunan: number
  bidang_tugas?: string | null
  /** Kod MySG (JR01…/JM01…) jika ada */
  kod?: string | null
  /** Merit tambahan (gandaan) bagi semua jawatan dalam JK — lalai 1 */
  faktor_merit?: number
}

export interface Slot {
  id: string
  jawatankuasa_id: string
  peranan_id: string
  label: string | null
  susunan: number
  /** Sub-bahagian dalam JK (cth. "Kebersihan") — jawatan berturutan dengan bahagian sama dikumpul di bawah satu tajuk */
  bahagian?: string | null
  /** Jawatan ahli kumpulan (tiada lantikan individu): lihat lib/kumpulan.ts */
  kumpulan?: string | null
  /** Merit tambahan (gandaan) bagi jawatan ini sahaja — lalai 1 */
  faktor_merit?: number
}

export interface Lantikan {
  id: string
  tahun: number
  slot_id: string
  guru_id: string
  /** Snapshot nama pada masa lantikan — untuk sejarah merentas tahun */
  jk_nama?: string | null
  peranan_nama?: string | null
  bidang_nama?: string | null
}

export type JenisTugasLuar = 'relief' | 'jurulatih' | 'pemeriksa' | 'luar' | 'lain'
export interface TugasLuar { id: string; guru_id: string; tahun: number; jenis: JenisTugasLuar; keterangan: string; nilai: number }

export type StatusAgihan = 'draf' | 'semakan' | 'lulus' | 'muktamad'
export interface Kelulusan { status: StatusAgihan; catatan: string | null; dikemaskini: string | null }

export interface LogAudit { id: string | number; masa: string; pengguna: string | null; tindakan: string; butiran: string | null }

/** Seksyen Bab Pengenalan dalam Buku Pengurusan */
export interface SeksyenBuku { id: string; tajuk: string; isi: string | null; imej: string | null; susunan: number; /** null = Bahagian A; selainnya bab bidang tersebut */ bidang_id?: string | null; /** 'am' = Bab Maklumat Am (bab terakhir) */ bab?: string | null }

/** Aktiviti takwim — satu baris setiap aktiviti, ikut bidang (lajur takwim). */
/** Tema / program bulanan takwim (cth. "Bulan Bahasa"), bulan = 1..12. */
export interface TakwimBulan { id: string; tahun: number; bulan: number; tema: string }
export interface Takwim { id: string; tahun: number; tarikh: string; tarikh_tamat: string | null; bidang_id: string | null; aktiviti: string; susunan: number }
/** Jenis hari khas kalendar: penggal (julat hari persekolahan), cuti, atau ganti (hari sekolah ganti). */
export type JenisKalendar = 'penggal' | 'cuti_sekolah' | 'cuti_tambahan' | 'cuti_umum' | 'cuti_negeri' | 'cuti_peristiwa' | 'hari_sekolah'
export interface KalendarHari { id: string; tahun: number; tarikh_mula: string; tarikh_tamat: string; nama: string; jenis: JenisKalendar }

export interface MaklumBalas { id: string; guru_id: string; tahun: number; mesej: string; status: 'baru' | 'selesai'; balasan: string | null; dicipta: string }

/** Semua data satu sekolah untuk satu tahun — dimuat sekali, dikira di pelayar. */
export interface DataSekolah {
  sekolah: Sekolah
  tetapan: Tetapan
  tahap: Tahap[]
  peranan: PerananJK[]
  tempoh: Tempoh[]
  gred: Gred[]
  bidang: Bidang[]
  guru: Guru[]
  jawatankuasa: Jawatankuasa[]
  slot: Slot[]
  /** Lantikan tahun semasa DAN beberapa tahun lepas (sejarah) — tapis ikut tahun! */
  lantikan: Lantikan[]
  tugasLuar: TugasLuar[]
  kelulusan: Kelulusan
  log: LogAudit[]
  maklumBalas: MaklumBalas[]
  buku: SeksyenBuku[]
  /** Takwim tahun semasa (kosong jika jadual belum wujud) */
  takwim: Takwim[]
  kalendar: KalendarHari[]
  /** Tema / program bulanan (kosong jika jadual belum wujud — migrasi 016) */
  takwimBulan?: TakwimBulan[]
}
