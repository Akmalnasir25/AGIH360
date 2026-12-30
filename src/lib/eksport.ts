import { HARI, WARNA_JENIS, type BulanTakwim } from './takwim'
import { adalahAluan, adalahRangkap, halamanSendiri, huraiRangkap, imejSebelah, kumpulanJadual, pelanPusing, pisahPenutup, tulisanBesar, tutupHalaman } from './imejBuku'
import { ayatKulit, paletIkut, petik, warnaBahagian, type RekaBuku } from './tema'
import { tajukBab, unitBab, type KumpulanGuruBuku } from './buku'
import type { Konteks } from './indeks'
import type { Sekolah } from './types'
import { isiKepala } from './kepala'
import { namaKumpulan } from './kumpulan'
import { susunSlot } from './susunSlot'
import { pentadbirBidang, senaraiGuruSahaja, senaraiPanitia, senaraiPentadbir, tambahPentadbir } from './pentadbirBuku'
import { susunJKBidang } from './namaJK'
import { binaCartaBab, skalaCarta, tajukCartaBab, type CartaBab } from './cartaBab'
import { imejHiasan, imejKulitBab } from './hiasanWord'
import { adalahSurat, huraiSurat, segmenTebal } from './suratBuku'

/** Struktur senarai jawatankuasa sedia untuk dieksport */
export interface BarisAhli { jawatan: string; nama: string[]; /** baris tajuk sub-bahagian (cth. KEBERSIHAN) — jawatan = nama bahagian */ tajuk?: boolean; /** jalur kelabu di tengah (cth. AHLI JAWATANKUASA) */ tengah?: boolean; /** jawatan hakiki, dipapar di bawah nama */ pangkat?: string }  // nama[] > 1 bila peranan sama digabung (cth AJK)
export interface JKEksport { no: string; kod: string | null; nama: string; tahap: string; tempoh: string; ahli: BarisAhli[]; kosong: number; bidangTugas: string[]; /** senarai nama panjang: baris rapat supaya muat satu halaman */ padat?: boolean; /** jadual ringkas semua panitia (Buku Pengurusan) */ panitia?: { nama: string; ketua: string; setiausaha: string }[] }
export interface BidangEksport { id: string; huruf: string; nama: string; jk: JKEksport[] }
export interface Skop { bidang?: string[]; jk?: string[] }
/** `teksKosong`: teks bagi jawatan belum diisi (lalai "(belum diisi)"; Buku Pengurusan guna '' — ruang nama kosong). */
export interface Pilihan { tunjukKosong: boolean; gabungPeranan: boolean; teksKosong?: string; /** Guru Besar & PK di baris teratas setiap JK */ pentadbirJK?: boolean }

const HURUF = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const KOSONG = '(belum diisi)'

export function kumpul(k: Konteks, skop: Skop, p: Pilihan): BidangEksport[] {
  const d = k.data
  const guru = new Map(d.guru.map((g) => [g.id, g.nama]))
  const peranan = new Map(d.peranan.map((x) => [x.id, x]))
  const bidang = [...d.bidang].sort((a, b) => a.susunan - b.susunan)
  const pentadbir = p.pentadbirJK ? senaraiPentadbir(d) : []
  const hasil: BidangEksport[] = []
  bidang.forEach((b, bi) => {
    if (skop.bidang?.length && !skop.bidang.includes(b.id)) return
    const jks = susunJKBidang(b.nama, d.jawatankuasa
      .filter((j) => j.bidang_id === b.id && (!skop.jk?.length || skop.jk.includes(j.id)))
      .sort((a, c) => a.susunan - c.susunan))
    if (!jks.length) return
    hasil.push({
      id: b.id,
      huruf: HURUF[bi] ?? String(bi + 1),
      nama: b.nama,
      jk: jks.map((j, ji) => {
        // Susun ikut pangkat jawatan (Penasihat → Pengerusi → Naib → S/U → Pen. S/U → Bendahari → AJK), ikut bahagian
        const slot = susunSlot(d.slot.filter((s) => s.jawatankuasa_id === j.id), (id) => peranan.get(id)?.nama ?? '')
        const tk = p.teksKosong ?? KOSONG
        const ahli: BarisAhli[] = []
        let kosong = 0
        let bhg: string | null = null
        for (const s of slot) {
          const kump = s.kumpulan ? namaKumpulan(d, s) : null
          const gid = kump ? undefined : k.pemegangSlot.get(s.id)
          const nama = kump ?? (gid ? guru.get(gid) ?? '' : null)
          if (!nama) { kosong++; if (!p.tunjukKosong) continue }
          if ((s.bahagian ?? null) !== bhg) { bhg = s.bahagian ?? null; if (bhg) ahli.push({ jawatan: bhg, nama: [], tajuk: true }) }
          const jawatan = (kump ? null : s.label) || peranan.get(s.peranan_id)?.nama || ''
          const akhir = ahli[ahli.length - 1]
          if (p.gabungPeranan && akhir && !akhir.tajuk && akhir.jawatan === jawatan) akhir.nama.push(nama ?? tk)
          else ahli.push({ jawatan, nama: [nama ?? tk] })
        }
        return {
          no: `${bi + 1}.${ji + 1}`, kod: j.kod ?? null, nama: j.nama, ahli, kosong,
          bidangTugas: (j.bidang_tugas ?? '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean),
          tahap: d.tahap.find((t) => t.id === j.tahap_id)?.nama ?? '',
          tempoh: d.tempoh.find((t) => t.id === j.tempoh_id)?.nama ?? '',
        }
      }),
    })
  })
  if (pentadbir.length) for (const b of hasil) {
    const pb = pentadbirBidang(pentadbir, b.nama)
    const panitia = senaraiPanitia(b.jk, pb)
    b.jk = b.jk.map((j) => senaraiGuruSahaja(j.nama) ? { ...j, padat: true } : { ...j, ahli: tambahPentadbir(j.ahli, pb) })
    if (panitia) b.jk.splice(b.jk.findIndex((j) => /^panitia\b/i.test(j.nama)), 0, panitia)
  }
  return hasil
}

/** Baris tajuk sub-bahagian JK dalam jadual Word (merentas dua lajur). */
type DocxM = typeof import('docx')
function barisTajukWord(D: Pick<DocxM, 'TableRow' | 'TableCell' | 'ShadingType' | 'BorderStyle' | 'Paragraph' | 'TextRun'>, nama: string, keepNext: boolean, tengah = false, lajur = 2) {
  const { TableRow, TableCell, ShadingType, BorderStyle, Paragraph, TextRun } = D
  return new TableRow({ cantSplit: true, children: [new TableCell({ columnSpan: lajur, shading: { type: ShadingType.CLEAR, fill: tengah ? 'D9D9D9' : 'DCE6F2', color: 'auto' },
    borders: { top: { style: BorderStyle.SINGLE, size: 4, color: '8A9FBD' }, bottom: { style: BorderStyle.SINGLE, size: 4, color: '8A9FBD' }, left: { style: BorderStyle.SINGLE, size: 4, color: '8A9FBD' }, right: { style: BorderStyle.SINGLE, size: 4, color: '8A9FBD' } },
    children: [new Paragraph({ keepNext, alignment: tengah ? 'center' : undefined, children: [new TextRun({ text: nama.toUpperCase(), bold: true, size: 19 })] })] })] })
}

export function tajukDokumen(_s: Sekolah, data: BidangEksport[]) {
  return data.length === 1 && data[0].jk.length === 1
    ? data[0].jk[0].nama.toUpperCase()
    : data.length === 1 ? `JAWATANKUASA ${data[0].nama.toUpperCase()}` : 'SENARAI JAWATANKUASA SEKOLAH'
}

function namaFail(s: Sekolah, data: BidangEksport[], ext: string) {
  const t = tajukDokumen(s, data).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `${s.kod}-${t}-${s.tahun_semasa}.${ext}`
}

async function simpan(blob: Blob, nama: string) {
  const { saveAs } = await import('file-saver')
  saveAs(blob, nama)
}

// ───────────────────────── Kepala surat (Word) ─────────────────────────
export type ModKepalaDok = 'kosong' | 'logo' | 'imej'

function dataUrlKeBait(url: string): { bait: Uint8Array; jenis: 'png' | 'jpg' } {
  const [kepala, b64] = url.split(',')
  const bin = atob(b64)
  const bait = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bait[i] = bin.charCodeAt(i)
  return { bait, jenis: /png/i.test(kepala) ? 'png' : 'jpg' }
}
/** Pusing imej 90° lawan jam (atas gambar ke kiri halaman) — Word tidak menyusun imej berputar dengan betul, jadi pikselnya dipusing. */
async function pusingImej(url: string): Promise<string> {
  const im = new Image()
  im.src = url
  await im.decode()
  const c = document.createElement('canvas')
  c.width = im.naturalHeight
  c.height = im.naturalWidth
  const g = c.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, c.width, c.height)
  g.translate(0, c.height)
  g.rotate(-Math.PI / 2)
  g.drawImage(im, 0, 0)
  return c.toDataURL('image/jpeg', 0.95)
}

