import type { Slot } from './types'

/**
 * Pangkat jawatan dalam senarai JK (kecil = lebih atas). Ikut nama peranan; label sebagai sandaran.
 * Penyelaras = ketua JK hanya jika JK tiada Pengerusi dan tiada keterangan khas (cth. JK Organisasi Kelas);
 * selainnya (cth. "Penyelaras Bab 1", "Penyelaras RMT") diletak selepas Setiausaha/Bendahari.
 */
export function pangkat(peranan: string, label?: string | null, adaPengerusi = false): number {
  const n = `${peranan}`.trim().toLowerCase()
  if (/penasihat/.test(n)) return 0
  if (/^pengerusi/.test(n)) return 1
  if (/naib|timbalan/.test(n)) return 2
  // "Ketua Panitia" berketerangan (cth. "PENDIDIKAN MORAL" dalam JK PBD) = wakil panitia dalam JK, bukan ketua JK itu
  if (/^ketua panitia/.test(n) && label?.trim() && !/^ketua/i.test(label.trim())) return 9.5
  if (/^ketua/.test(n)) return 3
  if (/penyelaras/.test(n)) return /^ketua/i.test(label ?? '') ? 3 : !adaPengerusi && !label?.trim() ? 4 : 7.5
  if (/penolong setiausaha|^pen\.? ?su/.test(n)) return 6
  if (/setiausaha/.test(n)) return 5
  if (/bendahari/.test(n)) return 7
  // "Semua Ketua", "Semua Guru Kelas" … = kumpulan, selepas AJK bernama
  if (/^ajk$|ahli/.test(n)) return /^semua\b/i.test(label?.trim() ?? '') ? 9.8 : 9
  return 8
}

/**
 * Susunan baharu jawatan dalam satu JK: jawatan tanpa bahagian dahulu, kemudian setiap bahagian ikut
 * kedudukan pertamanya; dalam setiap kumpulan ikut pangkat peranan (stabil — susunan asal dikekalkan bagi pangkat sama).
 */
export function susunSlot(slot: Slot[], namaPeranan: (id: string) => string): Slot[] {
  const asal = [...slot].sort((a, b) => a.susunan - b.susunan)
  const ada = adaPengerusi(asal, namaPeranan)
  const bhg: (string | null)[] = [null]
  for (const s of asal) { const b = s.bahagian ?? null; if (!bhg.includes(b)) bhg.push(b) }
  return asal
    .map((s, i) => ({ s, i, g: bhg.indexOf(s.bahagian ?? null), p: pangkat(namaPeranan(s.peranan_id), s.label, ada) }))
    .sort((a, b) => a.g - b.g || a.p - b.p || a.i - b.i)
    .map((x) => x.s)
}

const adaPengerusi = (slot: Slot[], namaPeranan: (id: string) => string) => slot.some((s) => /^pengerusi/i.test(namaPeranan(s.peranan_id)))

/** Kemaskini susunan (1..n) yang berubah sahaja. */
export function bezaSusunan(baru: Slot[]): { id: string; susunan: number }[] {
  return baru.map((s, i) => ({ id: s.id, susunan: i + 1, lama: s.susunan })).filter((x) => x.susunan !== x.lama).map(({ id, susunan }) => ({ id, susunan }))
}

/** Kedudukan susunan untuk jawatan baharu supaya terus berada di tempat yang betul. */
export function susunanBaharu(slot: Slot[], namaPeranan: (id: string) => string, perananId: string, bahagian: string | null, label?: string | null): number {
  const asal = [...slot].sort((a, b) => a.susunan - b.susunan)
  const ada = adaPengerusi(asal, namaPeranan)
  const p = pangkat(namaPeranan(perananId), label, ada)
  const sama = asal.filter((s) => (s.bahagian ?? null) === bahagian)
  if (!sama.length) {
    // Bahagian baharu → di hujung; tanpa bahagian → sebelum bahagian pertama
    const pertamaBhg = asal.find((s) => s.bahagian)
    return bahagian || !pertamaBhg ? (asal[asal.length - 1]?.susunan ?? 0) + 1 : pertamaBhg.susunan
  }
  const selepas = sama.filter((s) => pangkat(namaPeranan(s.peranan_id), s.label, ada) <= p)
  const rujuk = selepas[selepas.length - 1]
  return rujuk ? rujuk.susunan + 1 : sama[0].susunan
}
