/** Saiz imej (px) terus daripada data URL PNG/JPEG, tanpa menunggu imej dimuat. null = format tidak dikenali. */
export function saizDataUrl(url: string): { w: number; h: number } | null {
  try {
    const bin = atob(url.slice(url.indexOf(',') + 1))
    const b = (i: number) => bin.charCodeAt(i)
    const u16 = (i: number) => (b(i) << 8) | b(i + 1)
    if (bin.startsWith('\x89PNG')) return { w: u16(18), h: u16(22) }
    if (b(0) !== 0xff || b(1) !== 0xd8) return null
    for (let i = 2; i + 8 < bin.length;) {
      if (b(i) !== 0xff) return null
      const m = b(i + 1)
      if (m === 0xff) { i++; continue }
      // SOF0–SOF15 kecuali DHT (C4), JPG (C8), DAC (CC)
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: u16(i + 7), h: u16(i + 5) }
      i += 2 + u16(i + 2)
    }
  } catch { /* bukan base64 yang sah */ }
  return null
}

/** Imej seksyen diletak kecil di sebelah teks: teks pendek (apa-apa imej), atau teks sederhana jika imej menegak (cth. gambar Guru Besar). */
export function imejSebelah(x: { isi: string | null; imej: string | null }): boolean {
  const n = x.isi?.length ?? 0
  if (!x.imej || !n) return false
  if (n < 1400) return true
  const s = n < 2400 ? saizDataUrl(x.imej) : null
  return !!s && s.h > s.w
}

/** Seksyen kata aluan (cth. "Setitip Harapan Guru Besar"): gambar berbingkai di kiri atas, teks mengalir di sebelah dan di bawahnya. */
export const adalahAluan = (tajuk: string) => /setitip harapan|kata[- ]?kata aluan|kata aluan|perutusan/i.test(tajuk)

/** Asingkan penutup kata aluan (slogan, nama, jawatan, sekolah) daripada isi: perenggan akhir yang semua barisnya pendek. */
export function pisahPenutup(isi: string): { badan: string[]; penutup: string[] } {
  const ps = isi.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  let i = ps.length
  while (i > 1 && ps[i - 1].split('\n').every((b) => b.trim().length <= 60)) i--
  return { badan: ps.slice(0, i), penutup: ps.slice(i).flatMap((p) => p.split('\n').map((b) => b.trim())) }
}

/** Seksyen yang mendapat satu halaman sendiri (bermula di halaman baharu, dan seksyen selepasnya juga). */
export const halamanSendiri = (tajuk: string) => /^(maklumat sekolah|sejarah sekolah|ikrar|jadual guru bertugas)\b/i.test(tajuk.trim())

/** Seksyen selepas ini bermula di halaman baharu. Lagu berkongsi halaman dengan seksyen sebelumnya (Lencana) tetapi menutup halaman itu. */
export const tutupHalaman = (tajuk: string) => halamanSendiri(tajuk) || /^lagu sekolah\b/i.test(tajuk.trim())

/** Sejarah sekolah tanpa gambar yang muat satu halaman: tulisan lebih besar supaya halaman tidak nampak kosong. */
export const tulisanBesar = (x: { tajuk: string; isi: string | null; imej: string | null }) => /^sejarah sekolah\b/i.test(x.tajuk.trim()) && !x.imej && !!x.isi && x.isi.length < 1900 && !x.isi.includes(' | ')

/** Pelan (bangunan, kebakaran …) bergambar lebar tanpa teks: satu muka surat portrait sendiri, gambarnya dipusing 90° supaya memenuhi halaman. */
export function pelanPusing(x: { tajuk: string; isi: string | null; imej: string | null }): boolean {
  if (!/^pelan\b/i.test(x.tajuk.trim()) || !x.imej || x.isi?.trim()) return false
  const s = saizDataUrl(x.imej)
  return !!s && s.w > s.h
}

/** Seksyen berangkap: rangkapnya dipapar di tengah halaman dengan tulisan lebih besar. */
export const adalahRangkap = (tajuk: string) => /^(lagu sekolah|ikrar)\b/i.test(tajuk.trim())

export interface BahagianRangkap { subtajuk?: string; jenis: 'rangkap' | 'senarai' | 'biasa'; baris: string[] }
/** Huraikan lagu / ikrar kepada rangkap (baris pendek berturutan), senarai "- " dan perenggan biasa. */
export function huraiRangkap(isi: string): BahagianRangkap[] {
  return isi.split(/\n\s*\n/).map((p) => p.split('\n').map((b) => b.trim()).filter(Boolean)).filter((b) => b.length).map((b) => {
    const subtajuk = b[0].length <= 60 && b[0] === b[0].toUpperCase() && /[A-Z]/.test(b[0]) ? b[0] : undefined
    const baris = subtajuk ? b.slice(1) : b
    if (baris.length && baris.every((x) => /^[-•]\s+/.test(x))) return { subtajuk, jenis: 'senarai', baris: baris.map((x) => x.replace(/^[-•]\s+/, '')) }
    return { subtajuk, jenis: baris.length > 1 && baris.every((x) => x.length <= 60) ? 'rangkap' : 'biasa', baris }
  })
}

/** Warna blok kumpulan (jadual yang lajur pertamanya "Kum."): `kuat` = label kumpulan, `lembut` = latar baris. */
export const WARNA_KUMPULAN = [
  { kuat: '2B50C8', lembut: 'DDE6FC' },
  { kuat: 'C62828', lembut: 'FBE0E0' },
  { kuat: 'A87400', lembut: 'FDF0C4' },
  { kuat: '0F7B5F', lembut: 'D8F1E7' },
]
export interface KumpulanJadual { nama: string; mula: number; bil: number; warna: (typeof WARNA_KUMPULAN)[number] }
/** Kumpulan baris berturutan dalam jadual yang lajur pertamanya "Kum." / "Kumpulan". null = jadual biasa. */
export function kumpulanJadual(kepala: string[], isi: string[][]): KumpulanJadual[] | null {
  if (!/^kum(\.|pulan)?$/i.test(kepala[0] ?? '') || !isi.length || isi.some((r) => !r[0])) return null
  const k: KumpulanJadual[] = []
  isi.forEach((r, i) => {
    const akhir = k[k.length - 1]
    if (akhir && akhir.nama === r[0]) akhir.bil++
    else k.push({ nama: r[0], mula: i, bil: 1, warna: WARNA_KUMPULAN[k.length % WARNA_KUMPULAN.length] })
  })
  return k
}
