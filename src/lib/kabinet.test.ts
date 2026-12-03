import { describe, expect, it, vi } from 'vitest'
import { binaKabinet, keExcelKabinet, kelasPeranan, namaPendekJK, pecahSubjek } from './kabinet'
import { binaDemo } from './demo'
import { binaKonteks } from './indeks'

const ditangkap: { blob: Blob; nama: string }[] = []
vi.mock('file-saver', () => ({ saveAs: (blob: Blob, nama: string) => ditangkap.push({ blob, nama }) }))

describe('kabinet', () => {
  it('kelaskan peranan ke Ketua / SU / AJK', () => {
    for (const n of ['Pengerusi', 'Ketua Panitia', 'Penyelaras', 'Guru Penasihat', 'Ketua Rumah', 'Penasihat']) expect(kelasPeranan(n)).toBe('ketua')
    for (const n of ['Setiausaha', 'Penolong Setiausaha', 'SU']) expect(kelasPeranan(n)).toBe('su')
    for (const n of ['AJK', 'Naib Pengerusi', 'Warden', 'Bendahari']) expect(kelasPeranan(n)).toBe('ajk')
  })
  it('ringkaskan nama JK & pecah subjek', () => {
    expect(namaPendekJK('JK Pengurusan  Sekolah')).toBe('Pengurusan Sekolah')
    expect(namaPendekJK('Jawatankuasa Disiplin')).toBe('Disiplin')
    expect(pecahSubjek('Matematik, Sejarah, ')).toEqual(['Matematik', 'Sejarah'])
  })
  it('jumlah tugas = semua lantikan guru; eksport Excel 2 helaian', async () => {
    const k = binaKonteks(binaDemo('SK'))
    const { bidang, baris } = binaKabinet(k)
    for (const b of baris) expect(b.jumlah).toBe((k.lantikanGuru.get(b.g.id) ?? []).length)
    await keExcelKabinet(k.data.sekolah.nama, 2027, bidang, baris)
    const E = (await import('exceljs')).default
    const wb = new E.Workbook()
    await wb.xlsx.load(await ditangkap[0].blob.arrayBuffer())
    expect(wb.worksheets.map((w) => w.name)).toEqual(['TUGAS', 'SUBJEK AJAR'])
    expect(wb.getWorksheet('TUGAS')!.getCell(6, 2).value).toBe(baris[0].g.nama)
    expect(wb.getWorksheet('TUGAS')!.rowCount).toBe(5 + baris.length)
  }, 30000)
})
