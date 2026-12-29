import { describe, expect, it } from 'vitest'
import { binaDemo } from './demo'
import { binaKonteks } from './indeks'
import { kumpul } from './eksport'
import { PEMEGANG_KUMPULAN } from './kumpulan'

describe('ahli kumpulan & bahagian', () => {
  const d = binaDemo('SK')
  const tahun = d.sekolah.tahun_semasa
  const jk = d.jawatankuasa[0]
  const ajk = d.peranan.find((p) => p.nama === 'AJK')!
  // JK sasaran (ahli panitia) — ambil JK yang mempunyai sekurang-kurangnya 2 lantikan
  const k0 = binaKonteks(d)
  const sasaran = d.jawatankuasa.find((j) => d.slot.filter((s) => s.jawatankuasa_id === j.id && k0.pemegangSlot.has(s.id)).length >= 2)!
  const ahliSasaran = new Set(d.slot.filter((s) => s.jawatankuasa_id === sasaran.id).map((s) => k0.pemegangSlot.get(s.id)).filter(Boolean))

  it('Semua Guru: tidak dikira, tidak dianggap kosong', () => {
    const d2 = { ...d, slot: [...d.slot, { id: 'k1', jawatankuasa_id: jk.id, peranan_id: ajk.id, label: null, susunan: 99, kumpulan: 'semua_guru' }] }
    const k = binaKonteks(d2)
    expect(k.pemegangSlot.get('k1')).toBe(PEMEGANG_KUMPULAN)
    expect(k.skorSlot.get('k1')).toBe(0)
    expect(k.jumlahSkorSlot).toBeCloseTo(k0.jumlahSkorSlot, 5)
    for (const b of k.baris) expect(b.skor).toBeCloseTo(k0.baris.find((x) => x.id === b.id)!.skor, 5)
  })

  it('Semua ahli JK: mata ditambah kepada setiap ahli; lantikan lama pada slot diabaikan', () => {
    const d2 = { ...d,
      slot: [...d.slot, { id: 'k2', jawatankuasa_id: jk.id, peranan_id: ajk.id, label: null, susunan: 99, kumpulan: `jk:${sasaran.id}` }],
      lantikan: [...d.lantikan, { id: 'lx', tahun, slot_id: 'k2', guru_id: d.guru[5].id }] }
    const k = binaKonteks(d2)
    const ahli = k.ahliKumpulan.get('k2')!
    expect(new Set(ahli)).toEqual(ahliSasaran)
    const sk = k.skorSlot.get('k2')!
    expect(sk).toBeGreaterThan(0)
    for (const g of ahli) expect(k.lantikanGuru.get(g)).toContain('k2')
    expect(k.jumlahSkorSlot).toBeCloseTo(k0.jumlahSkorSlot + sk * ahli.length, 5)
  })

  it('eksport: tajuk bahagian & nama kumpulan', () => {
    const sl = d.slot.filter((s) => s.jawatankuasa_id === jk.id)
    const d2 = { ...d, slot: [
      ...d.slot.filter((s) => s.jawatankuasa_id !== jk.id),
      ...sl.map((s, i) => ({ ...s, bahagian: i === 0 ? null : 'Kebersihan' })),
      { id: 'k3', jawatankuasa_id: jk.id, peranan_id: ajk.id, label: 'Semua Guru Kelas', susunan: 999, bahagian: 'Kebersihan', kumpulan: 'teks' },
    ] }
    const j = kumpul(binaKonteks(d2), { jk: [jk.id] }, { tunjukKosong: true, gabungPeranan: true })[0].jk[0]
    expect(j.ahli.filter((a) => a.tajuk).map((a) => a.jawatan)).toEqual(['Kebersihan'])
    expect(j.ahli.some((a) => a.nama.includes('Semua Guru Kelas'))).toBe(true)
  })
})

import { pangkat, susunSlot, susunanBaharu } from './susunSlot'
describe('susun jawatan ikut pangkat', () => {
  const nama: Record<string, string> = { a: 'AJK', s: 'Setiausaha', p: 'Pengerusi', y: 'Penyelaras', k: 'Ketua Panitia', ps: 'Penolong Setiausaha' }
  const sl = (id: string, per: string, susunan: number, bahagian: string | null = null) => ({ id, jawatankuasa_id: 'j', peranan_id: per, label: null, susunan, bahagian })
  it('wakil panitia berketerangan (JK PBD) selepas Setiausaha, Jurulatih dan AJK', () => {
    const p = [pangkat('Setiausaha'), pangkat('Penolong Setiausaha', 'Naib Setiausaha (Petang)'), pangkat('Jurulatih', 'Jurulatih Utama Pentaksiran'), pangkat('AJK', 'KP BM'), pangkat('Ketua Panitia', 'PENDIDIKAN MORAL')]
    expect([...p].sort((a, b) => a - b)).toEqual(p)
  })
  it('pangkat', () => { expect(pangkat('Ketua Panitia')).toBeLessThan(pangkat('Setiausaha')); expect(pangkat('Setiausaha')).toBeLessThan(pangkat('Penolong Setiausaha')); expect(pangkat('AJK')).toBe(9) })
  it('susun: AJK di bawah Setiausaha, bahagian dikekalkan', () => {
    const x = [sl('1', 'a', 1), sl('2', 's', 2), sl('3', 'a', 3, 'Kebersihan'), sl('4', 'y', 4, 'Kebersihan'), sl('5', 'p', 5)]
    expect(susunSlot(x, (i) => nama[i]).map((s) => s.id)).toEqual(['5', '2', '1', '4', '3'])
  })
  it('jawatan baharu terus di tempat betul', () => {
    const x = [sl('1', 'p', 1), sl('2', 'a', 2), sl('3', 'a', 3), sl('4', 'y', 4, 'K'), sl('5', 'a', 5, 'K')]
    expect(susunanBaharu(x, (i) => nama[i], 's', null)).toBe(2)
    expect(susunanBaharu(x, (i) => nama[i], 'a', null)).toBe(4)
    expect(susunanBaharu(x, (i) => nama[i], 'a', 'K')).toBe(6)
    expect(susunanBaharu(x, (i) => nama[i], 'y', 'K')).toBe(5)
  })
})

describe('penyelaras ikut konteks', () => {
  const nama: Record<string, string> = { a: 'AJK', s: 'Setiausaha', p: 'Pengerusi', y: 'Penyelaras' }
  const sl = (id: string, per: string, susunan: number, label: string | null = null) => ({ id, jawatankuasa_id: 'j', peranan_id: per, label, susunan })
  it('ada Pengerusi: Penyelaras Bab selepas Setiausaha', () => {
    const x = [sl('1', 'p', 1), sl('2', 's', 2), sl('3', 'y', 3, 'Penyelaras Bab 1'), sl('4', 'a', 4)]
    expect(susunSlot(x, (i) => nama[i]).map((s) => s.id)).toEqual(['1', '2', '3', '4'])
  })
  it('tiada Pengerusi: Penyelaras (tanpa label) = ketua', () => {
    const x = [sl('1', 's', 1), sl('2', 'y', 2), sl('3', 'a', 3)]
    expect(susunSlot(x, (i) => nama[i]).map((s) => s.id)).toEqual(['2', '1', '3'])
  })
})
