import { describe, expect, it } from 'vitest'
import { binaDemo } from './demo'
import { kumpul, type JKEksport } from './eksport'
import { binaKonteks } from './indeks'
import { pentadbirBidang, senaraiGuruSahaja, senaraiPanitia, TAJUK_AHLI, tambahPentadbir } from './pentadbirBuku'

const P = [{ nama: 'Gb', jawatan: 'Guru Besar' }, { nama: 'Pa', jawatan: 'PK Pentadbiran' }, { nama: 'Ph', jawatan: 'PK HEM' }]
const b = (jawatan: string, ...nama: string[]) => ({ jawatan, nama })
const label = (a: { jawatan: string }[]) => a.map((x) => x.jawatan)

describe('jadual JK dua bahagian', () => {
  it('pentadbir, jalur ahli, kemudian ahli asal', () => {
    expect(tambahPentadbir([b('Setiausaha', 'X')], P)).toEqual([
      { ...b('Pengerusi', 'Gb'), pangkat: 'Guru Besar' }, { ...b('Timbalan Pengerusi', 'Pa'), pangkat: 'PK Pentadbiran' }, { ...b('Naib Pengerusi 1', 'Ph'), pangkat: 'PK HEM' },
      TAJUK_AHLI, b('Setiausaha', 'X')])
  })
  it('PK bidang menjadi Timbalan Pengerusi', () => {
    expect(pentadbirBidang(P, 'Hal Ehwal Murid').map((p) => p.nama)).toEqual(['Gb', 'Ph', 'Pa'])
    expect(pentadbirBidang(P, 'Kurikulum').map((p) => p.nama)).toEqual(['Gb', 'Pa', 'Ph'])
  })
  it('gelaran lengkap dikekalkan, tiada nama berulang', () => {
    const r = tambahPentadbir([b('Pengerusi', 'GB'), b('Timbalan Pengerusi', 'Ph'), b('Naib Pengerusi 1', 'Pa'), b('AJK', 'X')], P)
    expect(r.map((a) => a.nama[0])).toEqual(['GB', 'Ph', 'Pa', undefined, 'X'])
    expect(tambahPentadbir([b('Pengerusi', 'Gb'), b('PK HEM', 'Ph'), b('AJK', 'X')], P).flatMap((a) => a.nama)).toEqual(['Gb', 'Pa', 'Ph', 'X'])
  })
  it('JK dengan Pengerusi lain memapar jawatan sebenar; JK tanpa ahli lain tiada jalur', () => {
    expect(label(tambahPentadbir([b('Pengerusi', 'X')], P))).toEqual(['Guru Besar', 'PK Pentadbiran', 'PK HEM', 'Ahli Jawatankuasa', 'Pengerusi'])
    expect(label(tambahPentadbir([b('Pengerusi', 'Gb'), b('PK HEM', 'Ph')], P))).toEqual(['Pengerusi', 'Timbalan Pengerusi', 'Naib Pengerusi 1'])
  })
  it('senarai panitia: ketua & setiausaha dalam satu jadual', () => {
    const jk = (nama: string, ...ahli: ReturnType<typeof b>[]): JKEksport => ({ no: nama, kod: null, nama, tahap: '', tempoh: '', kosong: 0, bidangTugas: [], ahli })
    const r = senaraiPanitia([jk('JK Pengurusan Kurikulum', b('Setiausaha', 'S')), jk('Panitia Sains', b('Ketua Panitia', 'A'), b('Setiausaha', 'B')), jk('Panitia Sejarah', b('Ketua Panitia', 'C'), b('Setiausaha', 'D'))], P)!
    expect(r.panitia).toEqual([{ nama: 'Sains', ketua: 'A', setiausaha: 'B' }, { nama: 'Sejarah', ketua: 'C', setiausaha: 'D' }])
    expect(label(r.ahli).slice(-2)).toEqual(['Setiausaha', 'Ahli Jawatankuasa'])
    expect(senaraiPanitia([jk('Panitia Sains', b('Ketua Panitia', 'A'))], P)).toBeNull()
  })
  it('senarai nama guru dikecualikan', () => {
    expect(['Guru Kelas 2027', 'Guru Pembimbing Koakademik', 'Guru Bertugas Mingguan (Siaraya)', 'JK SEGAK'].filter(senaraiGuruSahaja)).toEqual(['Guru Kelas 2027', 'Guru Pembimbing Koakademik'])
  })
  it('hanya apabila tetapan dihidupkan', () => {
    const k = binaKonteks(binaDemo('SK'))
    const asas = { tunjukKosong: true, gabungPeranan: true }
    const jum = (d: ReturnType<typeof kumpul>) => d.flatMap((x) => x.jk).reduce((n, j) => n + j.ahli.length, 0)
    expect(kumpul(k, {}, { ...asas, pentadbirJK: false })).toEqual(kumpul(k, {}, asas))
    expect(jum(kumpul(k, {}, { ...asas, pentadbirJK: true }))).toBeGreaterThan(jum(kumpul(k, {}, asas)))
  })
})
