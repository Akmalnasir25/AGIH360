import { expect, it } from 'vitest'
import { perluBelakang } from './susunHalaman'
import { halamanSendiri } from './imejBuku'

it('bab bermula di sebelah depan helaian, kulit belakang di sebelah belakang', () => {
  expect([4, 5, 22, 23].map((m) => perluBelakang(m, 'depan'))).toEqual([false, true, false, true])
  expect([256, 257].map((m) => perluBelakang(m, 'belakang'))).toEqual([true, false])
})

it('jadual guru bertugas mendapat muka surat sendiri', () => {
  expect(['Jadual Guru Bertugas Sesi Pagi', 'Jadual Guru Bertugas Sesi Petang', 'Waktu Persekolahan'].map(halamanSendiri)).toEqual([true, true, false])
})
