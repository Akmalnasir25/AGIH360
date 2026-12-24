import { LABEL_STATUS, type Konteks, type StatusBeban } from './indeks'
import type { Bidang, Guru } from './types'

/**
 * Paparan "Kabinet": satu baris setiap guru, lajur ikut bidang → Ketua · SU · AJK.
 * Meniru format "KABINET 20xx" (helaian TUGAS + SUBJEK AJAR) yang biasa digunakan sekolah.
 */

export type KelasPeranan = 'ketua' | 'su' | 'ajk'

/** Kelaskan nama peranan JK ke lajur Ketua / SU / AJK. */
export function kelasPeranan(nama: string): KelasPeranan {
  const n = nama.trim().toLowerCase()
  if (/setiausaha|^su\b|^p\.?\s*su\b/.test(n)) return 'su'
  if (/naib|penolong|timbalan/.test(n)) return 'ajk'
  if (/pengerusi|^ketua|penyelaras|penasihat|pengurus|^kapten/.test(n)) return 'ketua'
  return 'ajk'
}

/** Ringkaskan nama JK untuk sel jadual: buang awalan "JK", "Jawatankuasa", "Panitia" berulang dsb. */
export function namaPendekJK(nama: string) {
  return nama.replace(/^(jawatankuasa|jk)\s+/i, '').replace(/\s+/g, ' ').trim()
}

export interface SelKabinet { ketua: string[]; su: string[]; ajk: string[] }
export interface BarisKabinet {
  g: Guru
  gred: string
  sesi: string
  subjek: string[]
  /** bidang_id → sel */
  sel: Map<string, SelKabinet>
  jumlah: number
  /** Status beban (Terbeban / Seimbang / Kurang …) & indeks — null bagi staf / tidak dikira */
  beban: StatusBeban | null
  indeks: number | null
}

export const sesiGuru = (g: Guru) => /sesi\s+petang/i.test(g.tag ?? '') ? 'Petang' : /sesi\s+pagi/i.test(g.tag ?? '') ? 'Pagi' : ''
export const stafSokongan = (g: Guru) => /staf sokongan/i.test(g.tag ?? '')
export const pecahSubjek = (s: string | null) => (s ?? '').split(/[,;/\n]+/).map((x) => x.trim()).filter(Boolean)

export function binaKabinet(k: Konteks, opsyen: { termasukStaf?: boolean } = {}): { bidang: Bidang[]; baris: BarisKabinet[] } {
  const d = k.data
  const bidang = [...d.bidang].sort((a, b) => a.susunan - b.susunan)
  const jk = new Map(d.jawatankuasa.map((j) => [j.id, j]))
  const peranan = new Map(d.peranan.map((p) => [p.id, p.nama]))
  const slot = new Map(d.slot.map((s) => [s.id, s]))
  const gred = new Map(d.gred.map((x) => [x.id, x.kod]))
  const susunJK = (a: string, b: string) => a.localeCompare(b, 'ms')

  const baris = d.guru
    .filter((g) => g.status === 'aktif' && (opsyen.termasukStaf || !stafSokongan(g)))
    .map((g) => {
      const sel = new Map<string, SelKabinet>(bidang.map((b) => [b.id, { ketua: [], su: [], ajk: [] }]))
      let jumlah = 0
      for (const sid of k.lantikanGuru.get(g.id) ?? []) {
        const s = slot.get(sid); const j = s && jk.get(s.jawatankuasa_id)
        if (!s || !j) continue
        const c = sel.get(j.bidang_id); if (!c) continue
        const nama = namaPendekJK(j.nama)
        const kelas = kelasPeranan(peranan.get(s.peranan_id) ?? s.label ?? '')
        if (!c[kelas].includes(nama)) c[kelas].push(nama)
        jumlah++
      }
      for (const c of sel.values()) { c.ketua.sort(susunJK); c.su.sort(susunJK); c.ajk.sort(susunJK) }
      return { g, gred: g.gred_id ? gred.get(g.gred_id) ?? '' : '', sesi: sesiGuru(g), subjek: pecahSubjek(g.kepakaran), sel, jumlah, beban: k.hasil.get(g.id)?.status ?? null, indeks: k.hasil.get(g.id)?.indeks ?? null }
    })
    .sort((a, b) => (a.sesi || 'z').localeCompare(b.sesi || 'z') || a.g.nama.localeCompare(b.g.nama, 'ms'))
  return { bidang, baris }
}

const WARNA_EXCEL: Record<string, string> = {
  indigo: 'FFE0E7FF', sky: 'FFE0F2FE', emerald: 'FFD1FAE5', amber: 'FFFEF3C7', rose: 'FFFFE4E6', violet: 'FFEDE9FE', slate: 'FFE2E8F0',
}

