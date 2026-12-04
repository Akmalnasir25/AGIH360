import { describe, expect, it, vi } from 'vitest'
import ExcelJS from 'exceljs'
import JSZip from 'jszip'
import { binaBulanTakwim, binaHari, kalendarLalai, keExcelTakwim, kumpulanNegeri, ringkasTakwim } from './takwim'
import type { KalendarHari } from './types'
import { binaDemo } from './demo'
import { binaKonteks } from './indeks'
import { binaCarta, keWordBuku, kumpul } from './eksport'

const ditangkap: { blob: Blob; nama: string }[] = []
vi.mock('file-saver', () => ({ saveAs: (blob: Blob, nama: string) => ditangkap.push({ blob, nama }) }))

const kal = (): KalendarHari[] => kalendarLalai(2027, 'Perak')!.entri.map((x, i) => ({ ...x, id: String(i), tahun: 2027 }))

describe('takwim 2027 Kumpulan B (Perak)', () => {
  const hari = binaHari(2027, kal(), 'B')
  const h = (t: string) => hari.find((x) => x.tarikh === t)!
  it('minggu & hari persekolahan', () => {
    const r = ringkasTakwim(hari)
    expect(r.minggu).toBe(42)
    expect(r.mula).toBe('2027-01-04')
    expect(r.akhir).toBe('2027-12-03')
    // KPM: 203 hari (kebangsaan) − 3 cuti negeri Perak pada hari sekolah (Thaipusam, Nuzul Al-Quran, Keputeraan Sultan)
    expect(r.hariSekolah).toBe(200)
  })
  it('tarikh penting', () => {
    expect(h('2027-01-04')).toMatchObject({ status: 'sekolah', minggu: 1, hariKe: 1, awalMinggu: true })
    expect(h('2027-01-22').status).toBe('cuti')          // Thaipusam (Perak)
    expect(h('2027-03-15')).toMatchObject({ minggu: 9, awalMinggu: true })
    expect(h('2027-06-07')).toMatchObject({ status: 'cuti', minggu: 18 })  // Keputeraan Agong
    expect(h('2027-06-08').status).toBe('sekolah')
    expect(h('2027-11-05').label).toContain('Hari Keputeraan Sultan Perak')
    expect(h('2027-11-29')).toMatchObject({ minggu: 42 })
    expect(h('2027-12-06').status).toBe('cuti')
    expect(h('2027-03-08').minggu).toBeUndefined()       // minggu cuti penggal tidak bernombor
  })
  it('kumpulan negeri', () => {
    expect(kumpulanNegeri('Perak')).toBe('B')
    expect(kumpulanNegeri('Kelantan')).toBe('A')
    expect(kalendarLalai(2027, 'Kedah')).toBeNull()
  })
})

describe('takwim → eksport', () => {
  const d = binaDemo('SK')
  const k = binaKonteks(d)
  const bidang = [...d.bidang].sort((a, b) => a.susunan - b.susunan)
  const bulan = binaBulanTakwim(d.sekolah.tahun_semasa, binaHari(d.sekolah.tahun_semasa, d.kalendar, 'B'), d.takwim, bidang)

  it('demo ada kalendar & aktiviti; Januari 31 baris', () => {
    expect(d.kalendar.length).toBeGreaterThan(20)
    expect(bulan[0].baris.length).toBe(31)
    expect(bulan[0].baris[3].sel.flat()).toContain('Hari Pertama Persekolahan')
  })
  it('Excel: 12 helaian bulan', async () => {
    ditangkap.length = 0
    await keExcelTakwim(d.sekolah.nama, d.sekolah.tahun_semasa, bulan, bidang)
    const wb = new ExcelJS.Workbook()
    await wb.xlsx.load(await ditangkap[0].blob.arrayBuffer())
    expect(wb.worksheets.length).toBe(12)
    expect(wb.worksheets[0].name).toBe('JANUARI')
  }, 30000)
  it('Buku Word mengandungi bahagian Takwim', async () => {
    ditangkap.length = 0
    const data = kumpul(k, {}, { tunjukKosong: false, gabungPeranan: true })
    await keWordBuku(d.sekolah, data, binaCarta(k, data), [], undefined, [], bulan, bidang)
    const zip = await JSZip.loadAsync(await ditangkap[0].blob.arrayBuffer())
    const xml = await zip.file('word/document.xml')!.async('string')
    expect(xml).toContain('TAKWIM TAHUNAN ' + d.sekolah.tahun_semasa)
    expect(xml).toContain('Mesyuarat Agung PIBG')
    expect(xml).toContain('Hari Keputeraan Sultan Perak')
  }, 30000)
})

describe('Minggu akademik & sandaran', () => {
  const kal = kalendarLalai(2027, 'Perak')!.entri.map((e, i) => ({ ...e, id: String(i), tahun: 2027 })) as KalendarHari[]
  const hari = binaHari(2027, kal, 'B')
  it('senarai minggu ikut takwim', async () => {
    const { senaraiMinggu, julatTarikh } = await import('./takwim')
    const m = senaraiMinggu(hari, kal, 2027, 'B')
    expect(m.find((x) => x.minggu === 8)).toMatchObject({ mula: '2027-03-01', tamat: '2027-03-05' })
    expect(m.some((x) => x.hariSekolah === 0)).toBe(false)
    expect(hari.find((x) => x.tarikh === '2027-02-10')?.minggu).toBeUndefined()
    expect(m.length).toBe(42)
    expect(m[0]).toMatchObject({ minggu: 1, mula: '2027-01-04', tamat: '2027-01-08' })
    expect(julatTarikh(m[0].mula, m[0].tamat)).toBe('4 – 8 Januari 2027')
    expect(m.reduce((a, x) => a + x.hariSekolah, 0)).toBe(200)
  })
  it('sandaran ada semua helaian', async () => {
    const { barisSandaran } = await import('./sandaran')
    const d = binaDemo('SK')
    const b = barisSandaran(d)
    expect(Object.keys(b)).toContain('Guru')
    expect(b.Guru.length).toBe(d.guru.length)
  })
})