async function saizImej(url: string): Promise<{ w: number; h: number }> {
  const img = new Image()
  await new Promise<void>((ok, gagal) => { img.onload = () => ok(); img.onerror = () => gagal(new Error('Imej tidak sah')); img.src = url })
  return { w: img.naturalWidth || 1, h: img.naturalHeight || 1 }
}

/** Perenggan kepala dokumen Word mengikut mod. lebarPx = lebar ruang taip halaman (96 dpi). */
async function kepalaWord(s: Sekolah, mod: ModKepalaDok, lebarPx: number) {
  const { Paragraph, TextRun, ImageRun, AlignmentType, BorderStyle } = await import('docx')
  if (mod === 'kosong') return [new Paragraph({ spacing: { before: 1700 }, children: [] })]
  if (mod === 'imej' && s.kepala_surat) {
    const { bait, jenis } = dataUrlKeBait(s.kepala_surat)
    const { w, h } = await saizImej(s.kepala_surat)
    return [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [new ImageRun({ type: jenis, data: bait, transformation: { width: lebarPx, height: Math.round((h / w) * lebarPx) } })] })]
  }
  // Format KPM: Jata Negara | KPM + maklumat sekolah | logo sekolah, dalam jadual tanpa sempadan
  const { Table, TableRow, TableCell, TableLayoutType, WidthType, VerticalAlign } = await import('docx')
  const tiada = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }
  const tanpa = { top: tiada, bottom: tiada, left: tiada, right: tiada, insideHorizontal: tiada, insideVertical: tiada }
  const gambar = async (url: string | null, tinggi: number, jajar: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.CENTER) => {
    if (!url) return new Paragraph({ children: [] })
    try {
      let dataUrl = url
      if (!url.startsWith('data:')) {
        const blob = await (await fetch(url)).blob()
        dataUrl = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.readAsDataURL(blob) })
      }
      const { bait, jenis } = dataUrlKeBait(dataUrl)
      const { w, h } = await saizImej(dataUrl)
      return new Paragraph({ alignment: jajar, children: [new ImageRun({ type: jenis, data: bait, transformation: { width: Math.round((w / h) * tinggi), height: tinggi } })] })
    } catch {
      return new Paragraph({ children: [] })  // imej gagal dimuat — dokumen tetap dijana
    }
  }
  // Susunan rasmi: 5 lajur (Jata | teks | label | : | nilai), maklumat hubungan sebaris 3 baris terakhir
  const { kiri, kanan } = isiKepala(s)
  const baris = ['KEMENTERIAN PENDIDIKAN', ...kiri]
  const mula = baris.length - kanan.length
  const p = (t: string, saiz: number, tebal = false) => new Paragraph({ children: [new TextRun({ text: t, size: saiz, bold: tebal, font: 'Times New Roman' })] })
  const sel = (c: ConstructorParameters<typeof TableCell>[0]) => new TableCell({ borders: tanpa, margins: jidar, ...c })
  // Lebar lajur tetap (1px ≈ 15 twip): jika dibiarkan autofit, Word mengecilkan lajur teks dan mematahkan nama sekolah.
  // Lajur nilai ikut teks terpanjang (cth. e-mel, 11pt); bakinya untuk nama & alamat.
  const jumlah = lebarPx * 15
  const nilai = Math.min(3400, Math.max(2100, ...kanan.map(([, v]) => Math.ceil(v.length * 0.56 * 220) + 120)))
  const lebar = [1800, jumlah - 1800 - 950 - 250 - nilai, 950, 250, nilai]
  const jidar = { marginUnitType: WidthType.DXA, top: 0, bottom: 0, left: 60, right: 0 }
  const jata = await gambar('/jata-negara.jpg', 92)
  // Logo terapung (tidak menolak jarak baris), tengah atas blok Telefon/Faks/Email
  const logo = await (async () => {
    if (!s.logo_url) return new Paragraph({ children: [] })
    try {
      let dataUrl = s.logo_url
      if (!dataUrl.startsWith('data:')) {
        const blob = await (await fetch(dataUrl)).blob()
        dataUrl = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.readAsDataURL(blob) })
      }
      const { bait, jenis } = dataUrlKeBait(dataUrl)
      const { w, h } = await saizImej(dataUrl)
      const { HorizontalPositionAlign, HorizontalPositionRelativeFrom, VerticalPositionRelativeFrom, TextWrappingType } = await import('docx')
      const tinggi = 66
      return new Paragraph({ children: [new ImageRun({ type: jenis, data: bait, transformation: { width: Math.round((w / h) * tinggi), height: tinggi },
        floating: { horizontalPosition: { relative: HorizontalPositionRelativeFrom.COLUMN, align: HorizontalPositionAlign.CENTER }, verticalPosition: { relative: VerticalPositionRelativeFrom.PARAGRAPH, offset: -160000 }, wrap: { type: TextWrappingType.NONE }, allowOverlap: true } })] })
    } catch { return new Paragraph({ children: [] }) }
  })()
  const rows = baris.map((t, i) => new TableRow({ children: [
    ...(i === 0 ? [sel({ rowSpan: baris.length, verticalAlign: VerticalAlign.CENTER, width: { size: lebar[0], type: WidthType.DXA }, children: [jata] })] : []),
    sel({ width: { size: lebar[1], type: WidthType.DXA }, children: [p(t, 24, i === 0)] }),
    ...(i === 0 && mula > 0 ? [sel({ columnSpan: 3, rowSpan: mula, verticalAlign: VerticalAlign.TOP, width: { size: lebar[2] + lebar[3] + lebar[4], type: WidthType.DXA }, children: [logo] })] : []),
    ...(i >= mula ? [
      sel({ width: { size: lebar[2], type: WidthType.DXA }, children: [p(kanan[i - mula][0], 22)] }),
      sel({ width: { size: lebar[3], type: WidthType.DXA }, children: [p(':', 22)] }),
      sel({ width: { size: lebar[4], type: WidthType.DXA }, children: [p(kanan[i - mula][1], 22)] }),
    ] : []),
  ] }))
  const jadual = new Table({ width: { size: lebar.reduce((a, b) => a + b, 0), type: WidthType.DXA }, borders: tanpa, layout: TableLayoutType.FIXED, columnWidths: lebar, rows })
  return [jadual, new Paragraph({ spacing: { after: 240 }, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'A0A0A0', space: 4 } }, children: [] })]
}

/** Kaki halaman Word: nama sekolah · nombor muka surat. */
async function kakiWord(teks: string) {
  const { Footer, Paragraph, TextRun, PageNumber, AlignmentType } = await import('docx')
  return new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
    new TextRun({ text: `${teks}   |   Muka surat `, size: 16, color: '7A8BA6' }),
    new TextRun({ children: [PageNumber.CURRENT], size: 16, bold: true, color: '3A557D' }),
  ] })] })
}

// ───────────────────────── WORD (.docx) ─────────────────────────
export async function keWord(s: Sekolah, data: BidangEksport[], mod: ModKepalaDok = 'logo') {
  const D = await import('docx')
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, ShadingType, HeadingLevel, PageBreak } = D
  const garis = { style: BorderStyle.SINGLE, size: 4, color: '7A8BA6' }
  const sempadan = { top: garis, bottom: garis, left: garis, right: garis }
  const anak: (InstanceType<typeof Paragraph> | InstanceType<typeof Table>)[] = []

  // Lebar ruang taip A4: 11906 − 2×1100 twip ≈ 647 px
  anak.push(...(await kepalaWord(s, mod, 647)))
  anak.push(
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 }, children: [new TextRun({ text: tajukDokumen(s, data), bold: true, size: 24 })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 360 }, children: [new TextRun({ text: `SESI ${s.tahun_semasa}`, size: 22, color: '3A557D' })] }),
  )

  data.forEach((b, bi) => {
    if (bi > 0) anak.push(new Paragraph({ children: [new PageBreak()] }))
    anak.push(new Paragraph({
      heading: HeadingLevel.HEADING_1, spacing: { before: 120, after: 200 },
      shading: { type: ShadingType.CLEAR, fill: '0B1F3A', color: 'auto' },
      children: [new TextRun({ text: `  BAHAGIAN ${b.huruf}: ${b.nama.toUpperCase()}`, bold: true, color: 'FFFFFF', size: 24 })],
    }))
    for (const j of b.jk) {
      anak.push(new Paragraph({
        keepNext: true, keepLines: true, spacing: { before: 240, after: 80 },
        children: [new TextRun({ text: `${j.no}  ${j.nama}${j.kod ? `  (${j.kod})` : ''}`, bold: true, size: 22 })],
      }))
      anak.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        columnWidths: [2800, 6200],
        rows: j.ahli.map((a, ri) => a.tajuk ? barisTajukWord(D, a.jawatan, ri < j.ahli.length - 1) : new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              borders: sempadan, width: { size: 31, type: WidthType.PERCENTAGE },
              shading: { type: ShadingType.CLEAR, fill: 'EEF2F7', color: 'auto' },
              children: [new Paragraph({ keepNext: ri < j.ahli.length - 1, children: [new TextRun({ text: a.jawatan, bold: true, size: 20 })] })],
            }),
            new TableCell({
              borders: sempadan, width: { size: 69, type: WidthType.PERCENTAGE },
              children: a.nama.map((n, ni) => new Paragraph({
                keepNext: ri < j.ahli.length - 1 || ni < a.nama.length - 1,
                children: [new TextRun({ text: a.nama.length > 1 ? `${ni + 1}. ${n}` : n, size: 20, italics: n === KOSONG, color: n === KOSONG ? '8A9FBD' : undefined })],
              })),
            }),
          ],
        })),
      }))
    }
  })

  const doc = new Document({
    creator: 'AGIH360', title: tajukDokumen(s, data),
    styles: { default: { document: { run: { font: 'Arial', size: 20 } } } },
    sections: [{
      properties: { page: { margin: { top: 1000, bottom: 1000, left: 1100, right: 1100 } } },
      footers: { default: await kakiWord(`${s.nama} · ${tajukDokumen(s, data)} ${s.tahun_semasa}`) },
      children: anak,
    }],
  })
  await simpan(await Packer.toBlob(doc), namaFail(s, data, 'docx'))
}