/** Eksport Excel format KABINET: helaian TUGAS (Ketua/SU/AJK ikut bidang) + SUBJEK AJAR. */
export async function keExcelKabinet(namaSekolah: string, tahun: number, bidang: Bidang[], baris: BarisKabinet[]) {
  const E = (await import('exceljs')).default
  const wb = new E.Workbook()
  wb.creator = 'AGIH360'
  const NAVY = 'FF0B1F3A'
  const garis = { style: 'thin' as const, color: { argb: 'FF8A9FBD' } }
  const kotak = { top: garis, bottom: garis, left: garis, right: garis }
  const tengah = { vertical: 'middle' as const, horizontal: 'center' as const, wrapText: true }
  const atas = { vertical: 'top' as const, wrapText: true }

  // ── Helaian TUGAS
  const ws = wb.addWorksheet('TUGAS', { views: [{ state: 'frozen', xSplit: 2, ySplit: 5 }], pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } })
  const bilLajur = 2 + bidang.length * 3 + 4
  ws.columns = [{ width: 5 }, { width: 38 }, ...bidang.flatMap(() => [{ width: 24 }, { width: 24 }, { width: 9 }]), { width: 9 }, { width: 8 }, { width: 10 }, { width: 16 }]
  ws.mergeCells(1, 1, 1, bilLajur)
  ws.getCell(1, 1).value = `KABINET ${tahun} — ${namaSekolah.toUpperCase()}`
  ws.getCell(1, 1).font = { bold: true, size: 14 }
  ws.getCell(1, 1).alignment = { horizontal: 'center' }
  ws.mergeCells(2, 1, 2, bilLajur)
  ws.getCell(2, 1).value = 'Dijana oleh AGIH360. AJK = bilangan jawatankuasa yang dianggotai sebagai ahli.'
  ws.getCell(2, 1).font = { italic: true, size: 9, color: { argb: 'FF5B7499' } }

  const r3 = 3, r4 = 4
  const kepala = (r: number, c: number, v: string, warna = NAVY, putih = true) => {
    const cell = ws.getCell(r, c); cell.value = v
    cell.font = { bold: true, size: 10, color: { argb: putih ? 'FFFFFFFF' : NAVY } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: warna } }
    cell.alignment = tengah; cell.border = kotak
  }
  ws.mergeCells(r3, 1, r4 + 1, 1); kepala(r3, 1, 'BIL')
  ws.mergeCells(r3, 2, r4 + 1, 2); kepala(r3, 2, 'NAMA')
  bidang.forEach((b, i) => {
    const c = 3 + i * 3, w = WARNA_EXCEL[b.warna] ?? WARNA_EXCEL.slate
    ws.mergeCells(r3, c, r3, c + 2); kepala(r3, c, b.nama.toUpperCase(), w, false)
    ;[['KETUA / PENGERUSI', 0], ['SETIAUSAHA', 1], ['AJK', 2]].forEach(([t, o]) => {
      ws.mergeCells(r4, c + (o as number), r4 + 1, c + (o as number)); kepala(r4, c + (o as number), t as string, w, false)
    })
  })
  const akhir = 3 + bidang.length * 3
  ;[['JUMLAH TUGAS', 0], ['SESI', 1], ['GRED', 2], ['BEBAN', 3]].forEach(([t, o]) => { ws.mergeCells(r3, akhir + (o as number), r4 + 1, akhir + (o as number)); kepala(r3, akhir + (o as number), t as string) })
  for (let c = 1; c <= bilLajur; c++) for (const r of [r3, r4, r4 + 1]) ws.getCell(r, c).border = kotak
  ws.getRow(r4).height = 18; ws.getRow(r4 + 1).height = 18

  baris.forEach((b, i) => {
    const nilai: (string | number)[] = [i + 1, b.g.nama]
    for (const bd of bidang) {
      const s = b.sel.get(bd.id)!
      nilai.push(s.ketua.join('\n'), s.su.join('\n'), s.ajk.length || '')
    }
    nilai.push(b.jumlah, b.sesi, b.gred, b.beban ? `${LABEL_STATUS[b.beban]}${b.indeks != null && b.beban !== 'dikecualikan' ? ` (${b.indeks.toFixed(2)})` : ''}` : '')
    const row = ws.addRow(nilai)
    row.eachCell({ includeEmpty: true }, (c, n) => {
      c.border = kotak; c.font = { size: 10 }
      c.alignment = n === 1 || n > akhir - 1 || (n >= 3 && (n - 3) % 3 === 2) ? tengah : atas
    })
  })

  // ── Helaian SUBJEK AJAR
  const maks = Math.max(4, ...baris.map((b) => b.subjek.length))
  const sj = wb.addWorksheet('SUBJEK AJAR', { views: [{ state: 'frozen', ySplit: 2 }] })
  sj.columns = [{ width: 5 }, { width: 40 }, ...Array.from({ length: maks }, () => ({ width: 20 })), { width: 10 }]
  sj.getRow(2).values = ['BIL', 'NAMA', ...Array.from({ length: maks }, (_, i) => `SUBJEK ${i + 1}`), 'SESI']
  sj.getRow(2).eachCell((c) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; c.border = kotak; c.alignment = tengah })
  sj.mergeCells(1, 1, 1, maks + 3)
  sj.getCell(1, 1).value = `SUBJEK AJAR ${tahun} — ${namaSekolah.toUpperCase()}`
  sj.getCell(1, 1).font = { bold: true, size: 13 }
  baris.forEach((b, i) => {
    const row = sj.addRow([i + 1, b.g.nama, ...Array.from({ length: maks }, (_, j) => b.subjek[j] ?? ''), b.sesi])
    row.eachCell({ includeEmpty: true }, (c) => { c.border = kotak; c.font = { size: 10 } })
  })

  const buf = await wb.xlsx.writeBuffer()
  const { saveAs } = await import('file-saver')
  saveAs(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `KABINET ${tahun} — ${namaSekolah}.xlsx`)
}
