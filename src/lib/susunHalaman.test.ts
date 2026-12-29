import { describe, expect, it } from 'vitest'
import { SKALA_MIN, susunHalaman, type BlokSusun } from './susunHalaman'

const kunci = (b: BlokSusun[], t: Record<string, number>) => susunHalaman(b, t, 1000).map((h) => h.blok.map((x) => x.key))

describe('susunHalaman', () => {
  it('membawa rantaian tajuk ke halaman blok selepasnya', () => {
    const b = [{ key: 'a' }, { key: 'tajuk', ikat: true }, { key: 'kepala', ikat: true }, { key: 'r1', ulang: 'kepala' }, { key: 'r2', ulang: 'kepala' }]
    expect(kunci(b, { a: 900, tajuk: 40, kepala: 40, r1: 300, r2: 300 })).toEqual([['a'], ['tajuk', 'kepala', 'r1', 'r2']])
  })
  it('tidak berpindah jika unit sendiri melebihi satu halaman', () => {
    expect(kunci([{ key: 'a' }, { key: 't', ikat: true }, { key: 'x' }], { a: 300, t: 40, x: 990 })).toEqual([['a', 't'], ['x']])
  })
  it('mengulang kepala jadual pada halaman baharu', () => {
    expect(kunci([{ key: 'k', ikat: true }, { key: 'r1', ulang: 'k' }, { key: 'r2', ulang: 'k' }], { k: 50, r1: 900, r2: 600 })).toEqual([['k', 'r1'], ['k#2', 'r2']])
  })
  it('memampatkan lebihan kecil tanpa mengubah JK lain', () => {
    const h = susunHalaman([{ key: 'a' }, { key: 'b' }, { key: 'c', baru: true }], { a: 960, b: 90, c: 200 }, 1000)
    expect(h.map((x) => x.blok.map((y) => y.key))).toEqual([['a', 'b'], ['c']])
    expect(h[0].skala).toBe(0.95)
    expect(h[1].skala).toBe(1)
  })
  it('tidak memampatkan melebihi had, kandungan panjang atau gambar', () => {
    const skala = (b: BlokSusun[], t: Record<string, number>) => susunHalaman(b, t, 1000).map((h) => h.skala)
    expect(1000 / 1200).toBeLessThan(SKALA_MIN)
    expect(skala([{ key: 'a' }, { key: 'b' }], { a: 980, b: 220 })).toEqual([1, 1])
    expect(skala([{ key: 'a' }, { key: 'b' }], { a: 700, b: 400 })).toEqual([1, 1])
    expect(skala([{ key: 'a', tetap: true }, { key: 'b' }], { a: 960, b: 90 })).toEqual([1, 1])
    expect(skala([{ key: 'a', skalaMin: 0.97 }, { key: 'b' }], { a: 960, b: 90 })).toEqual([1, 1])
  })
})
