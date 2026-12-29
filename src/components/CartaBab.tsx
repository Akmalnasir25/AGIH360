import type { CSSProperties, ReactNode } from 'react'
import { skalaCarta, tajukCartaBab, type CartaBab as Data } from '../lib/cartaBab'
import { hex } from '../lib/tema'

const X: CSSProperties = { printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }

/** Carta organisasi induk di awal bab: pentadbir → setiausaha → lajur unit. */
export default function CartaBab({ c, bidang, w, lembut }: { c: Data; bidang: string; w: string; lembut: string }) {
  const { f, v } = skalaCarta(c)
  const g = { background: hex(w), ...X }
  const z = (px: number): CSSProperties => ({ fontSize: px * f })
  const Tegak = ({ h = 9 }: { h?: number }) => <div className="mx-auto w-0.5 shrink-0" style={{ ...g, height: h * v }} />
  const Kotak = ({ atas, nama, bawah, pekat, lebar }: { atas: string; nama?: string; bawah?: string; pekat?: boolean; lebar?: number }) => (
    <div className={`flex-1 rounded-md border-[1.5px] px-1.5 text-center leading-tight flex flex-col justify-center ${pekat ? 'text-white' : 'text-slate-800'}`} style={{ width: lebar, borderColor: hex(w), background: pekat ? hex(w) : '#fff', paddingBlock: 3 * v, ...X }}>
      <div className="font-bold uppercase tracking-wide" style={z(9)}>{atas}</div>
      {nama && <div className="font-bold" style={z(10.5)}>{nama}</div>}
      {bawah && <div style={z(9.5)}>{bawah}</div>}
    </div>
  )
  /** Baris kotak bersambung pada satu garis mendatar; garis bermula dan tamat di tengah kotak hujung. */
  const Cabang = ({ n, children }: { n: number; children: (i: number) => ReactNode }) => (
    <div className="flex">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex-1 min-w-0 relative px-1 flex flex-col">
          {n > 1 && <div className="absolute top-0 h-0.5" style={{ ...g, left: i === 0 ? '50%' : 0, right: i === n - 1 ? '50%' : 0 }} />}
          <Tegak />
          {children(i)}
        </div>
      ))}
    </div>
  )
  const [ketua, timbalan, ...naib] = c.pentadbir
  const barisUrusan = Array.from({ length: Math.ceil(c.urusan.length / 4) }, (_, i) => c.urusan.slice(i * 4, i * 4 + 4))
  const adaTajuk = c.lajur.some((l) => l.tajuk)
  return (
    <div data-carta-bab>
      <h3 className="font-extrabold uppercase tracking-wide text-center mb-3" style={{ color: hex(w), ...z(15) }}>{tajukCartaBab(bidang)}</h3>
      {ketua && <div className="flex justify-center"><div className="flex" style={{ width: 300 }}><Kotak pekat atas={ketua.jawatan} nama={ketua.nama} bawah={ketua.pangkat} /></div></div>}
      {timbalan && <><Tegak /><div className="flex justify-center"><div className="flex" style={{ width: 300 }}><Kotak pekat atas={timbalan.jawatan} nama={timbalan.nama} bawah={timbalan.pangkat} /></div></div></>}
      {naib.length > 0 && <><Tegak /><Cabang n={naib.length}>{(i) => <Kotak atas={naib[i].jawatan} nama={naib[i].nama} bawah={naib[i].pangkat} />}</Cabang></>}
      {barisUrusan.map((r, ri) => (
        <div key={ri}>
          {ri === 0 ? <Tegak /> : <div className="h-1.5" />}
          <div className="flex justify-center gap-2">{r.map((u, i) => (
            <div key={i} className="rounded-md px-1.5 text-center leading-tight text-slate-800 flex flex-col justify-center" style={{ width: r.length > 2 ? 160 : 230, background: hex(lembut), border: `1.5px solid ${hex(w)}`, paddingBlock: 3 * v, ...X }}>
              <div className="font-bold" style={z(u.jawatan.length > 45 ? 8 : 9)}>{u.jawatan}</div><div className="font-bold" style={z(10.5)}>{u.nama}</div>
            </div>))}
          </div>
        </div>
      ))}
      {c.lajur.length > 0 && <><Tegak />
        {/* Tajuk lajur sama tinggi, kemudian unit di bawahnya */}
        {adaTajuk && <Cabang n={c.lajur.length}>{(i) => <Kotak pekat atas={c.lajur[i].tajuk} nama={c.lajur[i].nama} />}</Cabang>}
        <div className="flex">{c.lajur.map((l, i) => (
          <div key={i} className="flex-1 min-w-0 px-1">{l.kotak.map((k, ki) => (
            <div key={ki}>
              <Tegak h={5} />
              <div className="rounded border bg-white px-1.5 text-center leading-[1.2] text-slate-800" style={{ borderColor: hex(w), paddingBlock: 2.5 * v, ...z(9.5) }}>{k.tajuk}{k.nama && <div className="font-bold">{k.nama}</div>}</div>
            </div>
          ))}</div>
        ))}</div>
      </>}
    </div>
  )
}