// ───────────────────────── EXCEL (.xlsx) ─────────────────────────
export async function keExcel(s: Sekolah, data: BidangEksport[], k: Konteks) {
  const E = (await import('exceljs')).default
  const wb = new E.Workbook()
  wb.creator = 'AGIH360'
  const NAVY = 'FF0B1F3A', KELABU = 'FFEEF2F7'
  const sempadan = { style: 'thin' as const, color: { argb: 'FFB9C7DB' } }
  const kotak = { top: sempadan, bottom: sempadan, left: sempadan, right: sempadan }

  // Helaian 1: senarai rata (mudah ditapis / pivot)
  const rata = wb.addWorksheet('Semua Jawatankuasa', { views: [{ state: 'frozen', ySplit: 3 }] })
  rata.columns = [{ width: 6 }, { width: 18 }, { width: 44 }, { width: 20 }, { width: 42 }]
  rata.mergeCells('A1:E1')
  rata.getCell('A1').value = `${s.nama.toUpperCase()} · ${tajukDokumen(s, data)} · SESI ${s.tahun_semasa}`
  rata.getCell('A1').font = { bold: true, size: 13 }
  const kepala = rata.getRow(3)
  kepala.values = ['Bil', 'Bidang', 'Jawatankuasa', 'Jawatan', 'Nama Guru']
  kepala.eachCell((c) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }; c.border = kotak })
  let n = 0
  for (const b of data) for (const j of b.jk) { let bhg = ''; for (const a of j.ahli) { if (a.tajuk) { bhg = a.jawatan; continue } for (const nm of a.nama) {
    const r = rata.addRow([++n, b.nama, `${j.no} ${j.nama}`, bhg ? `${bhg} — ${a.jawatan}` : a.jawatan, nm])
    r.eachCell((c) => (c.border = kotak))
  } } }
  rata.autoFilter = { from: 'A3', to: `E${3 + n}` }

  // Helaian per bidang: gaya buku pengurusan
  for (const b of data) {
    const ws = wb.addWorksheet(b.nama.slice(0, 31))
    ws.columns = [{ width: 24 }, { width: 50 }]
    ws.mergeCells('A1:B1')
    ws.getCell('A1').value = `BAHAGIAN ${b.huruf}: ${b.nama.toUpperCase()}`
    ws.getCell('A1').font = { bold: true, size: 13, color: { argb: 'FFFFFFFF' } }
    ws.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }
    for (const j of b.jk) {
      ws.addRow([])
      const t = ws.addRow([`${j.no}  ${j.nama}`])
      ws.mergeCells(`A${t.number}:B${t.number}`)
      t.getCell(1).font = { bold: true, size: 11 }
      for (const a of j.ahli) {
        if (a.tajuk) { const t2 = ws.addRow([a.jawatan.toUpperCase()]); ws.mergeCells(`A${t2.number}:B${t2.number}`); t2.getCell(1).font = { bold: true, size: 10 }; continue }
        const r = ws.addRow([a.jawatan, a.nama.map((nm, i) => (a.nama.length > 1 ? `${i + 1}. ${nm}` : nm)).join('\n')])
        r.getCell(1).font = { bold: true }
        r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: KELABU } }
        r.getCell(2).alignment = { wrapText: true, vertical: 'top' }
        r.getCell(1).alignment = { vertical: 'top' }
        r.eachCell((c) => (c.border = kotak))
        if (a.nama.length > 1) r.height = 15 * a.nama.length
      }
    }
  }

  // Helaian: tugas ikut guru (untuk semakan pentadbir)
  const tg = wb.addWorksheet('Tugas Ikut Guru', { views: [{ state: 'frozen', ySplit: 1 }] })
  tg.columns = [{ width: 6 }, { width: 40 }, { width: 14 }, { width: 10 }, { width: 10 }, { width: 10 }, { width: 14 }, { width: 80 }]
  const kg = tg.getRow(1)
  kg.values = ['Bil', 'Nama Guru', 'Gred', 'Masa', 'Mata', 'Indeks', 'Status', 'Senarai Jawatan']
  kg.eachCell((c) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } } })
  const d = k.data
  const label: Record<string, string> = { terbeban: 'Terbeban', seimbang: 'Seimbang', kurang: 'Beban ringan', tiada_tugas: 'Belum ditugaskan', dikecualikan: 'Dikecualikan' }
  ;[...d.guru].filter((g) => k.hasil.has(g.id)).sort((a, b) => a.nama.localeCompare(b.nama)).forEach((g, i) => {
    const h = k.hasil.get(g.id)!
    const senarai = (k.lantikanGuru.get(g.id) ?? []).map((sid) => {
      const sl = d.slot.find((x) => x.id === sid)!
      const jk = d.jawatankuasa.find((x) => x.id === sl.jawatankuasa_id)!
      return `${sl.label || d.peranan.find((p) => p.id === sl.peranan_id)?.nama} (${jk.nama})`
    }).join('; ')
    const r = tg.addRow([i + 1, g.nama, d.gred.find((x) => x.id === g.gred_id)?.kod ?? '', h.masaLaras, Math.round(h.skor * 10) / 10, Math.round(h.indeks * 100) / 100, label[h.status], senarai])
    r.getCell(8).alignment = { wrapText: true }
    if (h.status === 'terbeban') r.getCell(7).font = { color: { argb: 'FFE11D48' }, bold: true }
  })

  const buf = await wb.xlsx.writeBuffer()
  await simpan(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), namaFail(s, data, 'xlsx'))
}


// ───────────────────────── Carta organisasi ─────────────────────────
export interface Carta {
  ketua: { jawatan: string; nama: string }
  cabang: { bidang: string; pk: string | null; namaPk: string | null; jawatanPk: string | null; jk: string[] }[]
  /** Penolong Kanan yang tidak mengetuai mana-mana bidang (cth. PK Petang) */
  pkLain: { nama: string; jawatan: string }[]
  /** Carta organisasi induk setiap bab, ikut id bidang */
  bab?: Record<string, CartaBab>
}
/** Kad dalam carta: bidang yang diketuai PK yang sama digabung jadi satu kad (cth. Pentadbiran & Kurikulum). warna = indeks bidang pertama, null = PK tanpa bidang. */
export function kadCarta(c: Carta): { tajuk: string; nama: string | null; jawatan: string | null; warna: number | null }[] {
  const kad: { bidang: string[]; nama: string | null; jawatan: string | null; warna: number }[] = []
  c.cabang.forEach((b, i) => {
    const sama = b.namaPk ? kad.find((k) => k.nama === b.namaPk) : undefined
    if (sama) sama.bidang.push(b.bidang)
    else kad.push({ bidang: [b.bidang], nama: b.namaPk, jawatan: b.jawatanPk, warna: i })
  })
  return [...kad.map(({ bidang, ...k }) => ({ tajuk: bidang.join(' & '), ...k })), ...c.pkLain.map((x) => ({ tajuk: x.jawatan, nama: x.nama, jawatan: null, warna: null }))]
}
/** Awalan "PPKI – " tidak perlu diulang di bawah tajuk Pendidikan Khas. */
export const namaDalamCarta = (nama: string) => nama.replace(/^PPKI\s*[–-]\s*/i, '')

const KATA_BIDANG: [RegExp, RegExp][] = [
  [/pentadbiran|pengurusan/i, /pentadbiran|pengurusan/i],
  [/^kurikulum/i, /\bkurikulum\b|pentadbiran/i],  // \b: elak padan "Kokurikulum"
  [/hal ehwal|hem/i, /hem|hal ehwal/i],
  [/kokurikulum|koku/i, /koku/i],
  [/pendidikan khas|ppki/i, /khas|ppki/i],
]

