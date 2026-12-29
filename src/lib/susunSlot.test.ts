import { expect, it } from 'vitest'
import { susunSlot } from './susunSlot'
import type { Slot } from './types'

it('Penyelaras, Setiausaha, semua AJK bernama, kemudian "semua ketua" paling bawah', () => {
  const s = [['AJK', 'A'], ['AJK', 'semua ketua'], ['Setiausaha', null], ['AJK', 'B'], ['Penyelaras', null]].map(([peranan_id, label], i) => ({ id: `${i}`, peranan_id, label, susunan: i, bahagian: null }) as unknown as Slot)
  expect(susunSlot(s, (id) => id).map((x) => x.label ?? x.peranan_id)).toEqual(['Penyelaras', 'Setiausaha', 'A', 'B', 'semua ketua'])
})
