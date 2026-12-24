import type { Bidang, JenisKalendar, KalendarHari, Takwim, TakwimBulan } from './types'

/**
 * Takwim Tahunan AGIH360
 *  - Kalendar (penggal, cuti sekolah, cuti umum/negeri, cuti peristiwa) disimpan per sekolah dalam `takwim_kalendar`
 *    dan boleh disunting. Kalendar lalai KPM + cuti negeri dimuat sekali dengan butang "Muat kalendar".
 *  - Hari & minggu persekolahan DIKIRA daripada kalendar itu (bukan diisi tangan).
 *  - Aktiviti diisi oleh PK / SU ikut bidang (lajur takwim) dan terus masuk ke Buku Pengurusan.
 */

export type Kumpulan = 'A' | 'B'
/** Kumpulan A (hujung minggu Jumaat–Sabtu): Kedah, Kelantan, Terengganu. Lain-lain Kumpulan B (Sabtu–Ahad). */
export function kumpulanNegeri(negeri: string | null | undefined): Kumpulan {
  return /kedah|kelantan|terengganu/i.test(negeri ?? '') ? 'A' : 'B'
}

type Entri = Omit<KalendarHari, 'id' | 'tahun'>
const e = (tarikh_mula: string, tarikh_tamat: string, nama: string, jenis: JenisKalendar): Entri => ({ tarikh_mula, tarikh_tamat, nama, jenis })
const s1 = (tarikh: string, nama: string, jenis: JenisKalendar) => e(tarikh, tarikh, nama, jenis)

/**
 * Kalendar Akademik 2027 KPM (Kumpulan B) & cuti umum 2027.
 * Sumber: Kalendar Akademik Tahun 2027 KPM (seperti dilaporkan pendidikan360.my, cikgufren.com — Okt 2026)
 * dan senarai cuti umum 2027 (kalendarcuti.my, publicholidays.com.my, maukerja.my — Nov 2026).
 * Tarikh perayaan Islam ialah anggaran & tertakluk kepada pengisytiharan rasmi — sekolah boleh menyunting.
 */
const LALAI: Record<number, { B?: Entri[]; umum: Entri[]; negeri: Record<string, Entri[]> }> = {
  2027: {
    B: [
      e('2027-01-04', '2027-03-05', 'Penggal 1', 'penggal'),
      e('2027-03-15', '2027-05-21', 'Penggal 1', 'penggal'),
      e('2027-06-07', '2027-08-27', 'Penggal 2', 'penggal'),
      e('2027-09-06', '2027-12-03', 'Penggal 2', 'penggal'),
      e('2027-03-06', '2027-03-14', 'Cuti Penggal 1', 'cuti_sekolah'),
      e('2027-05-22', '2027-06-06', 'Cuti Pertengahan Tahun', 'cuti_sekolah'),
      e('2027-08-28', '2027-09-05', 'Cuti Penggal 2', 'cuti_sekolah'),
      e('2027-12-04', '2027-12-31', 'Cuti Akhir Persekolahan', 'cuti_sekolah'),
      s1('2027-02-05', 'Cuti Tambahan KPM (Tahun Baharu Cina)', 'cuti_tambahan'),
      e('2027-02-08', '2027-02-12', 'Cuti Tambahan KPM (Tahun Baharu Cina)', 'cuti_tambahan'),
      e('2027-05-18', '2027-05-19', 'Cuti Tambahan KPM (Hari Raya Haji)', 'cuti_tambahan'),
      s1('2027-05-21', 'Cuti Tambahan KPM (Hari Wesak)', 'cuti_tambahan'),
      s1('2027-10-27', 'Cuti Tambahan KPM (Deepavali)', 'cuti_tambahan'),
      s1('2027-10-29', 'Cuti Tambahan KPM (Deepavali)', 'cuti_tambahan'),
    ],
    umum: [
      s1('2027-02-06', 'Tahun Baharu Cina', 'cuti_umum'),
      s1('2027-02-07', 'Tahun Baharu Cina (Hari Kedua)', 'cuti_umum'),
      s1('2027-02-08', 'Cuti Ganti Tahun Baharu Cina', 'cuti_umum'),
      s1('2027-03-10', 'Hari Raya Aidilfitri', 'cuti_umum'),
      s1('2027-03-11', 'Hari Raya Aidilfitri (Hari Kedua)', 'cuti_umum'),
      s1('2027-05-01', 'Hari Pekerja', 'cuti_umum'),
      s1('2027-05-17', 'Hari Raya Haji', 'cuti_umum'),
      s1('2027-05-20', 'Hari Wesak', 'cuti_umum'),
      s1('2027-06-06', 'Awal Muharram', 'cuti_umum'),
      s1('2027-06-07', 'Hari Keputeraan Rasmi Yang di-Pertuan Agong', 'cuti_umum'),
      s1('2027-08-15', 'Maulidur Rasul', 'cuti_umum'),
      s1('2027-08-16', 'Cuti Ganti Maulidur Rasul', 'cuti_umum'),
      s1('2027-08-31', 'Hari Kebangsaan', 'cuti_umum'),
      s1('2027-09-16', 'Hari Malaysia', 'cuti_umum'),
      s1('2027-10-28', 'Hari Deepavali', 'cuti_umum'),
      s1('2027-12-25', 'Hari Krismas', 'cuti_umum'),
    ],
    negeri: {
      Perak: [
        s1('2027-01-01', 'Tahun Baharu', 'cuti_negeri'),
        s1('2027-01-22', 'Hari Thaipusam', 'cuti_negeri'),
        s1('2027-02-24', 'Hari Nuzul Al-Quran', 'cuti_negeri'),
        s1('2027-11-05', 'Hari Keputeraan Sultan Perak', 'cuti_negeri'),
      ],
    },
  },
}

