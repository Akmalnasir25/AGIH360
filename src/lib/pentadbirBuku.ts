import type { DataSekolah } from './types'
import type { BarisAhli, JKEksport } from './eksport'

export interface Pentadbir { nama: string; jawatan: string }

const RE_JAWATAN = /^(penasihat|pengerusi|timbalan pengerusi|naib pengerusi|guru besar|pengetua|pk\b|penolong kanan)/i
const SUSUNAN_PK = [/pentadbiran|kurikulum(?<!kokurikulum)/i, /hem|hal ehwal/i, /koku/i, /petang/i, /khas|ppki/i]
const kunci = (n: string) => n.trim().toUpperCase()

/** Guru Besar/Pengetua diikuti Penolong Kanan (daripada tag guru), ikut susunan Pentadbiran → HEM → Kokurikulum → Petang → Pendidikan Khas. */
export function senaraiPentadbir(d: Pick<DataSekolah, 'guru' | 'sekolah'>): Pentadbir[] {
  const pangkat = (j: string) => { const i = SUSUNAN_PK.findIndex((r) => r.test(j)); return i < 0 ? SUSUNAN_PK.length : i }
  const pk = d.guru.filter((g) => g.status !== 'bertukar').flatMap((g) => {
    const jawatan = (g.tag ?? '').split(',').map((t) => t.trim()).find((t) => /^pk\b|^penolong kanan/i.test(t))
    return jawatan ? [{ nama: g.nama, jawatan }] : []
  }).sort((a, b) => pangkat(a.jawatan) - pangkat(b.jawatan))
  const ketua = d.sekolah.nama_ketua?.trim()
  return [...(ketua ? [{ nama: ketua, jawatan: d.sekolah.jawatan_ketua ?? (d.sekolah.jenis === 'SK' ? 'Guru Besar' : 'Pengetua') }] : []), ...pk]
}

/** PK yang menjaga bidang ini menjadi Timbalan Pengerusi; PK lain mengikut susunan biasa sebagai Naib Pengerusi 1, 2, … */
export function pentadbirBidang(semua: Pentadbir[], bidang: string): Pentadbir[] {
  const jaga = [/khas|ppki/i, /koku/i, /hal ehwal|hem/i].find((r) => r.test(bidang)) ?? SUSUNAN_PK[0]
  const timbalan = semua.slice(1).find((p) => jaga.test(p.jawatan))
  return timbalan ? [semua[0], timbalan, ...semua.slice(1).filter((p) => p !== timbalan)] : semua
}

/** Senarai nama guru (bukan jawatankuasa), cth. "Guru Kelas 2027": dipapar tanpa barisan pentadbir. */
export const senaraiGuruSahaja = (nama: string) => /^guru (kelas|pembimbing)\b/i.test(nama.trim())

export const TAJUK_AHLI: BarisAhli = { jawatan: 'Ahli Jawatankuasa', nama: [], tajuk: true, tengah: true }

const barisPentadbir = (pentadbir: Pentadbir[]): BarisAhli[] => pentadbir.map((p, i) => ({
  jawatan: i === 0 ? 'Pengerusi' : i === 1 ? 'Timbalan Pengerusi' : `Naib Pengerusi ${i - 1}`, nama: [p.nama], pangkat: p.jawatan,
}))

/**
 * Jadual JK dua bahagian (paparan buku sahaja; tidak menambah slot atau beban): pentadbir di atas,
 * kemudian jalur "Ahli Jawatankuasa" dan ahli JK. Gelaran Timbalan/Naib yang sudah lengkap dalam JK dikekalkan.
 */
export function tambahPentadbir(ahli: BarisAhli[], pentadbir: Pentadbir[]): BarisAhli[] {
  if (!pentadbir.length) return ahli
  const ikut = new Map(pentadbir.map((p) => [kunci(p.nama), p]))
  const sediaAda = ahli.filter((a) => !a.tajuk && a.nama.length > 0 && RE_JAWATAN.test(a.jawatan) && a.nama.every((n) => ikut.has(kunci(n))))
  const lain = ahli.filter((a) => !sediaAda.includes(a))
  const bawah = lain.filter((a, i) => !a.tajuk || (lain[i + 1] && !lain[i + 1].tajuk))
  const ada = new Set(sediaAda.flatMap((a) => a.nama.map(kunci)))
  const lengkap = pentadbir.every((p) => ada.has(kunci(p.nama))) && sediaAda.some((a) => /^(timbalan|naib)/i.test(a.jawatan))
  let atas: BarisAhli[]
  if (lengkap) atas = sediaAda.flatMap((a) => a.nama.map((n) => ({ jawatan: a.jawatan, nama: [n], pangkat: ikut.get(kunci(n))!.jawatan })))
  else if (bawah.some((a) => !a.tajuk && /^pengerusi\b/i.test(a.jawatan)))
    // JK yang dipengerusikan orang lain (cth. Kelab Kebajikan, PIBG): papar jawatan sebenar pentadbir
    atas = pentadbir.map((p) => ({ jawatan: sediaAda.find((a) => a.nama.some((n) => kunci(n) === kunci(p.nama)))?.jawatan ?? p.jawatan, nama: [p.nama] }))
  else atas = barisPentadbir(pentadbir)
  return bawah.length ? [...atas, TAJUK_AHLI, ...bawah] : atas
}

/** Satu jadual Ketua Panitia & Setiausaha bagi semua panitia dalam bidang; null jika tiada sekurang-kurangnya dua panitia bersetiausaha. */
export function senaraiPanitia(jk: JKEksport[], pentadbir: Pentadbir[]): JKEksport | null {
  const pegang = (j: JKEksport, r: RegExp) => j.ahli.filter((a) => !a.tajuk && r.test(a.jawatan)).flatMap((a) => a.nama).join(', ')
  const panitia = jk.filter((j) => /^panitia\b/i.test(j.nama)).map((j) => ({ nama: j.nama.replace(/^panitia\s+/i, ''), ketua: pegang(j, /^ketua panitia$/i), setiausaha: pegang(j, /^setiausaha$/i) }))
  if (panitia.filter((p) => p.setiausaha).length < 2) return null
  const induk = jk.find((j) => /pengurusan kurikulum/i.test(j.nama))
  const su = induk ? pegang(induk, /^setiausaha$/i) : ''
  return {
    no: 'panitia', kod: null, nama: 'Senarai Ketua Panitia dan Setiausaha', tahap: '', tempoh: '', kosong: 0, bidangTugas: [], panitia,
    ahli: [...barisPentadbir(pentadbir), ...(su ? [{ jawatan: 'Setiausaha', nama: [su] }] : []), TAJUK_AHLI],
  }
}
