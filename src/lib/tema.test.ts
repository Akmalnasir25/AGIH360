import { describe, expect, it } from 'vitest'
import { ayatKulit, bacaReka } from './tema'

describe('ayat kulit depan', () => {
  it('slogan hanya apabila dipilih dan diisi; selainnya moto', () => {
    const r = { moto: 'Usaha', slogan: 'Bersama' }
    expect(ayatKulit(bacaReka(r)).teks).toBe('Usaha')
    expect(ayatKulit(bacaReka({ ...r, kulitSlogan: true }))).toEqual({ teks: 'Bersama', slogan: true })
    expect(ayatKulit(bacaReka({ ...r, slogan: ' ', kulitSlogan: true })).teks).toBe('Usaha')
  })
})
