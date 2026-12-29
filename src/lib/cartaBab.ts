import type { BidangEksport } from './eksport'
import { namaPendekJK } from './namaJK'
import { pentadbirBidang, type Pentadbir } from './pentadbirBuku'

export interface KotakCarta { tajuk: string; nama?: string }
export interface CartaBab {
  pentadbir: { jawatan: string; nama: string; pangkat: string }[]
  /** Setiausaha, Penolong Setiausaha, Bendahari dalam JK induk */
  urusan: { jawatan: string; nama: string }[]
  /** Lajur unit; tajuk boleh kosong */
  lajur: { tajuk: string; nama?: string; kotak: KotakCarta[] }[]
}

/** Lajur unit ikut bidang, mengikut susunan paparan: JK masuk ke lajur pertama yang sepadan; lajur tanpa corak menerima baki. */
const LAJUR: [RegExp, [string, RegExp?][]][] = [
  [/khas|ppki/i, [['Panitia', /^panitia/i], ['Kurikulum', /\bkurikulum|psikometrik|PAPR|\bPLC\b|\bRPI\b|\bPBD\b|literasi|inklusif/i], ['Kokurikulum', /kokurikulum|\bsukan|kelab|beruniform|karnival|merentas|kejohanan|talent|\bkem\b/i], ['Hal Ehwal Murid', /\bHEM\b|disiplin|\b3K\b|APDM|elaun|SPBT|RMT|kemenjadian/i], ['Pentadbiran']]],
  [/koku/i, [['Unit Beruniform', /beruniform|GTPS/i], ['Kelab & Persatuan', /^kelab|persatuan/i], ['Sukan & Permainan', /\bsukan/i], ['Pasukan Elit', /^pasukan elit/i], ['Program Kokurikulum']]],
  [/hal ehwal|hem/i, [['Pengurusan Bantuan Sekolah', /RMT|susu|SPBT|bantuan|kebajikan/i], ['Pengurusan'], ['Program 3K', /\b3K\b|kantin|dadah|denggi|kesihatan|keselamatan|bencana/i]]],
  [/^kurikulum/i, [['Panitia', /^panitia/i], ['Pentaksiran & Kecemerlangan', /pentaksiran|prestasi|permata|segak|kbat|kecemerlangan|\bPLC\b|pencerapan|molib/i], ['Program Kurikulum']]],
  [/pentadbiran|pengurusan/i, [['Pengurusan Sekolah', /pengurusan|sumber manusia|kualiti|strategik|mutu|rancangan pendidikan/i], ['Guru & Staf', /guru|penyelaras tahun|penilaian|ladap|staf/i], ['Program & Operasi']]],
]
const RE_URUSAN = /^(naib |penolong |pen\. ?|pembantu )?(setiausaha|s\/u)|^bendahari/i
const kunci = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, '')
const ringkasPenyelaras = (t: string) => t.replace(/^(penyelaras|guru)\s+/i, '')

/** Buang awalan yang sudah disebut oleh tajuk lajur, cth. "Pasukan Elit: Hoki" → "Hoki". */
function namaUnit(nama: string, lajur: string): string {
  const n = namaPendekJK(nama)
  const [awal, ...baki] = n.split(':')
  if (baki.length && kunci(awal) === kunci(lajur)) return baki.join(':').trim()
  return n.replace(/^panitia\s+/i, (m) => (kunci(lajur) === 'panitia' ? '' : m))
}

/** Carta organisasi induk satu bab, dijana daripada JK induk (JK pertama bidang) dan senarai JK bidang itu. */
export function binaCartaBab(b: BidangEksport, semua: Pentadbir[]): CartaBab | null {
  const jk = b.jk.filter((j) => !j.panitia)
  const induk = jk[0]
  if (!induk) return null
  const pentadbir = pentadbirBidang(semua, b.nama).map((p, i) => ({ ...p, pangkat: p.jawatan, jawatan: i === 0 ? 'Pengerusi' : i === 1 ? 'Timbalan Pengerusi' : `Naib Pengerusi ${i - 1}` }))
  const ahli = induk.ahli.filter((a) => !a.tajuk && a.nama.some((n) => n.trim()))
  const urusan = ahli.filter((a) => RE_URUSAN.test(a.jawatan)).map((a) => ({ jawatan: a.jawatan, nama: a.nama.join(', ') }))
  // Penyelaras berlabel: ketua lajur jika labelnya menyebut tajuk lajur, selainnya lajur "Penyelaras"
  const selaras = ahli.filter((a) => !RE_URUSAN.test(a.jawatan) && !/^(ajk|pengerusi|penasihat|timbalan|naib|pk\b|penolong|guru besar|pengetua|penyelaras$)/i.test(a.jawatan))

  const unit = jk.slice(1)
  const takrif = LAJUR.find(([r]) => r.test(b.nama))?.[1]
  let lajur: CartaBab['lajur']
  if (takrif) {
    const isi = new Map<string, KotakCarta[]>(takrif.map(([t]) => [t, []]))
    for (const j of unit) {
      const nama = j.nama.replace(/^PPKI\s*[–-]\s*/i, ''), t = takrif.find(([, r]) => r?.test(nama)) ?? takrif.find(([, r]) => !r)!
      isi.get(t[0])!.push({ tajuk: namaUnit(j.nama, t[0]) })
    }
    lajur = takrif.map(([tajuk]) => ({ tajuk, kotak: isi.get(tajuk)! })).filter((l) => l.kotak.length)
  } else {
    const n = Math.max(1, Math.ceil(unit.length / 3))
    lajur = [0, 1, 2].map((i) => ({ tajuk: '', kotak: unit.slice(i * n, (i + 1) * n).map((j) => ({ tajuk: namaUnit(j.nama, '') })) })).filter((l) => l.kotak.length)
  }
  const baki: KotakCarta[] = []
  for (const a of selaras) {
    const nama = a.nama.join(', '), k = kunci(a.jawatan)
    const l = lajur.find((x) => x.tajuk && !x.nama && k.includes(kunci(x.tajuk)))
    if (l) { l.nama = nama; continue }
    const tajuk = ringkasPenyelaras(a.jawatan), ada = baki.find((x) => kunci(x.tajuk) === kunci(tajuk))
    if (ada) ada.nama += `, ${nama}`
    else baki.push({ tajuk, nama })
  }
  // Satu dua penyelaras sahaja: sebaris dengan setiausaha, tidak perlu lajur sendiri
  if (baki.length < 3) urusan.push(...baki.map((x) => ({ jawatan: x.tajuk, nama: x.nama! })))
  else lajur.push({ tajuk: 'Penyelaras', kotak: baki })
  return { pentadbir, urusan, lajur }
}

/** Skala teks (f) dan ruang menegak (v): carta yang sedikit isinya dibesarkan supaya halaman tidak nampak kosong. */
export function skalaCarta(c: CartaBab): { f: number; v: number } {
  const isi = Math.max(0, ...c.lajur.map((l) => l.kotak.reduce((n, k) => n + (k.nama ? 2 : 1), 0))) + 2 * Math.ceil(c.urusan.length / 4)
  return isi <= 13 ? { f: 1.18, v: 2.4 } : isi <= 16 ? { f: 1.08, v: 1.8 } : isi <= 19 ? { f: 1, v: 1 } : { f: 1.04, v: 1.25 }
}

export const tajukCartaBab = (bidang: string) => `Carta Organisasi Induk ${bidang}`
