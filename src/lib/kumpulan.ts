import type { DataSekolah, Slot } from './types'

/**
 * Jawatan "ahli kumpulan": satu baris jawatan yang mewakili sekumpulan guru tanpa lantikan individu.
 *
 *   semua_guru        → "Semua Guru"              — TIDAK dikira dalam beban
 *   teks              → teks bebas (slot.label)    — TIDAK dikira (cth. "Semua PPM")
 *   peranan:<id>      → pemegang peranan tersebut  — dikira (cth. Semua Guru Kelas, Semua Penyelaras)
 *   jk:<id>           → ahli JK / panitia tersebut — dikira (cth. Semua Guru Panitia BM)
 *   subjek:<teks>     → guru yang subjek ajarnya mengandungi teks — dikira (cth. Semua Guru PJK)
 *
 * Bagi kumpulan yang dikira, mata jawatan ditambah kepada setiap ahli.
 */
export type JenisKumpulan = 'semua_guru' | 'teks' | 'peranan' | 'jk' | 'subjek'

export function hurai(kod: string | null | undefined): { jenis: JenisKumpulan; nilai: string } | null {
  if (!kod) return null
  const [j, ...r] = kod.split(':')
  const nilai = r.join(':')
  if (j === 'semua_guru' || j === 'teks') return { jenis: j, nilai: '' }
  if ((j === 'peranan' || j === 'jk' || j === 'subjek') && nilai) return { jenis: j, nilai }
  return { jenis: 'teks', nilai: '' }
}

export const dikiraKumpulan = (kod: string | null | undefined) => { const h = hurai(kod); return !!h && h.jenis !== 'semua_guru' && h.jenis !== 'teks' }

const staf = (tag: string | null) => /staf sokongan/i.test(tag ?? '')

/** Label lalai untuk kumpulan (jika slot.label kosong). */
export function labelKumpulan(d: Pick<DataSekolah, 'peranan' | 'jawatankuasa'>, kod: string | null | undefined): string {
  const h = hurai(kod)
  if (!h) return ''
  if (h.jenis === 'semua_guru') return 'Semua Guru'
  if (h.jenis === 'peranan') return `Semua ${d.peranan.find((p) => p.id === h.nilai)?.nama ?? 'pemegang peranan'}`
  if (h.jenis === 'jk') return `Semua ahli ${(d.jawatankuasa.find((j) => j.id === h.nilai)?.nama ?? 'JK').replace(/^(jawatankuasa|jk|ajk)\s+/i, '')}`
  if (h.jenis === 'subjek') return `Semua guru ${h.nilai}`
  return 'Ahli kumpulan'
}

/** Nama paparan jawatan kumpulan: label slot jika ada, jika tidak label lalai. */
export const namaKumpulan = (d: Pick<DataSekolah, 'peranan' | 'jawatankuasa'>, s: Slot) => s.label?.trim() || labelKumpulan(d, s.kumpulan)

/**
 * Ahli bagi slot kumpulan yang dikira (null = tidak dikira).
 * `pemegang` = lantikan individu (slot → guru) tahun semasa; slot kumpulan lain tidak diambil kira (elak kitaran).
 */
export function ahliKumpulan(d: DataSekolah, s: Slot, pemegang: Map<string, string>): string[] | null {
  const h = hurai(s.kumpulan)
  if (!h || h.jenis === 'semua_guru' || h.jenis === 'teks') return null
  const aktif = new Set(d.guru.filter((g) => g.status === 'aktif').map((g) => g.id))
  const out = new Set<string>()
  if (h.jenis === 'subjek') {
    const t = h.nilai.toLowerCase()
    for (const g of d.guru) if (aktif.has(g.id) && !staf(g.tag) && (g.kepakaran ?? '').toLowerCase().includes(t)) out.add(g.id)
  } else {
    for (const x of d.slot) {
      if (x.kumpulan || x.id === s.id) continue
      if (h.jenis === 'peranan' ? x.peranan_id !== h.nilai : x.jawatankuasa_id !== h.nilai) continue
      const g = pemegang.get(x.id)
      if (g && aktif.has(g)) out.add(g)
    }
  }
  return [...out]
}

/** Penanda dalam `pemegangSlot` untuk slot kumpulan — slot dianggap "diisi" (bukan kosong). */
export const PEMEGANG_KUMPULAN = '__kumpulan__'
