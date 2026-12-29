/**
 * Seksyen buku yang dipapar sebagai surat rasmi (kepala surat KPM + format surat), cth. "Surat Penurunan Kuasa".
 *
 * Format isi (perenggan dipisah baris kosong):
 *   - perenggan pertama            → penerima (baris "Tarikh : ..." di mana-mana perenggan → tarikh, rata kanan sebaris penerima)
 *   - satu baris HURUF BESAR        → perkara (tebal)
 *   - setiap baris bermula " atau “ → slogan (tebal)
 *   - "Saya yang menjalankan amanah"→ akuan; perenggan selepasnya = tandatangan (baris pertama tebal)
 *   - "2. ..."                      → perenggan bernombor (inden gantung)
 *   - **teks**                      → tebal dalam baris
 */
export const adalahSurat = (tajuk: string) => /penurunan kuasa/i.test(tajuk)

export type JenisBlokSurat = 'penerima' | 'perkara' | 'perenggan' | 'bernombor' | 'slogan' | 'akuan' | 'tandatangan'
export interface BlokSurat { jenis: JenisBlokSurat; baris: string[]; no?: string }
export interface Surat { tarikh: string | null; blok: BlokSurat[] }

const RE_TARIKH = /^\s*tarikh\s*:\s*(.*)$/i
const besar = (t: string) => t === t.toUpperCase() && /[A-Z]/.test(t)

export function huraiSurat(isi: string): Surat {
  let tarikh: string | null = null
  const blok: BlokSurat[] = []
  let lepasAkuan = false
  isi.split(/\n\s*\n/).forEach((para) => {
    const baris = para.split('\n').map((b) => b.trim()).filter((b) => {
      const m = b.match(RE_TARIKH)
      if (m) { tarikh = m[1].trim(); return false }
      return !!b
    })
    if (!baris.length) return
    if (lepasAkuan) { blok.push({ jenis: 'tandatangan', baris }); lepasAkuan = false; return }
    if (!blok.length) { blok.push({ jenis: 'penerima', baris: baris.filter((b) => !/^kepada\s*:?$/i.test(b)) }); return }
    if (/^saya yang menjalankan amanah/i.test(baris[0])) { blok.push({ jenis: 'akuan', baris }); lepasAkuan = true; return }
    if (baris.every((b) => /^["“]/.test(b))) { blok.push({ jenis: 'slogan', baris }); return }
    if (baris.length === 1 && besar(baris[0]) && baris[0].length <= 90) { blok.push({ jenis: 'perkara', baris }); return }
    const m = baris[0].match(/^(\d+)\.\s+(.*)$/)
    if (m) { blok.push({ jenis: 'bernombor', no: m[1], baris: [m[2], ...baris.slice(1)] }); return }
    blok.push({ jenis: 'perenggan', baris })
  })
  return { tarikh, blok }
}

/** Pecah baris kepada segmen biasa/tebal ikut **...** */
export function segmenTebal(t: string): { teks: string; tebal: boolean }[] {
  return t.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((x) => (x.startsWith('**') && x.endsWith('**') ? { teks: x.slice(2, -2), tebal: true } : { teks: x, tebal: false }))
}
