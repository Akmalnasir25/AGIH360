import { describe, expect, it } from 'vitest'
import { binaCartaBab } from './cartaBab'
import { susunJKBidang } from './namaJK'
import type { BidangEksport, JKEksport } from './eksport'

const P = [{ nama: 'Gb', jawatan: 'Guru Besar' }, { nama: 'Pa', jawatan: 'PK Pentadbiran' }, { nama: 'Ph', jawatan: 'PK HEM' }, { nama: 'Pk', jawatan: 'PK Kokurikulum' }]
const a = (jawatan: string, ...nama: string[]) => ({ jawatan, nama })
const jk = (nama: string, ...ahli: ReturnType<typeof a>[]): JKEksport => ({ no: nama, kod: null, nama, tahap: '', tempoh: '', kosong: 0, bidangTugas: [], ahli })
const bidang = (nama: string, ...j: JKEksport[]): BidangEksport => ({ id: 'x', huruf: 'A', nama, jk: j })
const isi = (c: ReturnType<typeof binaCartaBab>) => Object.fromEntries(c!.lajur.map((l) => [l.tajuk, l.kotak.map((k) => k.tajuk)]))

describe('carta organisasi induk bab', () => {
  it('HEM: PK HEM jadi Timbalan, unit ikut tiga lajur', () => {
    const c = binaCartaBab(bidang('Hal Ehwal Murid', jk('JK Pengurusan Hal Ehwal Murid', a('Pengerusi', 'Gb'), a('Setiausaha', 'S')), jk('JK Kantin'), jk('JK Pengawas Sekolah'), jk('JK Rancangan Makanan Tambahan (RMT)')), P)!
    expect(c.pentadbir.map((p) => `${p.jawatan}:${p.nama}`)).toEqual(['Pengerusi:Gb', 'Timbalan Pengerusi:Ph', 'Naib Pengerusi 1:Pa', 'Naib Pengerusi 2:Pk'])
    expect(c.urusan).toEqual([{ jawatan: 'Setiausaha', nama: 'S' }])
    expect(isi(c)).toEqual({ 'Pengurusan Bantuan Sekolah': ['Rancangan Makanan Tambahan (RMT)'], 'Program 3K': ['Kantin'], Pengurusan: ['Pengawas Sekolah'] })
  })
  it('Kokurikulum: penyelaras jadi ketua lajur, awalan unit dibuang', () => {
    const c = binaCartaBab(bidang('Kokurikulum', jk('JK Pengurusan Kokurikulum', a('Setiausaha Sukan', 'S'), a('Penyelaras Unit Beruniform', 'U')), jk('Unit Beruniform: Pengakap'), jk('Pasukan Elit: Hoki'), jk('JK MTQ')), P)!
    expect(isi(c)).toEqual({ 'Unit Beruniform': ['Pengakap'], 'Pasukan Elit': ['Hoki'], 'Program Kokurikulum': ['MTQ'] })
    expect(c.lajur.find((l) => l.tajuk === 'Unit Beruniform')!.nama).toBe('U')
  })
  it('Kurikulum: penyelaras lain dalam lajur sendiri, label sama digabung', () => {
    const c = binaCartaBab(bidang('Kurikulum', jk('JK Pengurusan Kurikulum', a('Naib Pengerusi', 'Pa'), a('AJK', 'Z'), a('Delima Petang', 'A'), a('Penyelaras ICT', 'B'), a('Delima Petang', 'C'), a('Prasekolah', 'D')), jk('Panitia Sains')), P)!
    expect(isi(c)).toEqual({ Panitia: ['Sains'], Penyelaras: ['Delima Petang', 'ICT', 'Prasekolah'] })
    expect(c.lajur[1].kotak[0].nama).toBe('A, C')
  })
  it('PPKI: Induk Kokurikulum bukan dalam lajur Kurikulum; satu penyelaras sebaris dengan setiausaha', () => {
    const c = binaCartaBab(bidang('Pendidikan Khas', jk('PPKI – Pengurusan dan Pentadbiran', a('S/U PBD', 'S'), a('Stok / Inventori', 'T')), jk('PPKI – JK Induk Kurikulum'), jk('PPKI – JK Induk Kokurikulum'), jk('PPKI – Panitia Muzik'), jk('PPKI – JK Kewangan')), P)!
    expect(isi(c)).toEqual({ Panitia: ['Muzik'], Kurikulum: ['Induk Kurikulum'], Kokurikulum: ['Induk Kokurikulum'], Pentadbiran: ['Kewangan'] })
    expect(c.urusan.map((u) => u.nama)).toEqual(['S', 'T'])
  })
  it('Kokurikulum disusun ikut jenis, bidang lain tidak berubah', () => {
    const n = ['JK Pengurusan Kokurikulum', 'JK Sukan Tahunan Sekolah', 'Rumah Sukan Merah', 'Unit Beruniform: Pengakap', 'Kelab STEM', 'Pasukan Elit: Hoki', 'Unit Beruniform: TKRS', 'JK MTQ', 'Sukan & Permainan: Hoki', 'Kelab Seni Lukis'].map((nama) => ({ nama }))
    expect(susunJKBidang('Kokurikulum', n).map((x) => x.nama)).toEqual(['JK Pengurusan Kokurikulum', 'Unit Beruniform: Pengakap', 'Unit Beruniform: TKRS', 'Kelab STEM', 'Kelab Seni Lukis', 'Sukan & Permainan: Hoki', 'Pasukan Elit: Hoki', 'Rumah Sukan Merah', 'JK Sukan Tahunan Sekolah', 'JK MTQ'])
    expect(susunJKBidang('Kurikulum', n)).toBe(n)
  })
  it('setiap JK muncul tepat sekali; bidang tanpa JK tiada carta', () => {
    const nama = Array.from({ length: 10 }, (_, i) => `JK ${i}`)
    expect(binaCartaBab(bidang('Lain', jk('Induk'), ...nama.map((n) => jk(n))), P)!.lajur.flatMap((l) => l.kotak)).toHaveLength(10)
    expect(binaCartaBab(bidang('Lain'), P)).toBeNull()
  })
})
