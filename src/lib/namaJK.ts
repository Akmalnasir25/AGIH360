/** Nama JK ringkas untuk kotak carta: tanpa "PPKI – " dan tanpa "JK"/"AJK"/"Unit Program" di depan. */
export const namaPendekJK = (nama: string) => nama.replace(/^PPKI\s*[–-]\s*/i, '').replace(/^A?JK\s+/i, '').trim()

const KUMPULAN_KOKU = [/beruniform|\bGTPS\b/i, /^kelab|^persatuan/i, /^sukan & permainan/i, /^pasukan elit/i, /^rumah sukan/i, /\bsukan/i]
/** Kokurikulum: JK induk dahulu, kemudian ikut jenis (beruniform → kelab → sukan & permainan → pasukan elit → rumah sukan → JK sukan → program); susunan asal kekal dalam setiap jenis. */
export function susunJKBidang<T extends { nama: string }>(bidang: string, jk: T[]): T[] {
  if (!/^(pengurusan )?kokurikulum/i.test(bidang.trim())) return jk
  const pangkat = (n: string) => { const i = KUMPULAN_KOKU.findIndex((r) => r.test(n)); return i < 0 ? KUMPULAN_KOKU.length : i }
  return [...jk.slice(0, 1), ...jk.slice(1).sort((a, b) => pangkat(a.nama) - pangkat(b.nama))]
}
