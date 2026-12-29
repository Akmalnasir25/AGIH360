/** Agihan blok buku ke halaman A4 ikut tinggi yang diukur (tanpa DOM supaya boleh diuji). */
export interface BlokSusun {
  /** tanpa hiasan latar (cth. surat rasmi) */
  polos?: boolean
  key: string
  kod?: string
  /** key kepala jadual yang diulang jika blok ini jatuh di halaman baharu */
  ulang?: string
  /** mula di halaman baharu */
  baru?: boolean
  /** tajuk/kepala: mesti sehalaman dengan blok selepasnya */
  ikat?: boolean
  /** tinggi tidak mengecil dengan zoom (gambar), jadi kumpulannya tidak dimampatkan */
  tetap?: boolean
  /** had mampatan khusus (lalai SKALA_MIN) */
  skalaMin?: number
}
/** Cetakan dua belah: kulit = ms 0 (sebelah depan), jadi ms genap = depan helaian, ganjil = belakang. Benar jika satu halaman kosong perlu disisip dahulu. */
export const perluBelakang = (ms: number, sebelah: 'depan' | 'belakang') => (ms % 2 === 0) !== (sebelah === 'depan')

export interface HalamanSusun<T> { blok: T[]; skala: number }

/** Teks 11px masih selesa dibaca pada 88%. */
export const SKALA_MIN = 0.88
/** Halaman akhir yang terisi kurang daripada ini dianggap hampir kosong. */
export const HAD_HAMPIR_KOSONG = 0.25
const TINGGI_LALAI = 80

function agih<T extends BlokSusun>(blok: T[], tinggi: Record<string, number>, had: number, skala: number) {
  const kepala = new Map(blok.map((b) => [b.key, b]))
  const t = (k: string) => (tinggi[k] ?? TINGGI_LALAI) * skala
  const halaman: T[][] = [[]]
  let h = 0
  blok.forEach((b, i) => {
    // Tajuk berturutan + blok pertama selepasnya dikira sebagai satu unit
    let unit = t(b.key)
    for (let j = i; blok[j].ikat && blok[j + 1] && !blok[j + 1].baru; j++) unit += t(blok[j + 1].key)
    const perlu = unit <= had ? unit : t(b.key)
    if (h + perlu > had && halaman[halaman.length - 1].length) {
      halaman.push([]); h = 0
      const k = b.ulang ? kepala.get(b.ulang) : undefined
      if (k) { halaman[halaman.length - 1].push({ ...k, key: `${k.key}#${halaman.length}`, kod: undefined }); h += t(k.key) }
    }
    halaman[halaman.length - 1].push(b); h += t(b.key)
  })
  return { halaman, akhir: h }
}

/**
 * Setiap kumpulan (bermula pada blok `baru`) disusun berasingan. Jika halaman akhirnya hampir kosong,
 * kumpulan dimampatkan sedikit demi sedikit sehingga lebihan itu muat di halaman sebelumnya.
 */
export function susunHalaman<T extends BlokSusun>(blok: T[], tinggi: Record<string, number>, had: number): HalamanSusun<T>[] {
  const kumpulan: T[][] = []
  for (const b of blok) { if (b.baru || !kumpulan.length) kumpulan.push([]); kumpulan[kumpulan.length - 1].push(b) }
  return kumpulan.flatMap((g) => {
    const asal = agih(g, tinggi, had, 1)
    let pilih = asal.halaman, skala = 1
    if (asal.halaman.length > 1 && asal.akhir < had * HAD_HAMPIR_KOSONG && !g.some((b) => b.tetap)) {
      const min = Math.max(...g.map((b) => b.skalaMin ?? 0)) || SKALA_MIN
      for (let p = 99; p >= Math.round(min * 100); p--) {
        const cuba = agih(g, tinggi, had, p / 100)
        if (cuba.halaman.length < asal.halaman.length) { pilih = cuba.halaman; skala = p / 100; break }
      }
    }
    return pilih.map((b) => ({ blok: b, skala }))
  })
}