export function binaCarta(k: Konteks, data: BidangEksport[]): Carta {
  const d = k.data
  const s = d.sekolah
  const pk = d.guru.filter((g) => /^pk|penolong kanan/i.test(g.tag ?? ''))
  // Tag boleh mengandungi beberapa bahagian, cth. "PK HEM, Sesi Pagi" → jawatan = "PK HEM"
  const jawatanPk = (tag: string | null) => (tag ?? '').split(',').map((x) => x.trim()).find((x) => /^pk|penolong kanan/i.test(x)) ?? ''
  const guna = new Set<string>()
  const cabang = data.map((b) => {
      const pasangan = KATA_BIDANG.find(([rb]) => rb.test(b.nama))
      const calon = pasangan ? pk.filter((g) => pasangan[1].test(g.tag ?? '')) : []
      const kata = b.nama.split(' ')[0].toLowerCase()
      const pilih = calon.find((g) => (g.tag ?? '').toLowerCase().split(/[^a-z]+/).includes(kata)) ?? calon[0]
      if (pilih) guna.add(pilih.id)
      return { bidang: b.nama, pk: pilih ? `${pilih.nama} (${pilih.tag})` : null, namaPk: pilih?.nama ?? null, jawatanPk: pilih ? jawatanPk(pilih.tag ?? null) : null, jk: b.jk.filter((j) => !j.panitia).map((j) => j.nama) }
  })
  return {
    ketua: { jawatan: s.jawatan_ketua ?? (s.jenis === 'SK' ? 'Guru Besar' : 'Pengetua'), nama: s.nama_ketua ?? '—' },
    cabang,
    bab: Object.fromEntries(data.flatMap((b) => { const c = binaCartaBab(b, senaraiPentadbir(d)); return c ? [[b.id, c]] : [] })),
    pkLain: pk.filter((g) => !guna.has(g.id) && g.status !== 'bertukar' && /^pk\b|penolong kanan/i.test(jawatanPk(g.tag ?? null))).map((g) => ({ nama: g.nama, jawatan: jawatanPk(g.tag ?? null) })),
  }
}