/** Kalendar lalai untuk tahun & negeri, atau null jika tiada data. */
export function kalendarLalai(tahun: number, negeri: string | null | undefined): { entri: Entri[]; nota: string[] } | null {
  const L = LALAI[tahun]
  if (!L) return null
  const kump = kumpulanNegeri(negeri)
  const sekolah = kump === 'B' ? L.B : undefined
  if (!sekolah) return null
  const nm = Object.keys(L.negeri).find((n) => new RegExp(n, 'i').test(negeri ?? ''))
  const nota: string[] = []
  if (!nm) nota.push(`Cuti negeri ${negeri || '(negeri tidak ditetapkan)'} belum ada dalam AGIH360 — tambah sendiri.`)
  return { entri: [...sekolah, ...L.umum, ...(nm ? L.negeri[nm] : [])], nota }
}

// ───────────────────────── Tarikh (tanpa zon waktu) ─────────────────────────
export const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu']
export const BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember']
const pad = (n: number) => String(n).padStart(2, '0')
export const isoTarikh = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`
const keUTC = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) }
const dariUTC = (t: number) => { const x = new Date(t); return isoTarikh(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate()) }
export const tambahHari = (iso: string, n: number) => dariUTC(keUTC(iso) + n * 864e5)
export const hariMinggu = (iso: string) => new Date(keUTC(iso)).getUTCDay()
export const formatTarikh = (iso: string, panjang = false) => {
  const [y, m, d] = iso.split('-').map(Number)
  return panjang ? `${d} ${BULAN[m - 1]} ${y}` : `${d} ${BULAN[m - 1].slice(0, 3)}`
}

// ───────────────────────── Pengiraan hari & minggu persekolahan ─────────────────────────
export type StatusHari = 'sekolah' | 'hujung' | 'cuti' | 'luar'
export interface InfoHari {
  tarikh: string
  hari: number            // 0 = Ahad
  status: StatusHari       // luar = di luar penggal (bukan cuti bernama)
  label: string[]          // nama cuti / penggal / ganti
  jenisCuti?: JenisKalendar
  minggu?: number          // nombor minggu persekolahan (Minggu 1..N)
  hariKe?: number          // hari persekolahan ke-N
  awalMinggu?: boolean     // hari pertama minggu persekolahan (untuk paparan nombor minggu)
}

const KEUTAMAAN: JenisKalendar[] = ['cuti_umum', 'cuti_negeri', 'cuti_peristiwa', 'cuti_tambahan', 'cuti_sekolah']

/** Kira status setiap hari dalam setahun daripada kalendar sekolah. */
export function binaHari(tahun: number, kalendar: KalendarHari[], kumpulan: Kumpulan = 'B'): InfoHari[] {
  const hujung = kumpulan === 'A' ? [5, 6] : [6, 0]
  const mulaMinggu = kumpulan === 'A' ? 0 : 1 // A: Ahad, B: Isnin
  const k = kalendar.filter((x) => x.tahun === tahun)
  const dalam = (t: string, x: KalendarHari) => t >= x.tarikh_mula && t <= x.tarikh_tamat
  const out: InfoHari[] = []
  let hariKe = 0
  for (let t = `${tahun}-01-01`; t <= `${tahun}-12-31`; t = tambahHari(t, 1)) {
    const hr = hariMinggu(t)
    const kena = k.filter((x) => dalam(t, x))
    const penggal = kena.find((x) => x.jenis === 'penggal')
    const ganti = kena.find((x) => x.jenis === 'hari_sekolah')
    const cuti = KEUTAMAAN.map((j) => kena.filter((x) => x.jenis === j)).flat()
    let status: StatusHari
    if (ganti) status = 'sekolah'
    else if (cuti.length) status = 'cuti'
    else if (hujung.includes(hr)) status = 'hujung'
    else if (penggal) status = 'sekolah'
    else status = 'luar'
    const info: InfoHari = { tarikh: t, hari: hr, status, label: [...cuti.map((x) => x.nama), ...(ganti ? [ganti.nama] : [])].filter((v, i, a) => a.indexOf(v) === i), jenisCuti: cuti[0]?.jenis }
    if (status === 'sekolah') info.hariKe = ++hariKe
    out.push(info)
  }
  // Minggu persekolahan: hanya minggu yang ada sekurang-kurangnya SATU hari persekolahan diberi nombor
  // (minggu cuti penggal & minggu yang cuti sepenuhnya tidak dikira).
  let minggu = 0, kumpul: InfoHari[] = []
  const tutup = () => {
    if (kumpul.some((h) => h.status === 'sekolah')) {
      minggu++
      for (const h of kumpul) h.minggu = minggu
      const awal = kumpul.find((h) => !hujung.includes(h.hari)) ?? kumpul[0]
      awal.awalMinggu = true
    }
    kumpul = []
  }
  for (const h of out) { if (h.hari === mulaMinggu) tutup(); kumpul.push(h) }
  tutup()
  return out
}

export interface Ringkasan { hariSekolah: number; minggu: number; hariCuti: number; mula: string | null; akhir: string | null }
export function ringkasTakwim(hari: InfoHari[]): Ringkasan {
  const sek = hari.filter((h) => h.status === 'sekolah')
  const mula = sek[0]?.tarikh ?? null, akhir = sek[sek.length - 1]?.tarikh ?? null
  return {
    hariSekolah: sek.length,
    minggu: Math.max(0, ...hari.map((h) => h.minggu ?? 0)),
    // Hari bekerja (bukan hujung minggu) yang bercuti, dalam tempoh sesi (hari sekolah pertama → terakhir)
    hariCuti: mula ? hari.filter((h) => h.status === 'cuti' && h.tarikh > mula && h.tarikh < akhir! && ![0, 6].includes(h.hari)).length : 0,
    mula, akhir,
  }
}

/** Aktiviti yang jatuh pada tarikh (termasuk aktiviti berjulat). */
export function aktivitiPada(takwim: Takwim[], tarikh: string, bidangId: string | null) {
  return takwim.filter((a) => a.bidang_id === bidangId && tarikh >= a.tarikh && tarikh <= (a.tarikh_tamat || a.tarikh))
    .sort((a, b) => a.susunan - b.susunan || a.aktiviti.localeCompare(b.aktiviti))
}

/** Teks aktiviti untuk sel: aktiviti berjulat ditanda julatnya pada hari pertama, "(samb.)" pada hari seterusnya. */
export function teksAktiviti(a: Takwim, tarikh: string) {
  if (!a.tarikh_tamat || a.tarikh_tamat === a.tarikh) return a.aktiviti
  return tarikh === a.tarikh ? `${a.aktiviti} (${formatTarikh(a.tarikh)}–${formatTarikh(a.tarikh_tamat)})` : `${a.aktiviti} (samb.)`
}

export const WARNA_JENIS: Record<JenisKalendar, { label: string; bg: string; teks: string; titik: string; hex: string }> = {
  penggal: { label: 'Penggal persekolahan', bg: 'bg-white', teks: 'text-navy-700', titik: 'bg-brand-500', hex: 'FFFFFF' },
  cuti_sekolah: { label: 'Cuti sekolah', bg: 'bg-sky-50', teks: 'text-sky-700', titik: 'bg-sky-500', hex: 'E0F2FE' },
  cuti_tambahan: { label: 'Cuti tambahan KPM', bg: 'bg-violet-50', teks: 'text-violet-700', titik: 'bg-violet-500', hex: 'EDE9FE' },
  cuti_umum: { label: 'Cuti umum', bg: 'bg-rose-50', teks: 'text-rose-700', titik: 'bg-rose-500', hex: 'FFE4E6' },
  cuti_negeri: { label: 'Cuti negeri', bg: 'bg-amber-50', teks: 'text-amber-700', titik: 'bg-amber-500', hex: 'FEF3C7' },
  cuti_peristiwa: { label: 'Cuti peristiwa', bg: 'bg-emerald-50', teks: 'text-emerald-700', titik: 'bg-emerald-500', hex: 'D1FAE5' },
  hari_sekolah: { label: 'Hari sekolah ganti', bg: 'bg-lime-50', teks: 'text-lime-700', titik: 'bg-lime-500', hex: 'ECFCCB' },
}

// ───────────────────────── Data untuk Buku / eksport ─────────────────────────
export interface BarisTakwim { info: InfoHari; sel: string[][] }  // sel[i] = aktiviti bagi lajur bidang i
export interface BulanTakwim { bulan: number; nama: string; baris: BarisTakwim[]; tema?: string }

export function binaBulanTakwim(tahun: number, hari: InfoHari[], takwim: Takwim[], bidang: Bidang[], temaBulan: TakwimBulan[] = []): BulanTakwim[] {
  return BULAN.map((nama, bulan) => ({
    bulan, nama, tema: temaBulan.find((t) => t.tahun === tahun && t.bulan === bulan + 1)?.tema || undefined,
    baris: hari.filter((h) => Number(h.tarikh.slice(5, 7)) === bulan + 1 && h.tarikh.startsWith(String(tahun)))
      .map((info) => ({ info, sel: bidang.map((b) => aktivitiPada(takwim, info.tarikh, b.id).map((a) => teksAktiviti(a, info.tarikh))) })),
  }))
}

/** Adakah takwim berisi (ada kalendar atau aktiviti) — untuk masukkan ke Buku Pengurusan. */
export const adaTakwim = (kalendar: KalendarHari[], takwim: Takwim[], tahun: number) =>
  kalendar.some((x) => x.tahun === tahun) || takwim.some((x) => x.tahun === tahun)

/** Eksport Excel: satu helaian setiap bulan, format TAKWIM TAHUNAN (Tarikh · Hari · Minggu · lajur bidang). */
export async function keExcelTakwim(namaSekolah: string, tahun: number, bulan: BulanTakwim[], bidang: Bidang[]) {
  const E = (await import('exceljs')).default
  const wb = new E.Workbook()
  wb.creator = 'AGIH360'
  const NAVY = 'FF0B1F3A'
  const garis = { style: 'thin' as const, color: { argb: 'FF8A9FBD' } }
  const kotak = { top: garis, bottom: garis, left: garis, right: garis }
  for (const b of bulan) {
    const ws = wb.addWorksheet(b.nama.toUpperCase(), { views: [{ state: 'frozen', ySplit: 4 }], pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } })
    const n = 4 + bidang.length
    ws.columns = [{ width: 8 }, { width: 10 }, { width: 9 }, { width: 22 }, ...bidang.map(() => ({ width: 30 }))]
    ws.mergeCells(1, 1, 1, n); ws.getCell(1, 1).value = `TAKWIM TAHUNAN ${namaSekolah.toUpperCase()} SESI ${tahun}`
    ws.getCell(1, 1).font = { bold: true, size: 14 }; ws.getCell(1, 1).alignment = { horizontal: 'center' }
    ws.mergeCells(2, 1, 2, n); ws.getCell(2, 1).value = b.nama.toUpperCase(); ws.getCell(2, 1).font = { bold: true, size: 12 }
    if (b.tema) { ws.mergeCells(3, 1, 3, n); ws.getCell(3, 1).value = `TEMA / PROGRAM: ${b.tema.replace(/\n+/g, ' · ')}`; ws.getCell(3, 1).font = { bold: true, italic: true, size: 11, color: { argb: 'FF9A3412' } } }
    const kep = ws.getRow(4)
    kep.values = ['TARIKH', 'HARI', 'MINGGU', 'CUTI / CATATAN', ...bidang.map((x) => x.nama.toUpperCase())]
    kep.eachCell((c) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; c.border = kotak; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true } })
    for (const r of b.baris) {
      const h = r.info
      const row = ws.addRow([Number(h.tarikh.slice(8)), HARI[h.hari], h.awalMinggu ? `M${h.minggu}` : '', h.label.join('; '), ...r.sel.map((s) => s.join('\n'))])
      const isi = h.status === 'cuti' ? (WARNA_JENIS[h.jenisCuti ?? 'cuti_sekolah'].hex) : h.status === 'hujung' || h.status === 'luar' ? 'F1F5F9' : null
      row.eachCell({ includeEmpty: true }, (c, i) => {
        c.border = kotak; c.font = { size: 10, bold: i <= 3 && h.status === 'sekolah' ? false : undefined, color: h.status === 'hujung' ? { argb: 'FF94A3B8' } : undefined }
        c.alignment = { vertical: 'top', wrapText: true, horizontal: i <= 3 ? 'center' : 'left' }
        if (isi) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + isi } }
      })
    }
  }
  const buf = await wb.xlsx.writeBuffer()
  const { saveAs } = await import('file-saver')
  saveAs(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `TAKWIM ${tahun} — ${namaSekolah}.xlsx`)
}

// ───────────────────────── Senarai Minggu Akademik ─────────────────────────
export interface MingguAkademik {
  minggu: number
  mula: string          // hari bekerja pertama minggu tersebut
  tamat: string         // hari bekerja terakhir minggu tersebut
  hariSekolah: number
  penggal: string | null
  catatan: string[]     // cuti dalam minggu (hari bekerja)
}

/** Senarai minggu persekolahan (M1..Mn) berdasarkan kalendar takwim. */
export function senaraiMinggu(hari: InfoHari[], kalendar: KalendarHari[], tahun: number, kumpulan: Kumpulan = 'B'): MingguAkademik[] {
  const hujung = kumpulan === 'A' ? [5, 6] : [6, 0]
  const penggal = kalendar.filter((x) => x.tahun === tahun && x.jenis === 'penggal').sort((a, b) => a.tarikh_mula.localeCompare(b.tarikh_mula))
  const out = new Map<number, MingguAkademik>()
  for (const h of hari) {
    if (!h.minggu || (hujung.includes(h.hari) && h.status !== 'sekolah')) continue
    let m = out.get(h.minggu)
    if (!m) {
      const p = penggal.findIndex((x) => h.tarikh >= x.tarikh_mula && h.tarikh <= x.tarikh_tamat)
      m = { minggu: h.minggu, mula: h.tarikh, tamat: h.tarikh, hariSekolah: 0, penggal: p >= 0 ? penggal[p].nama : null, catatan: [] }
      out.set(h.minggu, m)
    }
    m.tamat = h.tarikh
    if (h.status === 'sekolah') m.hariSekolah++
    if (h.status === 'cuti') for (const l of h.label) if (!m.catatan.includes(l)) m.catatan.push(l)
  }
  return [...out.values()]
}

export const julatTarikh = (a: string, b: string) => {
  const [, ma] = a.split('-').map(Number), [yb, mb] = b.split('-').map(Number)
  if (a === b) return formatTarikh(a, true)
  return ma === mb ? `${Number(a.slice(8))} – ${Number(b.slice(8))} ${BULAN[mb - 1]} ${yb}` : `${formatTarikh(a)} – ${formatTarikh(b, true)}`
}

/** Eksport Excel senarai minggu akademik. */
export async function keExcelMinggu(namaSekolah: string, tahun: number, minggu: MingguAkademik[]) {
  const E = (await import('exceljs')).default
  const wb = new E.Workbook()
  wb.creator = 'AGIH360'
  const ws = wb.addWorksheet(`MINGGU ${tahun}`, { views: [{ state: 'frozen', ySplit: 4 }], pageSetup: { orientation: 'portrait', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } })
  const garis = { style: 'thin' as const, color: { argb: 'FF8A9FBD' } }
  const kotak = { top: garis, bottom: garis, left: garis, right: garis }
  ws.columns = [{ width: 9 }, { width: 14 }, { width: 14 }, { width: 28 }, { width: 10 }, { width: 18 }, { width: 44 }]
  ws.mergeCells(1, 1, 1, 7); ws.getCell(1, 1).value = `KALENDAR MINGGU AKADEMIK SESI ${tahun}`
  ws.getCell(1, 1).font = { bold: true, size: 14 }; ws.getCell(1, 1).alignment = { horizontal: 'center' }
  ws.mergeCells(2, 1, 2, 7); ws.getCell(2, 1).value = namaSekolah.toUpperCase()
  ws.getCell(2, 1).font = { bold: true, size: 11 }; ws.getCell(2, 1).alignment = { horizontal: 'center' }
  const kep = ws.getRow(4)
  kep.values = ['MINGGU', 'MULA', 'TAMAT', 'TARIKH', 'HARI SEKOLAH', 'PENGGAL', 'CATATAN / CUTI']
  kep.eachCell((c) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B1F3A' } }; c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; c.border = kotak })
  let lepas: string | null = null
  for (const m of minggu) {
    const tukar = m.penggal !== lepas; lepas = m.penggal
    const r = ws.addRow([`M${m.minggu}`, formatTarikh(m.mula, true), formatTarikh(m.tamat, true), julatTarikh(m.mula, m.tamat), m.hariSekolah, m.penggal ?? '', m.catatan.join('; ')])
    r.eachCell({ includeEmpty: true }, (c, i) => {
      c.border = { ...kotak, ...(tukar ? { top: { style: 'medium' as const, color: { argb: 'FF0B1F3A' } } } : {}) }
      c.alignment = { vertical: 'middle', horizontal: i <= 3 || i === 5 ? 'center' : 'left', wrapText: true }
      if (m.catatan.length) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: m.hariSekolah === 0 ? 'FFFFE4E6' : 'FFFEF3C7' } }
    })
    r.getCell(1).font = { bold: true }
  }
  const jum = ws.addRow(['', '', '', 'JUMLAH', minggu.reduce((a, m) => a + m.hariSekolah, 0), `${minggu.length} minggu`, ''])
  jum.font = { bold: true }
  const buf = await wb.xlsx.writeBuffer()
  const { saveAs } = await import('file-saver')
  saveAs(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `MINGGU AKADEMIK ${tahun} — ${namaSekolah}.xlsx`)
}
