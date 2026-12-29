import type { GayaHiasan, Palet } from './tema'

type Lukisan = (h: typeof import('react').createElement) => Promise<import('react').ReactElement>

/** SVG komponen → PNG A4 (2×). Null di luar pelayar atau jika gagal. */
async function pngHalaman(lukis: Lukisan): Promise<Uint8Array | null> {
  if (typeof document === 'undefined') return null
  const [{ createElement }, { renderToStaticMarkup }] = await Promise.all([import('react'), import('react-dom/server')])
  const svg = renderToStaticMarkup(await lukis(createElement)).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1588" height="2246" ')
  try {
    const img = new Image()
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    await img.decode()
    const c = document.createElement('canvas')
    c.width = 1588; c.height = 2246
    const x = c.getContext('2d')!
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height)
    x.drawImage(img, 0, 0, c.width, c.height)
    const b = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'))
    return b ? new Uint8Array(await b.arrayBuffer()) : null
  } catch { return null }
}

/** Hiasan muka surat (SVG yang sama dengan pratonton) untuk latar fail Word. Null jika tiada hiasan. */
export async function imejHiasan(gaya: GayaHiasan | undefined, p: Palet, w: string, no?: string) {
  if (!gaya || gaya === 'tiada') return null
  return pngHalaman(async (h) => h((await import('../components/HiasanHalaman')).default, { gaya, p, w, no }))
}
/** Latar muka depan bab untuk fail Word. */
export const imejKulitBab = (p: Palet, w: string, no: string) => pngHalaman(async (h) => h((await import('../components/LatarKulitBab')).default, { p, w, no }))