// ───────────────────────── BUKU PENGURUSAN (Word) ─────────────────────────
export async function keWordBuku(s: Sekolah, data: BidangEksport[], carta: Carta, seksyen: { tajuk: string; isi: string | null; imej: string | null; bidang_id?: string | null; bab?: string | null }[] = [], reka?: RekaBuku, guru: KumpulanGuruBuku[] = [], takwim: BulanTakwim[] | null = null, bidangTakwim: { id: string; nama: string }[] = []) {
  const pl = paletIkut(reka?.palet)
  const mula = 1  // Bab 1 = Pengenalan (sentiasa ada); bab bidang bermula Bab 2
  const D = await import('docx')
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, ShadingType, HeadingLevel, PageBreak, TableOfContents, TextDirection, VerticalAlign } = D
  const garis = { style: BorderStyle.SINGLE, size: 4, color: '7A8BA6' }
  const sempadan = { top: garis, bottom: garis, left: garis, right: garis }
  const tiada = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }
  const tiadaSempadan = { top: tiada, bottom: tiada, left: tiada, right: tiada }
  type Anak = InstanceType<typeof Paragraph> | InstanceType<typeof Table> | InstanceType<typeof TableOfContents>
  let anak: Anak[] = []
  // Satu seksyen Word bagi setiap bab (warna hiasan ikut bab); surat rasmi mendapat seksyen sendiri tanpa hiasan
  interface BahagianWord { warna: string; no?: string; polos?: boolean; kulit?: boolean; anak: Anak[] }
  const bahagian: BahagianWord[] = [{ warna: pl.utama, anak }]
  const halamanBaharu = (warna: string, no?: string, polos = false) => { anak = []; bahagian.push({ warna, no, polos, anak }) }
  const P = (text: string, o: { bold?: boolean; size?: number; color?: string; tengah?: boolean; before?: number; after?: number } = {}) =>
    new Paragraph({ alignment: o.tengah ? AlignmentType.CENTER : undefined, spacing: { before: o.before ?? 0, after: o.after ?? 80 }, children: [new TextRun({ text, bold: o.bold, size: o.size, color: o.color })] })

  // Kulit
  anak.push(
    P('', { before: 2400 }),
    P(s.nama.toUpperCase(), { bold: true, size: 36, color: pl.utama, tengah: true }),
    P([s.alamat, s.daerah, s.negeri].filter(Boolean).join(', '), { size: 20, color: '3A557D', tengah: true, after: 1200 }),
    P('BUKU PENGURUSAN', { bold: true, size: 64, color: pl.utama, tengah: true }),
    P('SEKOLAH', { bold: true, size: 64, color: pl.aksen, tengah: true, after: 400 }),
    P(`SESI ${s.tahun_semasa}`, { bold: true, size: 40, color: pl.kedua === 'FFFFFF' ? pl.aksen : pl.kedua, tengah: true }),
    ...(reka && ayatKulit(reka).teks ? [P(petik(ayatKulit(reka).teks), { size: 28, color: pl.utama, tengah: true, before: 600 })] : []),
    new Paragraph({ children: [new PageBreak()] }),
  )
  // Isi kandungan — medan Word, dikemas kini automatik ketika fail dibuka
  anak.push(P('ISI KANDUNGAN', { bold: true, size: 28, tengah: true, after: 240 }))
  anak.push(new TableOfContents('Isi Kandungan', { hyperlink: true, headingStyleRange: '1-2' }))

  /** Tajuk seksyen bertanda buku supaya isi kandungan bab boleh merujuk nombor muka suratnya. */
  const tanda = (kod: string, run: InstanceType<typeof TextRun>) => new D.Bookmark({ id: `s${kod.replace('.', '_')}`, children: [run] })
  /** Mula bab: tajuk sahaja, atau (kulitBab) muka depan bab → isi kandungan bab → halaman baharu. */
  const mulaBab = (no: number, tajuk: string, w: string, item: string[]) => {
    const teks = `BAB ${no}: ${tajuk.toUpperCase()}`
    halamanBaharu(w, String(no))
    if (!reka?.kulitBab) {
      anak.push(new Paragraph({ heading: HeadingLevel.HEADING_1, shading: { type: ShadingType.CLEAR, fill: w, color: 'auto' }, children: [new TextRun({ text: teks })] }))
      return
    }
    bahagian[bahagian.length - 1].kulit = true
    const unit = unitBab(tajuk)
    anak.push(P(s.nama.toUpperCase(), { bold: true, size: 28, color: 'FFFFFF', after: 7600 }))
    anak.push(new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 0, after: 360 }, shading: { type: ShadingType.CLEAR, fill: 'auto', color: 'auto' }, children: [new TextRun({ text: teks, size: 76, color: 'FFFFFF' })] }))
    if (unit) anak.push(P(unit.toUpperCase(), { bold: true, size: 36, color: 'FFFFFF', after: 200 }))
    anak.push(P(`BUKU PENGURUSAN ${s.tahun_semasa}`, { bold: true, size: 22, color: 'FFFFFF' }))
    halamanBaharu(w, String(no))
    anak.push(new Paragraph({ spacing: { after: 200 }, shading: { type: ShadingType.CLEAR, fill: w, color: 'auto' }, children: [new TextRun({ text: `ISI KANDUNGAN BAB ${no}: ${tajuk.toUpperCase()}`, bold: true, size: 26, color: 'FFFFFF' })] }))
    const rapat = item.length > 34 ? 20 : 60
    item.forEach((t, i) => {
      const kod = `${no}.${i + 1}`
      anak.push(new Paragraph({ spacing: { after: rapat }, tabStops: [{ type: D.TabStopType.LEFT, position: 700 }, { type: D.TabStopType.RIGHT, position: 9600, leader: D.LeaderType.DOT }], children: [
        new TextRun({ text: `${kod}\t`, bold: true, size: 18, color: w }), new TextRun({ text: `${t}\t`, size: 18 }), new D.PageReference(`s${kod.replace('.', '_')}`, { hyperlink: true })] }))
    })
    halamanBaharu(w, String(no))
  }

  // Bab Pengenalan
  // Seksyen tanpa bidang (atau bidangnya tiada dalam buku) → Bahagian A; selainnya di awal bab bidang
  const adaBidang = new Set(data.map((b) => b.id))
  const seksyenAm = seksyen.filter((x) => x.bab === 'am')
  const seksyenA = seksyen.filter((x) => x.bab !== 'am' && (!x.bidang_id || !adaBidang.has(x.bidang_id)))
  mulaBab(1, 'Pengenalan', warnaBahagian(pl, 0), [...seksyenA.map((x) => x.tajuk), 'Carta Organisasi', ...(guru.length ? ['Senarai Guru & Staf'] : [])])
  const tulisSeksyen = async (senarai: typeof seksyen, warna: string, bab: number) => {
    const { ImageRun } = D
    for (const [xi, x] of senarai.entries()) {
      // Surat rasmi (cth. Surat Penurunan Kuasa): kepala surat KPM + format surat, satu halaman sendiri
      if (adalahSurat(x.tajuk) && x.isi) {
        if (xi > 0 || reka?.kulitBab) halamanBaharu(warna, String(bab), true)
        else bahagian[bahagian.length - 1].polos = true
        anak.push(new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 0, after: 240 }, children: [tanda(`${bab}.${xi + 1}`, new TextRun({ text: `${bab}.${xi + 1}  ${x.tajuk.toUpperCase()}`, color: 'FFFFFF', size: 2 }))] }))
        anak.push(...(await kepalaWord(s, 'logo', 647)))
        const { tarikh, blok } = huraiSurat(x.isi)
        const F = 'Arial', Z = 22
        const run = (t: string, tebal = false) => segmenTebal(t).map((g) => new TextRun({ text: g.teks, bold: tebal || g.tebal, font: F, size: Z }))
        const para = (baris: string[], o: { tebal?: boolean; after?: number; before?: number; jajar?: (typeof AlignmentType)[keyof typeof AlignmentType]; inden?: boolean } = {}) =>
          new Paragraph({ alignment: baris.length > 1 ? undefined : o.jajar, spacing: { before: o.before ?? 0, after: o.after ?? 200, line: 300 }, indent: o.inden ? { left: 720, hanging: 720 } : undefined,
            children: baris.flatMap((b, i) => [...(i > 0 ? [new TextRun({ text: '', break: 1 })] : []), ...run(b, o.tebal)]) })
        anak.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 200, after: 360 }, children: [new TextRun({ text: 'SURAT PENURUNAN KUASA', bold: true, font: F, size: Z })] }))
        for (const b of blok) {
          if (b.jenis === 'penerima') {
            const { TabStopType } = await import('docx')
            anak.push(new Paragraph({ spacing: { after: 280, line: 300 }, tabStops: [{ type: TabStopType.RIGHT, position: 9700 }],
              children: b.baris.flatMap((t, i) => [...(i > 0 ? [new TextRun({ text: '', break: 1 })] : []), ...run(t), ...(i === 0 && tarikh ? [new TextRun({ text: `\tTarikh : ${tarikh}`, font: F, size: Z })] : [])]) }))
          } else if (b.jenis === 'perkara') anak.push(para(b.baris, { tebal: true, before: 120 }))
          else if (b.jenis === 'bernombor') anak.push(new Paragraph({ alignment: b.baris.length > 1 ? undefined : AlignmentType.JUSTIFIED, spacing: { after: 200, line: 300 }, indent: { left: 720, hanging: 720 }, children: [new TextRun({ text: `${b.no}.\t`, font: F, size: Z }), ...b.baris.flatMap((t, i) => [...(i > 0 ? [new TextRun({ text: '', break: 1 })] : []), ...run(t)])] }))
          else if (b.jenis === 'slogan') b.baris.forEach((t, i) => anak.push(para([t], { tebal: true, before: i === 0 ? 120 : 0 })))
          else if (b.jenis === 'akuan') anak.push(para(b.baris, { before: 120, after: 900 }))
          else if (b.jenis === 'tandatangan') b.baris.forEach((t, i) => anak.push(para([t], { tebal: i === 0, after: 0 })))
          else anak.push(para(b.baris, { jajar: AlignmentType.JUSTIFIED }))
        }
        if (xi < senarai.length - 1) halamanBaharu(warna, String(bab))
        continue
      }
      // Halaman baharu (surat sebelumnya sudah menambah pemisah halaman sendiri)
      const sebelum = senarai[xi - 1]
      const baru = !!sebelum && !(adalahSurat(sebelum.tajuk) && sebelum.isi) && (pelanPusing(x) || pelanPusing(sebelum) || halamanSendiri(x.tajuk) || tutupHalaman(sebelum.tajuk))
      anak.push(new Paragraph({ heading: HeadingLevel.HEADING_2, keepNext: true, pageBreakBefore: baru, spacing: { before: 240, after: 120 }, children: [tanda(`${bab}.${xi + 1}`, new TextRun({ text: `${bab}.${xi + 1}  ${x.tajuk.toUpperCase()}`, color: warna }))] }))
      if (pelanPusing(x)) {
        try {
          const url = await pusingImej(x.imej!)
          const { bait, jenis } = dataUrlKeBait(url)
          const { w, h } = await saizImej(url)
          const skala = Math.min(640 / w, 870 / h)
          anak.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new ImageRun({ type: jenis, data: bait, transformation: { width: Math.round(w * skala), height: Math.round(h * skala) } })] }))
        } catch { /* imej rosak — langkau */ }
        continue
      }
      if (x.isi && tulisanBesar(x)) {
        for (const t of x.isi.split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean))
          anak.push(new Paragraph({ alignment: t.includes('\n') ? undefined : AlignmentType.JUSTIFIED, spacing: { after: 240, line: 360 }, children: t.split('\n').map((b, i) => new TextRun({ text: b, size: 24, break: i ? 1 : undefined })) }))
        continue
      }
      if (x.isi && !x.imej && adalahRangkap(x.tajuk)) {
        for (const r of huraiRangkap(x.isi)) {
          if (r.subtajuk) anak.push(new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 200, after: 120 }, children: [new TextRun({ text: r.subtajuk, bold: true, color: warna, size: 24 })] }))
          r.baris.forEach((t, i) => {
            const akhir = i === r.baris.length - 1
            anak.push(r.jenis === 'rangkap' ? new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: akhir ? 240 : 40 }, children: [new TextRun({ text: t, size: 24 })] })
              : r.jenis === 'senarai' ? new Paragraph({ indent: { left: 360, hanging: 260 }, spacing: { after: akhir ? 200 : 60 }, children: [new TextRun({ text: `•  ${t}` })] })
              : new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: akhir ? 160 : 0 }, children: [new TextRun({ text: t })] }))
          })
        }
        continue
      }
      const sebelah = imejSebelah(x)
      const aluan = sebelah && adalahAluan(x.tajuk)
      if (sebelah) {
        // Imej terapung di kanan, teks mengalir di sebelahnya (sama seperti pratonton)
        try {
          const { bait, jenis } = dataUrlKeBait(x.imej!)
          const { w, h } = await saizImej(x.imej!)
          const skala = Math.min(180 / w, 300 / h)
          anak.push(new Paragraph({ spacing: { after: 0, line: 20, lineRule: D.LineRuleType.EXACT }, keepNext: true, children: [new ImageRun({
            type: jenis, data: bait, transformation: { width: Math.round(w * skala), height: Math.round(h * skala) },
            ...(aluan ? { outline: { type: 'solidFill' as const, solidFillType: 'rgb' as const, value: '000000', width: 28575 } } : {}),
            floating: {
              horizontalPosition: { relative: D.HorizontalPositionRelativeFrom.MARGIN, align: aluan ? D.HorizontalPositionAlign.LEFT : D.HorizontalPositionAlign.RIGHT },
              verticalPosition: { relative: D.VerticalPositionRelativeFrom.PARAGRAPH, offset: 40000 },
              wrap: { type: D.TextWrappingType.SQUARE, side: aluan ? D.TextWrappingSide.RIGHT : D.TextWrappingSide.LEFT }, margins: { left: aluan ? 0 : 180000, right: aluan ? 180000 : 0, top: 0, bottom: 90000 },
            },
          })] }))
        } catch { /* imej rosak — langkau */ }
      }
      if (aluan) {
        const { badan, penutup } = pisahPenutup(x.isi ?? '')
        badan.forEach((t) => anak.push(new Paragraph({ alignment: t.includes('\n') ? undefined : AlignmentType.JUSTIFIED, spacing: { after: 200, line: 288 }, children: t.split('\n').map((b, i) => new TextRun({ text: b, break: i ? 1 : undefined })) })))
        penutup.forEach((t, i) => anak.push(new Paragraph({ spacing: { before: i ? 0 : 120, after: 80 }, children: [new TextRun({ text: t, italics: true, bold: /^["“#]/.test(t) })] })))
        continue
      }
      const para = (x.isi ?? '').split(/\n\s*\n/).filter((p) => p.trim())
      for (const [pi, p] of para.entries()) {
        const sebelumJadual = (para[pi + 1] ?? '').split('\n').filter((b) => b.includes(' | ')).length >= 2
        const baris = p.split('\n').filter((b) => b.trim())
        if (baris.filter((b) => b.includes(' | ')).length >= 2) {
          // Baris "a | b | c" berturutan → jadual Word (baris pertama = kepala); baris lain → perenggan
          const seg: { j: boolean; b: string[] }[] = []
          baris.forEach((b) => { const j = b.includes(' | '); const akhir = seg[seg.length - 1]; if (akhir && akhir.j === j) akhir.b.push(b); else seg.push({ j, b: [b] }) })
          for (const s of seg) {
            if (!s.j) { s.b.forEach((b) => anak.push(new Paragraph({ keepNext: s !== seg[seg.length - 1], spacing: { before: 60, after: 60 }, children: [new TextRun({ text: b, bold: s === seg[0] && b === b.toUpperCase(), color: s === seg[0] && b === b.toUpperCase() ? warna : undefined })] }))); continue }
            const sel = s.b.map((b) => b.split('|').map((c) => c.trim()))
            const n = Math.max(...sel.map((r) => r.length))
            const kump = kumpulanJadual(sel[0], sel.slice(1))
            const utuh = sel.length <= 24 // jadual pendek tidak dipotong antara muka surat
            anak.push(new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: sel.map((r, ri) => {
                const k = ri > 0 ? kump?.find((x) => ri - 1 >= x.mula && ri - 1 < x.mula + x.bil) : undefined
                const labelK = k && ri - 1 === k.mula ? [new TableCell({
                  borders: sempadan, rowSpan: k.bil, verticalAlign: VerticalAlign.CENTER,
                  textDirection: k.bil > 2 ? TextDirection.BOTTOM_TO_TOP_LEFT_TO_RIGHT : undefined,
                  shading: { type: ShadingType.CLEAR, fill: k.warna.kuat, color: 'auto' },
                  children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: k.bil > 2 ? `KUMPULAN ${k.nama}` : k.nama, bold: true, color: 'FFFFFF', size: 19 })] })],
                })] : []
                const mula = k ? 1 : 0
                return new TableRow({
                  tableHeader: ri === 0, cantSplit: true,
                  children: [...labelK, ...Array.from({ length: n - mula }, (_, i) => i + mula).map((c) => new TableCell({
                    borders: sempadan,
                    shading: ri === 0 || k ? { type: ShadingType.CLEAR, fill: k ? k.warna.lembut : warna, color: 'auto' } : undefined,
                    children: [new Paragraph({ keepNext: utuh && ri < sel.length - 1, children: [new TextRun({ text: r[c] ?? '', bold: ri === 0 || c === mula, color: ri === 0 ? 'FFFFFF' : undefined, size: 19 })] })],
                  }))],
                })
              }),
            }))
            anak.push(new Paragraph({ spacing: { after: 60 }, children: [] }))
          }
        } else if (baris.every((b) => /^\s*[-•]\s+/.test(b))) {
          baris.forEach((b) => anak.push(new Paragraph({ indent: { left: 360, hanging: 260 }, spacing: { after: 40 }, children: [new TextRun({ text: `•  ${b.replace(/^\s*[-•]\s+/, '')}` })] })))
        } else {
          // Setiap baris perenggan sendiri: Word merenggangkan baris yang diakhiri "line break" dalam perenggan justify
          const sub = baris[0].length <= 60 && baris[0] === baris[0].toUpperCase() && /[A-Z]/.test(baris[0])
          baris.forEach((b, i) => anak.push(sub && i === 0
            ? new Paragraph({ keepNext: true, spacing: { before: 60, after: 40 }, children: [new TextRun({ text: b, bold: true, color: warna })] })
            : new Paragraph({ alignment: AlignmentType.JUSTIFIED, keepNext: sebelumJadual && i === baris.length - 1, spacing: { after: i === baris.length - 1 ? 120 : 0 }, children: [new TextRun({ text: b })] })))
        }
      }
      if (x.imej && !sebelah) {
        try {
          const { bait, jenis } = dataUrlKeBait(x.imej)
          const { w, h } = await saizImej(x.imej)
          const skala = Math.min(1, 600 / w, 820 / h)
          anak.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 120 }, children: [new ImageRun({ type: jenis, data: bait, transformation: { width: Math.round(w * skala), height: Math.round(h * skala) } })] }))
        } catch { /* imej rosak — langkau */ }
      }
    }
  }
  if (seksyenA.length) {
    await tulisSeksyen(seksyenA, warnaBahagian(pl, 0), 1)
    halamanBaharu(warnaBahagian(pl, 0), '1')
  }

  // Carta organisasi
  anak.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [tanda(`1.${seksyenA.length + 1}`, new TextRun({ text: `1.${seksyenA.length + 1}  CARTA ORGANISASI`, color: warnaBahagian(pl, 0) }))] }))
  // Sempadan putih tebal = jarak antara kad
  const jarak = { style: BorderStyle.SINGLE, size: 48, color: 'FFFFFF' }
  const kotak = (teks: (string | null)[], fill: string) => new TableCell({
    borders: { top: jarak, bottom: jarak, left: jarak, right: jarak }, verticalAlign: VerticalAlign.CENTER, shading: { type: ShadingType.CLEAR, fill, color: 'auto' },
    margins: { top: 100, bottom: 100, left: 100, right: 100 },
    children: teks.filter((t) => t).map((t, i) => new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: t!, bold: i <= 1, size: i === 1 ? 20 : 18, color: 'FFFFFF' })] })),
  })
  const LEBAR = 9600  // dxa
  const jadual3 = (rows: InstanceType<typeof TableRow>[], n = 3) => new Table({ width: { size: LEBAR, type: WidthType.DXA }, columnWidths: Array.from({ length: n }, () => Math.floor(LEBAR / n)), layout: D.TableLayoutType.FIXED, rows })
  const sela = (after = 80) => new Paragraph({ spacing: { after, line: 20, lineRule: D.LineRuleType.EXACT }, children: [] })
  anak.push(sela(), new Table({ alignment: AlignmentType.CENTER, width: { size: 5000, type: WidthType.DXA }, columnWidths: [5000], rows: [new TableRow({ children: [kotak([carta.ketua.jawatan.toUpperCase(), carta.ketua.nama], pl.utama)] })] }), sela(160))
  const kad = kadCarta(carta).map((c) => kotak([c.tajuk.toUpperCase(), c.nama ?? '—', c.jawatan], c.warna === null ? pl.utama : warnaBahagian(pl, c.warna + mula)))
  const lajurKad = Math.min(3, Math.max(1, kad.length))
  // Satu jadual bagi setiap baris kad supaya baris terakhir yang tidak penuh duduk di tengah
  for (let r = 0; r < kad.length; r += lajurKad) {
    const baris = kad.slice(r, r + lajurKad), lebar = Math.floor(LEBAR / lajurKad)
    if (r) anak.push(sela(0))
    anak.push(new Table({ alignment: AlignmentType.CENTER, width: { size: lebar * baris.length, type: WidthType.DXA }, columnWidths: baris.map(() => lebar), layout: D.TableLayoutType.FIXED, rows: [new TableRow({ cantSplit: true, children: baris })] }))
  }
  // Senarai penuh JK setiap bidang, 3 lajur (menurun)
  carta.cabang.forEach((c, i) => {
    if (!c.jk.length) return
    const baris = Math.ceil(c.jk.length / 3)
    anak.push(new Paragraph({ keepNext: true, spacing: { before: 200, after: 60 }, shading: { type: ShadingType.CLEAR, fill: warnaBahagian(pl, i + mula), color: 'auto' }, children: [new TextRun({ text: ` ${c.bidang.toUpperCase()} (${c.jk.length})`, bold: true, size: 20, color: 'FFFFFF' })] }))
    anak.push(jadual3([new TableRow({ cantSplit: true, children: [0, 1, 2].map((l) => new TableCell({ borders: tiadaSempadan, margins: { left: 60, right: 60 },
      children: (() => { const isi = c.jk.slice(l * baris, (l + 1) * baris); return isi.length ? isi : [''] })().map((t) => new Paragraph({ spacing: { after: 20 }, indent: { left: 160, hanging: 160 }, children: [new TextRun({ text: t ? `• ${namaDalamCarta(t)}` : '', size: 18 })] })) })) })]))
  })

  // Senarai guru & staf
  if (guru.length) {
    const tel = reka?.telefon !== false
    anak.push(new Paragraph({ children: [new PageBreak()] }))
    anak.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [tanda(`1.${seksyenA.length + 2}`, new TextRun({ text: `1.${seksyenA.length + 2}  SENARAI GURU & STAF`, color: warnaBahagian(pl, 0) }))] }))
    let bil = 0
    const sel = (t: string, o: { kepala?: boolean; lebar?: number } = {}) => new TableCell({
      borders: sempadan, width: o.lebar ? { size: o.lebar, type: WidthType.PERCENTAGE } : undefined,
      shading: o.kepala ? { type: ShadingType.CLEAR, fill: warnaBahagian(pl, 0), color: 'auto' } : undefined,
      children: [new Paragraph({ children: [new TextRun({ text: t, size: 16, bold: o.kepala, color: o.kepala ? 'FFFFFF' : undefined })] })],
    })
    for (const kg of guru) {
      if (kg.bilBaru) bil = 0
      anak.push(P(`${kg.tajuk.toUpperCase()} (${kg.baris.length})`, { bold: true, size: 19, color: pl.utama, before: 200, after: 60 }))
      const kepala = ['Bil', 'Nama', 'Gred', 'Jawatan', 'Opsyen / Subjek', ...(tel ? ['No. Tel'] : [])]
      anak.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({ tableHeader: true, children: kepala.map((t, i) => sel(t, { kepala: true, lebar: [5, 32, 8, 20, 22, 13][i] })) }),
          ...kg.baris.map((g) => new TableRow({ cantSplit: true, children: [String(++bil), g.nama, g.gred, g.jawatan, g.opsyen, ...(tel ? [g.telefon] : [])].map((t) => sel(t)) })),
        ],
      }))
    }
  }

  /** Carta organisasi induk bab: pentadbir → setiausaha → lajur unit (jadual, jadi boleh disunting dalam Word). */
  const tulisCartaBab = (c: CartaBab, bidang: string, w: string) => {
    const { f, v } = skalaCarta(c)
    const tepi = { style: BorderStyle.SINGLE, size: 8, color: w }
    const bingkai = { top: tepi, bottom: tepi, left: tepi, right: tepi }
    const garisan = { style: BorderStyle.SINGLE, size: 12, color: w }
    type Gaya = 'pekat' | 'lembut' | 'putih'
    const kotakBab = (baris: { t: string; tebal?: boolean; z?: number }[], gaya: Gaya, lebar: number) => new TableCell({
      borders: bingkai, verticalAlign: VerticalAlign.CENTER, width: { size: lebar, type: WidthType.DXA }, margins: { top: Math.round(30 * v), bottom: Math.round(30 * v), left: 60, right: 60 },
      shading: { type: ShadingType.CLEAR, fill: gaya === 'pekat' ? w : gaya === 'lembut' ? pl.lembut : 'FFFFFF', color: 'auto' },
      children: baris.map((x) => new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: x.t, bold: x.tebal, size: Math.round((x.z ?? 16) * f), color: gaya === 'pekat' ? 'FFFFFF' : '1E293B' })] })),
    })
    const ruang = (lebar: number) => new TableCell({ borders: tiadaSempadan, width: { size: lebar, type: WidthType.DXA }, margins: { top: 0, bottom: 0, left: 0, right: 0 }, children: [sela(0)] })
    const baris = (sel: InstanceType<typeof TableCell>[], lebar: number[]) => new Table({ alignment: AlignmentType.CENTER, width: { size: lebar.reduce((a, x) => a + x, 0), type: WidthType.DXA }, columnWidths: lebar, layout: D.TableLayoutType.FIXED, rows: [new TableRow({ cantSplit: true, children: sel })] })
    /** Garis tegak di tengah; `n` > 1 menambah garis mendatar dan garis tegak ke setiap kotak. */
    const sambung = (n = 1) => {
      const L = Math.floor(LEBAR / (2 * n))
      const sel = (i: number, atas: boolean) => new TableCell({ width: { size: L, type: WidthType.DXA }, margins: { top: 0, bottom: 0, left: 0, right: 0 }, children: [sela(0)], borders: atas
        ? { ...tiadaSempadan, right: i === n - 1 ? garisan : tiada, left: i === n ? garisan : tiada }
        : { ...tiadaSempadan, top: n > 1 && i > 0 && i < 2 * n - 1 ? garisan : tiada, right: i % 2 === 0 ? garisan : tiada, left: i % 2 === 1 ? garisan : tiada } })
      const barisG = (atas: boolean) => new TableRow({ height: { value: 110, rule: D.HeightRule.EXACT }, children: Array.from({ length: 2 * n }, (_, i) => sel(i, atas)) })
      anak.push(sela(0), new Table({ alignment: AlignmentType.CENTER, width: { size: L * 2 * n, type: WidthType.DXA }, columnWidths: Array.from({ length: 2 * n }, () => L), layout: D.TableLayoutType.FIXED, rows: n > 1 ? [barisG(true), barisG(false)] : [barisG(true)] }), sela(0))
    }
    /** Kotak selebar sama dengan jarak di antaranya, berpusat pada garis tegak masing-masing. */
    const sebaris = (kotakan: ((lebar: number) => InstanceType<typeof TableCell>)[]) => {
      const L = Math.floor(LEBAR / (2 * kotakan.length)) * 2, j = 60
      anak.push(baris(kotakan.flatMap((k) => [ruang(j), k(L - 2 * j), ruang(j)]), kotakan.flatMap(() => [j, L - 2 * j, j])))
    }
    anak.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60, after: 160 }, children: [new TextRun({ text: tajukCartaBab(bidang).toUpperCase(), bold: true, size: 24, color: w })] }))
    const orang = (x: { jawatan: string; nama: string; pangkat: string }, gaya: Gaya) => (lebar: number) => kotakBab([{ t: x.jawatan.toUpperCase(), tebal: true, z: 15 }, { t: x.nama, tebal: true, z: 17 }, { t: x.pangkat, z: 15 }], gaya, lebar)
    const [ketua, timbalan, ...naib] = c.pentadbir
    if (ketua) anak.push(baris([orang(ketua, 'pekat')(4400)], [4400]))
    if (timbalan) { sambung(); anak.push(baris([orang(timbalan, 'pekat')(4400)], [4400])) }
    if (naib.length) { sambung(naib.length); sebaris(naib.map((x) => orang(x, 'putih'))) }
    for (let i = 0; i < c.urusan.length; i += 4) {
      const r = c.urusan.slice(i, i + 4), lebar = r.length > 2 ? 2280 : 3300
      if (i) anak.push(sela(80)); else sambung()
      anak.push(baris(r.flatMap((u, ui) => [...(ui ? [ruang(120)] : []), kotakBab([{ t: u.jawatan, tebal: true, z: u.jawatan.length > 45 ? 13 : 15 }, { t: u.nama, tebal: true, z: 16 }], 'lembut', lebar)]), r.flatMap((_, ui) => (ui ? [120, lebar] : [lebar]))))
    }
    if (!c.lajur.length) return
    sambung(c.lajur.length)
    if (c.lajur.some((l) => l.tajuk)) { sebaris(c.lajur.map((l) => (lebar) => l.tajuk ? kotakBab([{ t: l.tajuk.toUpperCase(), tebal: true, z: 15 }, ...(l.nama ? [{ t: l.nama, tebal: true, z: 15 }] : [])], 'pekat', lebar) : ruang(lebar))); anak.push(sela(60)) }
    // Unit: satu jadual, jarak antara lajur sahaja
    const L = Math.floor(LEBAR / (2 * c.lajur.length)) * 2, j = 60, tinggi = Math.max(...c.lajur.map((l) => l.kotak.length))
    anak.push(new Table({ alignment: AlignmentType.CENTER, width: { size: L * c.lajur.length, type: WidthType.DXA }, columnWidths: c.lajur.flatMap(() => [j, L - 2 * j, j]), layout: D.TableLayoutType.FIXED,
      rows: Array.from({ length: tinggi }, (_, r) => new TableRow({ cantSplit: true, children: c.lajur.flatMap((l) => {
        const k = l.kotak[r]
        return [ruang(j), k ? kotakBab([{ t: k.tajuk, z: 15 }, ...(k.nama ? [{ t: k.nama, tebal: true, z: 15 }] : [])], 'putih', L - 2 * j) : ruang(L - 2 * j), ruang(j)]
      }) })) }))
  }

  // Bahagian
  for (const [bi, b] of data.entries()) {
    const w = warnaBahagian(pl, bi + mula)
    const sB = seksyen.filter((x) => x.bab !== 'am' && x.bidang_id === b.id)
    mulaBab(bi + mula + 1, tajukBab(b.nama), w, [...sB.map((x) => x.tajuk), ...b.jk.map((j) => j.nama)])
    const cb = carta.bab?.[b.id]
    if (cb) { tulisCartaBab(cb, b.nama, w); anak.push(new Paragraph({ children: [new PageBreak()] })) }
    const barisPanitia = (panitia: NonNullable<JKEksport['panitia']>, warna: string) => [['Panitia', 'Ketua Panitia', 'Setiausaha'], ...panitia.map((x, i) => [`${i + 1}. ${x.nama}`, x.ketua, x.setiausaha])].map((r, ri) => new TableRow({
      cantSplit: true,
      children: r.map((t, c) => new TableCell({ borders: sempadan, width: { size: [31, 35, 34][c], type: WidthType.PERCENTAGE }, shading: ri === 0 ? { type: ShadingType.CLEAR, fill: warna, color: 'auto' } : c === 0 ? { type: ShadingType.CLEAR, fill: pl.lembut, color: 'auto' } : undefined,
        children: [new Paragraph({ keepNext: ri < panitia.length, children: [new TextRun({ text: t, bold: ri === 0 || c === 0, color: ri === 0 ? 'FFFFFF' : undefined, size: 19 })] })] })),
    }))
    await tulisSeksyen(sB, w, bi + mula + 1)
    for (const [ji, j] of b.jk.entries()) {
      // Satu JK satu muka surat (JK panjang bersambung secara semula jadi ke halaman berikutnya)
      anak.push(new Paragraph({ heading: HeadingLevel.HEADING_2, pageBreakBefore: ji > 0 || sB.length > 0, keepNext: true, keepLines: true, spacing: { before: 240, after: 80 }, children: [tanda(`${bi + mula + 1}.${sB.length + ji + 1}`, new TextRun({ text: `${bi + mula + 1}.${sB.length + ji + 1}  ${j.nama}${j.kod ? `  (${j.kod})` : ''}` }))] }))
      anak.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [...j.ahli.map((a, ri) => a.tajuk ? barisTajukWord(D, a.jawatan, ri < j.ahli.length - 1, a.tengah, j.panitia ? 3 : 2) : new TableRow({
          cantSplit: true,
          children: [
            new TableCell({ borders: sempadan, width: { size: 31, type: WidthType.PERCENTAGE }, shading: { type: ShadingType.CLEAR, fill: pl.lembut, color: 'auto' },
              children: [new Paragraph({ keepNext: ri < j.ahli.length - 1, children: [new TextRun({ text: a.jawatan, bold: true, size: 20 })] })] }),
            new TableCell({ borders: sempadan, columnSpan: j.panitia ? 2 : undefined, width: { size: 69, type: WidthType.PERCENTAGE },
              children: a.nama.map((nm, ni) => new Paragraph({ keepNext: ri < j.ahli.length - 1 || ni < a.nama.length - 1, children: [new TextRun({ text: a.nama.length > 1 ? `${ni + 1}. ${nm}` : nm, size: 20 }), ...(a.pangkat ? [new TextRun({ text: a.pangkat, size: 17, color: '5B6B82', break: 1 })] : [])] })) }),
          ],
        })), ...(j.panitia ? barisPanitia(j.panitia, w) : [])],
      }))
      if (j.bidangTugas.length) {
        anak.push(P('Bidang tugas:', { bold: true, size: 19, before: 120, after: 40 }))
        j.bidangTugas.forEach((t, i) => anak.push(new Paragraph({ indent: { left: 360, hanging: 260 }, spacing: { after: 30 }, children: [new TextRun({ text: `${i + 1}.  ${t}`, size: 19 })] })))
      }
    }
  }

  // Bab Maklumat Am (bab terakhir): seksyen 'am' + Takwim Tahunan (satu jadual setiap bulan)
  const babAm = data.length + mula + 1
  if (seksyenAm.length || takwim) {
    mulaBab(babAm, 'Maklumat Am', warnaBahagian(pl, data.length + mula), [...seksyenAm.map((x) => x.tajuk), ...(takwim ?? []).map((m) => `Takwim ${m.nama} ${s.tahun_semasa}`)])
    await tulisSeksyen(seksyenAm, warnaBahagian(pl, data.length + mula), babAm)
  }
  if (takwim) {
    const ti = data.length + mula, w = warnaBahagian(pl, ti)
    const wBidang = (id: string) => { const i = data.findIndex((x) => x.id === id); return i >= 0 ? warnaBahagian(pl, i + mula) : pl.utama }
    if (seksyenAm.length) anak.push(new Paragraph({ children: [new PageBreak()] }))
    const lebar = [7, 11, 7], baki = (100 - 25) / Math.max(1, bidangTakwim.length)
    const selT = (teks: string[], o: { fill?: string; putih?: boolean; bold?: boolean; span?: number; lebar?: number; tengah?: boolean } = {}) => new TableCell({
      borders: sempadan, columnSpan: o.span, width: o.lebar ? { size: o.lebar, type: WidthType.PERCENTAGE } : undefined,
      shading: o.fill ? { type: ShadingType.CLEAR, fill: o.fill, color: 'auto' } : undefined,
      children: (teks.length ? teks : ['']).map((t) => new Paragraph({ alignment: o.tengah ? AlignmentType.CENTER : undefined, children: [new TextRun({ text: t, size: 15, bold: o.bold, color: o.putih ? 'FFFFFF' : undefined })] })),
    })
    takwim.forEach((m, mi) => {
      if (mi > 0) anak.push(new Paragraph({ children: [new PageBreak()] }))
      anak.push(new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { after: 100 }, children: [tanda(`${babAm}.${seksyenAm.length + mi + 1}`, new TextRun({ text: `${babAm}.${seksyenAm.length + mi + 1}  TAKWIM ${m.nama.toUpperCase()} ${s.tahun_semasa}`, color: w }))] }))
      if (m.tema) anak.push(new Paragraph({ spacing: { after: 100 }, children: [new TextRun({ text: 'Tema / Program: ', bold: true, size: 20 }), new TextRun({ text: m.tema.replace(/\n+/g, ' · '), bold: true, italics: true, size: 20, color: w })] }))
      anak.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({ tableHeader: true, children: [
            ...['Tarikh', 'Hari', 'Mgu'].map((t, i) => selT([t], { fill: w, putih: true, bold: true, lebar: lebar[i], tengah: true })),
            ...bidangTakwim.map((b) => selT([b.nama.toUpperCase()], { fill: wBidang(b.id), putih: true, bold: true, lebar: baki, tengah: true })),
          ] }),
          ...m.baris.map((r) => {
            const h = r.info
            const fill = h.status === 'cuti' ? WARNA_JENIS[h.jenisCuti ?? 'cuti_sekolah'].hex : h.status === 'sekolah' ? undefined : 'F1F5F9'
            const kosong = r.sel.every((x) => !x.length)
            const asas = [selT([String(Number(h.tarikh.slice(8)))], { fill, bold: true, tengah: true }), selT([HARI[h.hari]], { fill }), selT([h.awalMinggu ? `M${h.minggu}` : ''], { fill, bold: true, tengah: true })]
            const isi = kosong && h.label.length
              ? [selT([h.label.join(' · ')], { fill, bold: true, span: bidangTakwim.length, tengah: true })]
              : r.sel.map((akt, i) => selT([...(i === 0 && h.label.length ? [h.label.join(' · ')] : []), ...akt.map((t) => `• ${t}`)], { fill }))
            return new TableRow({ cantSplit: true, children: [...asas, ...isi] })
          }),
        ],
      }))
    })
  }

  // Hiasan = gambar A4 di belakang teks dalam pengepala; satu gambar bagi setiap warna bab
  const hiasan = new Map<string, Uint8Array | null>()
  for (const x of bahagian) { const k = `${x.warna}|${x.no ?? ''}`; if (!x.polos && !x.kulit && x.anak.length && !hiasan.has(k)) hiasan.set(k, await imejHiasan(reka?.hiasan, pl, x.warna, x.no)) }
  const latarKulit = new Map<string, Uint8Array | null>()
  for (const x of bahagian) if (x.kulit) latarKulit.set(x.no!, await imejKulitBab(pl, x.warna, x.no!))
  const pengepala = (x: BahagianWord) => {
    const img = x.kulit ? latarKulit.get(x.no!) : x.polos ? null : hiasan.get(`${x.warna}|${x.no ?? ''}`)
    const dariHalaman = { relative: D.HorizontalPositionRelativeFrom.PAGE, offset: 0 }
    return new D.Header({ children: [new Paragraph({ children: img ? [new D.ImageRun({ type: 'png', data: img, transformation: { width: 794, height: 1123 }, altText: { name: 'Hiasan', description: 'Hiasan muka surat', title: 'Hiasan' },
      floating: { horizontalPosition: dariHalaman, verticalPosition: { relative: D.VerticalPositionRelativeFrom.PAGE, offset: 0 }, behindDocument: true, allowOverlap: true, wrap: { type: D.TextWrappingType.NONE } } })] : [] })] })
  }
  const kaki = await kakiWord(`${s.nama} · Buku Pengurusan ${s.tahun_semasa}`)

  const doc = new Document({
    creator: 'AGIH360', title: `Buku Pengurusan ${s.nama} ${s.tahun_semasa}`,
    features: { updateFields: true },
    styles: {
      default: { document: { run: { font: 'Arial', size: 20 } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', run: { size: 26, bold: true, color: 'FFFFFF' }, paragraph: { shading: { type: ShadingType.CLEAR, fill: pl.utama, color: 'auto' }, spacing: { before: 120, after: 200 } } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', run: { size: 22, bold: true, color: pl.utama } },
      ],
    },
    sections: bahagian.filter((x) => x.anak.length).map((x, i) => ({
      // Muka depan bab pada nombor genap = sebelah depan helaian (kulit bernombor 0); Word menyisip halaman kosong jika perlu
      properties: { type: x.kulit ? D.SectionType.EVEN_PAGE : D.SectionType.NEXT_PAGE, titlePage: i === 0, page: { margin: { top: 1000, bottom: 1000, left: 1100, right: 1100 }, ...(i === 0 ? { pageNumbers: { start: 0 } } : {}) } },
      headers: { default: pengepala(x) }, footers: { default: x.kulit ? new D.Footer({ children: [new Paragraph({ children: [] })] }) : kaki }, children: x.anak,
    })),
  })
  await simpan(await Packer.toBlob(doc), `${s.kod}-Buku-Pengurusan-${s.tahun_semasa}.docx`)
}
