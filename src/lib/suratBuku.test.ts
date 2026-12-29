import { describe, expect, it } from 'vitest'
import { adalahSurat, huraiSurat, segmenTebal } from './suratBuku'

const CONTOH = `SEMUA GURU
SEMUA ANGGOTA KUMPULAN PELAKSANA (AKP)
SK PENGKALAN PEGOH
Tarikh : 4 Januari 2027

PELANTIKAN BAGI MENJALANKAN TUGAS TAMBAHAN

Dengan hormatnya perkara di atas dirujuk.

2. Saya sebagai Guru Besar **MOHD AZHARRI BIN OTHMAN** dengan ini melantik.

“MALAYSIA MADANI”
“BERKHIDMAT UNTUK NEGARA”

Saya yang menjalankan amanah,

MOHD AZHARRI BIN OTHMAN
Guru Besar`

describe('suratBuku', () => {
  it('kenal seksyen surat ikut tajuk', () => {
    expect(adalahSurat('Surat Penurunan Kuasa')).toBe(true)
    expect(adalahSurat('Setitip Harapan Guru Besar')).toBe(false)
  })

  it('hurai blok surat ikut format', () => {
    const { tarikh, blok } = huraiSurat(CONTOH)
    expect(tarikh).toBe('4 Januari 2027')
    expect(blok.map((b) => b.jenis)).toEqual(['penerima', 'perkara', 'perenggan', 'bernombor', 'slogan', 'akuan', 'tandatangan'])
    expect(blok[0].baris).toEqual(['SEMUA GURU', 'SEMUA ANGGOTA KUMPULAN PELAKSANA (AKP)', 'SK PENGKALAN PEGOH'])
    expect(blok[3].no).toBe('2')
    expect(blok[6].baris).toEqual(['MOHD AZHARRI BIN OTHMAN', 'Guru Besar'])
  })

  it('buang "Kepada:" daripada penerima', () => {
    expect(huraiSurat('Kepada:\nSEMUA GURU\n\nIsi.').blok[0].baris).toEqual(['SEMUA GURU'])
  })

  it('pecah teks tebal **...**', () => {
    expect(segmenTebal('Guru Besar **AHMAD** dengan ini')).toEqual([
      { teks: 'Guru Besar ', tebal: false }, { teks: 'AHMAD', tebal: true }, { teks: ' dengan ini', tebal: false },
    ])
  })
})
