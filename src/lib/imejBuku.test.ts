import { describe, expect, it } from 'vitest'
import { adalahAluan, pelanPusing, halamanSendiri, huraiRangkap, imejSebelah, kumpulanJadual, pisahPenutup, saizDataUrl, tutupHalaman } from './imejBuku'
import { binaCarta, kadCarta, kumpul, namaDalamCarta } from './eksport'
import { binaDemo } from './demo'
import { binaKonteks } from './indeks'

const u = (jenis: string, b: number[]) => `data:image/${jenis};base64,${btoa(String.fromCharCode(...b))}`
const png = (w: number, h: number) => u('png', [0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, w >> 8, w & 255, 0, 0, h >> 8, h & 255, 8, 6])
// SOI, APP0 (panjang 4), SOF0
const jpg = (w: number, h: number) => u('jpeg', [0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 1, 0xff, 0xc0, 0, 11, 8, h >> 8, h & 255, w >> 8, w & 255, 1, 0, 0, 0])

describe('Imej seksyen buku', () => {
  it('membaca saiz PNG dan JPEG', () => {
    expect(saizDataUrl(png(500, 833))).toEqual({ w: 500, h: 833 })
    expect(saizDataUrl(jpg(1600, 971))).toEqual({ w: 1600, h: 971 })
    expect(saizDataUrl('data:image/webp;base64,AAAA')).toBeNull()
  })
  it('gambar menegak duduk di sebelah teks; pelan melintang dengan teks panjang kekal besar', () => {
    const isi = 'a'.repeat(2095)
    expect(imejSebelah({ isi, imej: jpg(500, 833) })).toBe(true)
    expect(imejSebelah({ isi, imej: jpg(1600, 971) })).toBe(false)
    expect(imejSebelah({ isi: 'pendek', imej: jpg(1600, 971) })).toBe(true)
    expect(imejSebelah({ isi: null, imej: jpg(500, 833) })).toBe(false)
  })
})

describe('Kata aluan', () => {
  it('mengasingkan penutup tanpa menghilangkan baris', () => {
    expect(adalahAluan('Setitip Harapan Guru Besar')).toBe(true)
    expect(adalahAluan('Lencana Sekolah')).toBe(false)
    const panjang = 'a'.repeat(90)
    expect(pisahPenutup(`Salam\n\n${panjang}\n\n#SPeGo\n\nNAMA\nGuru Besar`)).toEqual({ badan: ['Salam', panjang], penutup: ['#SPeGo', 'NAMA', 'Guru Besar'] })
  })
})

describe('Halaman sendiri & rangkap', () => {
  it('memilih seksyen yang betul', () => {
    const t = ['Maklumat Sekolah', 'Sejarah Sekolah', 'Lencana Sekolah', 'Lagu Sekolah', 'Hala Tuju Sekolah', 'Ikrar']
    expect(t.filter(halamanSendiri)).toEqual(['Maklumat Sekolah', 'Sejarah Sekolah', 'Ikrar'])
    expect(t.filter(tutupHalaman)).toEqual(['Maklumat Sekolah', 'Sejarah Sekolah', 'Lagu Sekolah', 'Ikrar'])
  })
  it('hanya pelan bergambar lebar tanpa teks dipusing satu halaman penuh', () => {
    const png = (w: number, h: number) => 'data:image/png;base64,' + btoa('\x89PNG' + '\0'.repeat(14) + String.fromCharCode(w >> 8, w & 255, 0, 0, h >> 8, h & 255))
    const x = (tajuk: string, w: number, h: number, isi: string | null = null) => pelanPusing({ tajuk, isi, imej: png(w, h) })
    expect([x('Pelan Bangunan Sekolah', 1600, 971), x('Pelan Kebakaran Sekolah', 700, 900), x('Pelan Strategik', 1600, 971, 'Teks'), x('Lencana Sekolah', 900, 700)]).toEqual([true, false, false, false])
    expect(pelanPusing({ tajuk: 'Pelan', isi: null, imej: null })).toBe(false)
  })
  it('menghurai ikrar tanpa menghilangkan baris', () => {
    const r = huraiRangkap(`IKRAR A\n${'a'.repeat(90)}\n\n- satu\n- dua\n\nIKRAR B\nBahawasanya kami\nGuru-guru`)
    expect(r.map((x) => [x.subtajuk, x.jenis, x.baris.length])).toEqual([['IKRAR A', 'biasa', 1], [undefined, 'senarai', 2], ['IKRAR B', 'rangkap', 2]])
  })
})

describe('Carta organisasi', () => {
  it('semua JK disenaraikan dan PK tanpa bidang tidak hilang', () => {
    const d = binaDemo('SK')
    d.guru.push({ ...d.guru[0], id: 'pk-petang', nama: 'PK PETANG UJIAN', tag: 'PK Petang, Sesi Petang' })
    const k = binaKonteks(d)
    const data = kumpul(k, {}, { tunjukKosong: false, gabungPeranan: true })
    const c = binaCarta(k, data)
    expect(c.pkLain).toEqual([{ nama: 'PK PETANG UJIAN', jawatan: 'PK Petang' }])
    expect(c.cabang.map((x) => x.jk.length)).toEqual(data.map((b) => b.jk.length))
    // Demo: PK Pentadbiran mengetuai Pentadbiran dan Kurikulum → satu kad sahaja
    const kad = kadCarta(c)
    const nama = kad.map((x) => x.nama).filter(Boolean)
    expect(new Set(nama).size).toBe(nama.length)
    expect(kad.map((x) => x.tajuk).join(' & ').split(' & ')).toEqual(expect.arrayContaining([...c.cabang.map((x) => x.bidang), 'PK Petang']))
    expect(namaDalamCarta('PPKI – JK PLC')).toBe('JK PLC')
  })
})

describe('kumpulanJadual', () => {
  it('kumpulkan baris berturutan dan beri warna berbeza', () => {
    const k = kumpulanJadual(['Kum.', 'Nama guru'], [['1', 'A'], ['1', 'B'], ['2', 'C']])!
    expect(k.map((x) => [x.nama, x.mula, x.bil])).toEqual([['1', 0, 2], ['2', 2, 1]])
    expect(k[0].warna).not.toEqual(k[1].warna)
  })
  it('jadual biasa tidak terkesan', () => {
    expect(kumpulanJadual(['Bil', 'Nama'], [['1', 'A']])).toBeNull()
    expect(kumpulanJadual(['Kum.', 'Nama'], [['1', 'A'], ['', 'B']])).toBeNull()
  })
})
