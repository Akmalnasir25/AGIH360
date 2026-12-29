import type { GayaHiasan, Palet } from './tema'

/** Hiasan muka surat (SVG yang sama dengan pratonton) sebagai PNG A4 untuk latar fail Word. Null jika tiada hiasan. */
export async function imejHiasan(gaya: GayaHiasan | undefined, p: Palet, w: string, no?: string): Promise<Uint8Array | null> {
  if (!gaya || gaya === 'tiada' || typeof document === 'undefined') return null
  const [{ createElement }, { renderToStaticMarkup }, { default: HiasanHalaman }] = await Promise.all([import('react'), import('react-dom/server'), import('../components/HiasanHalaman')])
  const svg = renderToStaticMarkup(createElement(HiasanHalaman, { gaya, p, w, no })).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1588" height="2246" ')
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
