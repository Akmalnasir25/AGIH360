import { describe, expect, it } from 'vitest'
import { ayatKulit, bacaReka, petik } from './tema'

describe('ayat kulit depan', () => {
  it('slogan hanya apabila dipilih dan diisi; selainnya moto', () => {
    const r = { moto: 'Usaha', slogan: 'Bersama' }
    expect(ayatKulit(bacaReka(r)).teks).toBe('Usaha')
    expect(ayatKulit(bacaReka({ ...r, kulitSlogan: true }))).toEqual({ teks: 'Bersama', slogan: true })
    expect(petik('Together Towards Excellence #SPeGo')).toBe('“Together Towards Excellence” #SPeGo')
    expect(petik('Usaha Kunci Kejayaan')).toBe('“Usaha Kunci Kejayaan”')
    expect(ayatKulit(bacaReka({ ...r, slogan: ' ', kulitSlogan: true })).teks).toBe('Usaha')
  })
})
