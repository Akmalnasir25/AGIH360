import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays } from 'lucide-react'
import type { Bidang, DataSekolah, Takwim } from '../lib/types'
import { HARI, WARNA_JENIS, julatTarikh, aktivitiPada, binaHari, formatTarikh, isoTarikh, kumpulanNegeri, ringkasTakwim, tambahHari } from '../lib/takwim'
import { WARNA_BIDANG } from './ui'

const hariIni = () => { const n = new Date(); return isoTarikh(n.getFullYear(), n.getMonth(), n.getDate()) }

/** Kad "Takwim minggu ini": aktiviti minggu semasa + cuti akan datang. */
export function TakwimMinggu({ d, kelas = '' }: { d: DataSekolah; kelas?: string }) {
  const tahun = d.sekolah.tahun_semasa
  const kump = kumpulanNegeri(d.sekolah.negeri)
  const r = useMemo(() => {
    const kal = d.kalendar.filter((x) => x.tahun === tahun)
    const akt = d.takwim.filter((x) => x.tahun === tahun)
    if (!kal.length && !akt.length) return null
    const hari = binaHari(tahun, kal, kump)
    const rk = ringkasTakwim(hari)
    const kini = hariIni()
    // Sebelum sesi bermula → tunjuk minggu pertama persekolahan; selepas tamat → tiada
    let rujuk = kini, sebelum = false
    if (kini < `${tahun}-01-01`) { rujuk = rk.mula ?? `${tahun}-01-01`; sebelum = true }
    if (kini > `${tahun}-12-31`) return null
    const mulaMinggu = kump === 'A' ? 0 : 1
    let awal = rujuk
    while (new Date(awal + 'T00:00:00Z').getUTCDay() !== mulaMinggu) awal = tambahHari(awal, -1)
    const minggu = Array.from({ length: 7 }, (_, i) => tambahHari(awal, i))
    const info = new Map(hari.map((h) => [h.tarikh, h]))
    const baris = minggu.map((t) => {
      const h = info.get(t)
      const a: { x: Takwim; b?: Bidang }[] = [
        ...d.bidang.flatMap((b) => aktivitiPada(akt, t, b.id).map((x) => ({ x, b }))),
        ...aktivitiPada(akt, t, null).map((x) => ({ x })),
      ]
      return { t, h, a }
    }).filter((b) => b.a.length || b.h?.status === 'cuti' || b.t === kini)
    const noMinggu = minggu.map((t) => info.get(t)?.minggu).find((m) => m)
    const akanDatang = kal.filter((x) => x.jenis !== 'penggal' && x.jenis !== 'hari_sekolah' && x.tarikh_mula > minggu[6])
      .sort((a, b) => a.tarikh_mula.localeCompare(b.tarikh_mula)).slice(0, 3)
    return { baris, noMinggu, akanDatang, sebelum, kini, awal, akhir: minggu[6], rk }
  }, [d, tahun, kump])

  if (!r) return null
  return (
    <div className={`kad p-5 ${kelas}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold flex items-center gap-2"><CalendarDays size={18} className="text-brand-600" /> {r.sebelum ? 'Minggu pertama sesi' : 'Takwim minggu ini'}</h3>
          <p className="text-xs text-navy-500 mt-0.5">
            {julatTarikh(r.awal, tambahHari(r.awal, 4))}{r.noMinggu ? ` · Minggu ${r.noMinggu} daripada ${r.rk.minggu}` : ' · Bukan minggu persekolahan'}
            {r.sebelum && r.rk.mula ? ` · Sesi ${tahun} bermula ${formatTarikh(r.rk.mula, true)}` : ''}
          </p>
        </div>
        <Link to="/app/takwim" className="text-xs font-semibold text-brand-700 hover:underline flex items-center gap-1 shrink-0">Takwim penuh <ArrowRight size={13} /></Link>
      </div>
      <div className="mt-3 divide-y divide-navy-100">
        {r.baris.length === 0 && <div className="py-3 text-sm text-navy-500">Tiada aktiviti atau cuti minggu ini.</div>}
        {r.baris.map(({ t, h, a }) => {
          const cuti = h?.status === 'cuti' && h.jenisCuti ? WARNA_JENIS[h.jenisCuti] : null
          return (
            <div key={t} className="py-2 flex gap-3 text-sm">
              <div className={`w-20 shrink-0 ${t === r.kini ? 'font-bold text-brand-700' : 'text-navy-500'}`}>
                <div className="text-xs">{HARI[h?.hari ?? 0]}{t === r.kini ? ' · hari ini' : ''}</div><div className="font-semibold">{formatTarikh(t)}</div>
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                {cuti && <div className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold ${cuti.bg} ${cuti.teks}`}><span className={`h-1.5 w-1.5 rounded-full ${cuti.titik}`} />{h!.label.join(' · ') || cuti.label}</div>}
                {a.map(({ x, b }) => (
                  <div key={x.id + t} className="flex items-start gap-1.5">
                    <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${(WARNA_BIDANG[b?.warna ?? 'slate'] ?? WARNA_BIDANG.slate).titik}`} />
                    <span>{x.aktiviti}{b && <span className="text-navy-400 text-xs"> · {b.nama}</span>}</span>
                  </div>
                ))}
                {!cuti && !a.length && <span className="text-navy-400 text-xs">{h?.status === 'hujung' ? 'Hujung minggu' : 'Tiada aktiviti'}</span>}
              </div>
            </div>
          )
        })}
      </div>
      {r.akanDatang.length > 0 && (
        <div className="mt-3 pt-3 border-t border-navy-100">
          <div className="text-[10px] font-bold uppercase tracking-widest text-navy-400 mb-1.5">Cuti akan datang</div>
          <div className="flex flex-wrap gap-1.5">
            {r.akanDatang.map((x) => { const w = WARNA_JENIS[x.jenis]; return (
              <span key={x.id} className={`rounded-full px-2.5 py-1 text-xs font-medium ${w.bg} ${w.teks}`}>
                {x.nama} · {formatTarikh(x.tarikh_mula)}{x.tarikh_tamat !== x.tarikh_mula ? `–${formatTarikh(x.tarikh_tamat)}` : ''}
              </span>) })}
          </div>
        </div>
      )}
    </div>
  )
}
