import { useEffect, useMemo, useState } from 'react'
import { BookOpen, CalendarDays, CalendarRange, ChevronLeft, ChevronRight, Download, Sparkles, FileDown, Loader2, Maximize2, Minimize2, Pencil, Plus, Printer, Settings2, Trash2, Umbrella } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAplikasi } from '../context/Aplikasi'
import { TajukHalaman } from '../components/Kerangka'
import { KadStat, Modal, WARNA_BIDANG, useSahkan } from '../components/ui'
import { boleh } from '../lib/kuasa'
import {
  BULAN, HARI, WARNA_JENIS, aktivitiPada, julatTarikh, keExcelMinggu, senaraiMinggu, binaBulanTakwim, binaHari, formatTarikh, kalendarLalai, keExcelTakwim, kumpulanNegeri, ringkasTakwim, teksAktiviti,
  type InfoHari, type Kumpulan,
} from '../lib/takwim'
import type { JenisKalendar, KalendarHari, Takwim as T, TakwimBulan } from '../lib/types'

type Paparan = 'bulan' | 'tahun' | 'minggu'

/** Takwim Tahunan — PK & SU isi aktiviti ikut bidang; hari & minggu persekolahan dikira daripada kalendar. */
export default function Takwim() {
  const { k, peranan, bidangSaya, ubah } = useAplikasi()
  const [paparan, setPaparan] = useState<Paparan>('bulan')
  const [bulan, setBulan] = useState(() => {
    const t = new Date(), th = k?.data.sekolah.tahun_semasa
    return th === t.getFullYear() ? t.getMonth() : 0
  })
  const [borang, setBorang] = useState<Partial<T> | null>(null)
  const [urusKal, setUrusKal] = useState(false)
  const [sibuk, setSibuk] = useState<string | null>(null)
  const [besar, setBesar] = useState(false)
  useEffect(() => {
    if (!besar) return
    const kekunci = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.fixed.z-50')) setBesar(false) }
    window.addEventListener('keydown', kekunci)
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', kekunci); document.body.style.overflow = '' }
  }, [besar])

  const d = k?.data
  const tahun = d?.sekolah.tahun_semasa ?? new Date().getFullYear()
  const kump = kumpulanNegeri(d?.sekolah.negeri)
  const bidang = useMemo(() => (d ? [...d.bidang].sort((a, b) => a.susunan - b.susunan) : []), [d])
  const hari = useMemo(() => (d ? binaHari(tahun, d.kalendar, kump) : []), [d, tahun, kump])
  const ring = useMemo(() => ringkasTakwim(hari), [hari])
  const takwim = useMemo(() => (d ? d.takwim.filter((a) => a.tahun === tahun) : []), [d, tahun])
  const temaBulan = useMemo(() => (d?.takwimBulan ?? []).filter((t) => t.tahun === tahun), [d, tahun])
  const [suntingTema, setSuntingTema] = useState<number | null>(null)

  if (!k || !d) return null
  const bolehIsi = (bid: string | null) => boleh(peranan, 'takwim', bid, bidangSaya)
  const bolehKal = boleh(peranan, 'takwim_kalendar')
  const lalai = kalendarLalai(tahun, d.sekolah.negeri)
  const tiadaKal = !d.kalendar.some((x) => x.tahun === tahun)
  const bidangBoleh = bidang.filter((b) => bolehIsi(b.id))

  const muatLalai = async () => {
    if (!lalai) return
    setSibuk('lalai')
    try { await ubah((s) => s.simpanBanyak('takwim_kalendar', lalai.entri.map((x) => ({ ...x, tahun })))) } finally { setSibuk(null) }
  }
  const eksport = async () => {
    setSibuk('excel')
    try { await keExcelTakwim(d.sekolah.nama, tahun, binaBulanTakwim(tahun, hari, takwim, bidang, temaBulan), bidang) } finally { setSibuk(null) }
  }
  const navBulan = (
    <div className="flex items-center gap-1 overflow-x-auto">
      <button onClick={() => setBulan((b) => Math.max(0, b - 1))} className="p-1.5 rounded-full hover:bg-navy-100 text-navy-500"><ChevronLeft size={16} /></button>
      {BULAN.map((n, i) => (
        <button key={n} onClick={() => setBulan(i)} className={`rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${bulan === i ? 'bg-brand-500 text-white' : 'text-navy-600 hover:bg-navy-100'}`}>{n.slice(0, 3)}</button>
      ))}
      <button onClick={() => setBulan((b) => Math.min(11, b + 1))} className="p-1.5 rounded-full hover:bg-navy-100 text-navy-500"><ChevronRight size={16} /></button>
    </div>
  )
  const tambah = (tarikh: string, bidang_id: string | null) => setBorang({ tarikh, bidang_id: bidang_id ?? bidangBoleh[0]?.id ?? null, aktiviti: '' })

  return (
    <div className="animate-naik">
      <TajukHalaman tajuk={`Takwim ${tahun}`}
        sub={`Aktiviti tahunan sekolah ikut bidang. Hari & minggu persekolahan dikira automatik daripada Kalendar Akademik KPM (Kumpulan ${kump}). Semua aktiviti terus masuk ke Buku Pengurusan.`}
        tindakan={<>
          {bolehKal && <button onClick={() => setUrusKal(true)} className="btn-garis"><Settings2 size={16} /> Cuti & penggal</button>}
          <button onClick={() => void eksport()} disabled={!!sibuk} className="btn-garis">{sibuk === 'excel' ? <Loader2 size={16} className="animate-spin" /> : <FileDown size={16} />} Excel</button>
          {bidangBoleh.length > 0 && <button onClick={() => tambah(hari.find((h) => h.status === 'sekolah' && Number(h.tarikh.slice(5, 7)) === bulan + 1)?.tarikh ?? `${tahun}-${String(bulan + 1).padStart(2, '0')}-01`, null)} className="btn-utama"><Plus size={16} /> Aktiviti</button>}
        </>} />

      {tiadaKal && (
        <div className="kad mb-5 p-5 border-2 border-dashed border-brand-300 bg-brand-50/60 flex flex-wrap items-center gap-4">
          <CalendarDays className="text-brand-600 shrink-0" size={32} />
          <div className="flex-1 min-w-[260px] text-sm">
            <div className="font-bold text-base">Kalendar {tahun} belum dimuat</div>
            {lalai ? <p className="text-navy-600 mt-0.5">Muat <b>Kalendar Akademik KPM {tahun} (Kumpulan {kump})</b> — penggal, cuti penggal, cuti tambahan KPM, cuti umum{d.sekolah.negeri ? ` & cuti negeri ${d.sekolah.negeri}` : ''}. Semua boleh disunting selepas dimuat.</p>
              : <p className="text-navy-600 mt-0.5">Kalendar lalai untuk {tahun} / Kumpulan {kump} belum tersedia. Tambah penggal & cuti melalui <b>Cuti & penggal</b>.</p>}
            {lalai?.nota.map((n) => <p key={n} className="text-amber-700 text-xs mt-1">{n}</p>)}
          </div>
          {bolehKal && lalai && <button onClick={() => void muatLalai()} disabled={!!sibuk} className="btn-utama">{sibuk === 'lalai' ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />} Muat kalendar KPM {tahun}</button>}
          {!bolehKal && <span className="text-xs text-navy-500">Minta PK / Setiausaha memuatkan kalendar.</span>}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <KadStat label="Hari persekolahan" nilai={ring.hariSekolah} sub={ring.mula ? `${formatTarikh(ring.mula)} – ${formatTarikh(ring.akhir!)}` : 'kalendar belum dimuat'} ikon={<CalendarDays size={16} />} warna="brand" />
        <KadStat label="Minggu persekolahan" nilai={ring.minggu} sub={`Minggu 1 – ${ring.minggu || '…'}`} ikon={<CalendarRange size={16} />} warna="navy" />
        <KadStat label="Hari cuti dalam sesi" nilai={ring.hariCuti} sub="Isnin–Jumaat: cuti penggal, umum & negeri" ikon={<Umbrella size={16} />} warna="sky" />
        <KadStat label="Aktiviti" nilai={takwim.length} sub={<Link to="/app/buku?tab=pratonton" className="underline">masuk ke Buku Pengurusan →</Link>} ikon={<BookOpen size={16} />} warna="amber" />
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-white border border-navy-200 p-1">
          {([['bulan', 'Bulanan'], ['tahun', 'Setahun'], ['minggu', 'Minggu Akademik']] as const).map(([v, l]) => (
            <button key={v} onClick={() => setPaparan(v)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${paparan === v ? 'bg-navy-900 text-white' : 'text-navy-600 hover:bg-navy-50'}`}>{l}</button>
          ))}
        </div>
        {paparan === 'bulan' && navBulan}
        {paparan === 'bulan' && <button onClick={() => setBesar(true)} className="btn-garis text-sm" title="Paparan besar untuk mengisi takwim"><Maximize2 size={15} /> Paparan besar</button>}
        <Petunjuk />
      </div>

      {paparan === 'minggu'
        ? <SenaraiMinggu nama={d.sekolah.nama} tahun={tahun} hari={hari} kalendar={d.kalendar} kump={kump} pilih={(b) => { setBulan(b); setPaparan('bulan') }} />
        : paparan === 'bulan'
        ? <><TemaBulanBar tema={temaBulan.find((t) => t.bulan === bulan + 1)} bolehUbah={bolehKal} ubahTema={() => setSuntingTema(bulan)} /><JadualBulan bulan={bulan} hari={hari} takwim={takwim} bidang={bidang} bolehIsi={bolehIsi} tambah={tambah} sunting={setBorang} /></>
        : <KalendarTahun tahun={tahun} hari={hari} takwim={takwim} tema={temaBulan} pilih={(b) => { setBulan(b); setPaparan('bulan') }} />}

      {besar && paparan === 'bulan' && (
        <div className="fixed inset-0 z-40 bg-slate-100 flex flex-col p-3 sm:p-4 gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-extrabold mr-2">Takwim {BULAN[bulan]} {tahun}</h2>
            {navBulan}
            <div className="ml-auto flex gap-2">
              {bidangBoleh.length > 0 && <button onClick={() => tambah(hari.find((h) => h.status === 'sekolah' && Number(h.tarikh.slice(5, 7)) === bulan + 1)?.tarikh ?? `${tahun}-${String(bulan + 1).padStart(2, '0')}-01`, null)} className="btn-utama"><Plus size={16} /> Aktiviti</button>}
              <button onClick={() => setBesar(false)} className="btn-garis"><Minimize2 size={16} /> Tutup paparan besar</button>
            </div>
          </div>
          <TemaBulanBar tema={temaBulan.find((t) => t.bulan === bulan + 1)} bolehUbah={bolehKal} ubahTema={() => setSuntingTema(bulan)} rapat />
          <JadualBulan besar bulan={bulan} hari={hari} takwim={takwim} bidang={bidang} bolehIsi={bolehIsi} tambah={tambah} sunting={setBorang} />
        </div>
      )}

      {borang && <BorangAktiviti a={borang} tutup={() => setBorang(null)} bidang={bidang} bolehIsi={bolehIsi} hari={hari} tahun={tahun} />}
      {suntingTema !== null && <BorangTema bulan={suntingTema} tahun={tahun} sedia={temaBulan.find((t) => t.bulan === suntingTema + 1)} tutup={() => setSuntingTema(null)} />}
      {urusKal && <UrusKalendar tutup={() => setUrusKal(false)} tahun={tahun} lalai={lalai?.entri ?? null} />}
    </div>
  )
}

function Petunjuk() {
  const j: JenisKalendar[] = ['cuti_sekolah', 'cuti_tambahan', 'cuti_umum', 'cuti_negeri', 'cuti_peristiwa']
  return (
    <div className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-navy-500">
      {j.map((x) => <span key={x} className="flex items-center gap-1"><span className={`h-2.5 w-2.5 rounded-sm ${WARNA_JENIS[x].titik}`} />{WARNA_JENIS[x].label}</span>)}
      <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-slate-200" />Hujung minggu</span>
    </div>
  )
}

// ───────────────────────── Paparan bulanan (jadual) ─────────────────────────
function JadualBulan({ besar = false, bulan, hari, takwim, bidang, bolehIsi, tambah, sunting }: {
  besar?: boolean; bulan: number; hari: InfoHari[]; takwim: T[]; bidang: { id: string; nama: string; warna: string }[]
  bolehIsi: (b: string | null) => boolean; tambah: (t: string, b: string | null) => void; sunting: (a: T) => void
}) {
  const baris = hari.filter((h) => Number(h.tarikh.slice(5, 7)) === bulan + 1)
  const kep = 'border-b border-r border-navy-200 px-2 py-2 text-[10px] font-black uppercase tracking-wider'
  const sel = 'border-b border-r border-navy-100 px-2 py-1 align-top'
  // Lajur tarikh/hari/minggu kekal di kiri semasa skrol ke kanan
  const L1 = 'sticky left-0 w-14 min-w-[3.5rem] max-w-[3.5rem]'
  const L2 = 'sticky left-[3.5rem] w-24 min-w-[6rem] max-w-[6rem]'
  const L3 = 'sticky left-[9.5rem] w-16 min-w-[4rem] max-w-[4rem] shadow-[2px_0_0_0_rgb(203_213_225)]'
  return (
    <div className={`kad overflow-auto ${besar ? 'flex-1 min-h-0' : 'max-h-[calc(100vh-17rem)]'}`}>
      <table className={`${besar ? 'text-[14px]' : 'text-[12px]'} border-separate border-spacing-0 min-w-full`}>
        <thead className="sticky top-0 z-20">
          <tr>
            <th className={`${kep} ${L1} z-30 bg-navy-900 text-white`}>Tarikh</th>
            <th className={`${kep} ${L2} z-30 bg-navy-900 text-white text-left`}>Hari</th>
            <th className={`${kep} ${L3} z-30 bg-navy-900 text-white`}>Minggu</th>
            {bidang.map((b) => { const w = WARNA_BIDANG[b.warna] ?? WARNA_BIDANG.slate; return <th key={b.id} className={`${kep} ${w.bg} ${w.teks} ${besar ? 'min-w-[17rem]' : 'min-w-[13rem]'}`}>{b.nama}</th> })}
          </tr>
        </thead>
        <tbody>
          {baris.map((h) => {
            const w = h.status === 'cuti' ? WARNA_JENIS[h.jenisCuti ?? 'cuti_sekolah'] : null
            const latar = w ? w.bg : h.status === 'hujung' || h.status === 'luar' ? 'bg-slate-50' : 'bg-white'
            const pudar = h.status === 'hujung' || h.status === 'luar'
            const sel_ = bidang.map((b) => aktivitiPada(takwim, h.tarikh, b.id))
            return (
              <tr key={h.tarikh} className={`group ${latar} ${h.awalMinggu ? '[&>td]:border-t-2 [&>td]:border-t-navy-200' : ''}`}>
                <td className={`${sel} ${L1} z-10 ${latar} text-center font-bold ${pudar ? 'text-navy-300' : 'text-navy-800'}`}>{Number(h.tarikh.slice(8))}</td>
                <td className={`${sel} ${L2} z-10 ${latar} ${pudar ? 'text-navy-300' : ''}`}>{HARI[h.hari]}</td>
                <td className={`${sel} ${L3} z-10 ${latar} text-center`}>
                  {h.awalMinggu && <span className="inline-block rounded-md bg-navy-900 text-white text-[10px] font-black px-1.5 py-0.5">M{h.minggu}</span>}
                  {h.hariKe && <div className="text-[9px] text-navy-400 leading-tight mt-0.5" title="Hari persekolahan ke-">H{h.hariKe}</div>}
                </td>
                {bidang.map((b, i) => {
                  const isi = sel_[i], bol = bolehIsi(b.id)
                  return (
                    <td key={b.id} className={`${sel} relative ${besar ? 'h-12 pr-6' : ''}`}>
                      {i === 0 && h.label.length > 0 && <div className={`text-[10px] font-bold mb-0.5 ${w?.teks ?? 'text-lime-700'}`}>{h.label.join(' · ')}</div>}
                      {isi.map((a) => (
                        <button key={a.id} disabled={!bol} onClick={() => sunting(a)} className="block w-full text-left leading-snug py-0.5 enabled:hover:text-brand-700">
                          <span className="text-navy-300 mr-1">•</span>{teksAktiviti(a, h.tarikh)}
                        </button>
                      ))}
                      {bol && <button onClick={() => tambah(h.tarikh, b.id)} title="Tambah aktiviti" className={`absolute right-1 top-1 ${besar ? 'opacity-40' : 'opacity-0'} group-hover:opacity-100 rounded p-0.5 text-navy-400 hover:bg-brand-100 hover:text-brand-700`}><Plus size={besar ? 14 : 12} /></button>}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ───────────────────────── Paparan setahun (12 kalendar kecil) ─────────────────────────
function KalendarTahun({ tahun, hari, takwim, tema, pilih }: { tahun: number; hari: InfoHari[]; takwim: T[]; tema: TakwimBulan[]; pilih: (b: number) => void }) {
  const peta = new Map(hari.map((h) => [h.tarikh, h]))
  const adaAkt = new Set<string>()
  for (const a of takwim) for (const h of hari) if (h.tarikh >= a.tarikh && h.tarikh <= (a.tarikh_tamat || a.tarikh)) adaAkt.add(h.tarikh)
  return (
    <div className="grid sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
      {BULAN.map((nama, b) => {
        const awal = new Date(Date.UTC(tahun, b, 1)).getUTCDay()
        const bil = new Date(Date.UTC(tahun, b + 1, 0)).getUTCDate()
        const offset = (awal + 6) % 7 // mula Isnin
        const sel: (InfoHari | null)[] = [...Array(offset).fill(null), ...Array.from({ length: bil }, (_, i) => peta.get(`${tahun}-${String(b + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`) ?? null)]
        while (sel.length % 7) sel.push(null)
        const minggu = Array.from({ length: sel.length / 7 }, (_, i) => sel.slice(i * 7, i * 7 + 7))
        const sek = sel.filter((h) => h?.status === 'sekolah').length
        return (
          <button key={nama} onClick={() => pilih(b)} className="kad p-3 text-left hover:shadow-pop transition">
            <div className="flex items-baseline justify-between mb-2"><span className="font-extrabold">{nama}</span><span className="text-[10px] text-navy-400">{sek} hari sekolah</span></div>
            {tema.find((t) => t.bulan === b + 1) && <div className="-mt-1 mb-2 flex items-start gap-1 text-[11px] font-semibold text-amber-700"><Sparkles size={12} className="mt-0.5 shrink-0" /><span className="line-clamp-2">{tema.find((t) => t.bulan === b + 1)!.tema.replace(/\n+/g, ' · ')}</span></div>}
            <div className="grid grid-cols-[1.6rem_repeat(7,1fr)] gap-0.5 text-[10px] text-center">
              <span />{['I', 'S', 'R', 'K', 'J', 'S', 'A'].map((x, i) => <span key={i} className="font-bold text-navy-400">{x}</span>)}
              {minggu.map((m, mi) => {
                const no = m.find((h) => h?.awalMinggu)?.minggu
                return [
                  <span key={`m${mi}`} className="text-[9px] font-black text-navy-300 self-center">{no ? `M${no}` : ''}</span>,
                  ...m.map((h, i) => {
                    if (!h) return <span key={`${mi}-${i}`} />
                    const w = h.status === 'cuti' ? WARNA_JENIS[h.jenisCuti ?? 'cuti_sekolah'] : null
                    const cls = w ? `${w.bg} ${w.teks} font-bold` : h.status === 'sekolah' ? 'bg-white text-navy-800' : 'bg-slate-100 text-navy-300'
                    return (
                      <span key={h.tarikh} title={[formatTarikh(h.tarikh, true), ...h.label].join(' — ')} className={`relative rounded py-1 border border-navy-100/70 ${cls}`}>
                        {Number(h.tarikh.slice(8))}
                        {adaAkt.has(h.tarikh) && <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-brand-500" />}
                      </span>
                    )
                  }),
                ]
              })}
            </div>
          </button>
        )
      })}
    </div>
  )
}

// ───────────────────────── Tema / program bulanan ─────────────────────────
function TemaBulanBar({ tema, bolehUbah, ubahTema, rapat = false }: { tema?: TakwimBulan; bolehUbah: boolean; ubahTema: () => void; rapat?: boolean }) {
  if (!tema && !bolehUbah) return null
  return (
    <div className={`${rapat ? '' : 'mb-3'} flex items-center gap-3 rounded-2xl border px-4 py-2.5 ${tema ? 'border-amber-200 bg-amber-50' : 'border-dashed border-navy-200 bg-white'}`}>
      <Sparkles size={18} className={tema ? 'text-amber-600 shrink-0' : 'text-navy-300 shrink-0'} />
      <div className="flex-1 min-w-0">
        <div className="text-[10px] font-black uppercase tracking-wider text-navy-400">Tema / program bulan ini</div>
        {tema ? <div className="font-bold text-amber-900 whitespace-pre-line">{tema.tema}</div> : <div className="text-sm text-navy-400">Belum ditetapkan — cth. Bulan Bahasa, Bulan Kemerdekaan</div>}
      </div>
      {bolehUbah && <button onClick={ubahTema} className="btn-garis text-sm shrink-0">{tema ? <><Pencil size={14} /> Ubah</> : <><Plus size={14} /> Tetapkan</>}</button>}
    </div>
  )
}

function BorangTema({ bulan, tahun, sedia, tutup }: { bulan: number; tahun: number; sedia?: TakwimBulan; tutup: () => void }) {
  const { ubah } = useAplikasi()
  const [teks, setTeks] = useState(sedia?.tema ?? '')
  const [sibuk, setSibuk] = useState(false)
  const simpan = async () => {
    setSibuk(true)
    try {
      const t = teks.trim()
      if (!t) { if (sedia) await ubah((s) => s.buang('takwim_bulan', sedia.id)) }
      else await ubah((s) => s.simpan('takwim_bulan', { id: sedia?.id, tahun, bulan: bulan + 1, tema: t }))
      tutup()
    } finally { setSibuk(false) }
  }
  return (
    <Modal buka tutup={tutup} lebar="max-w-lg" tajuk={`Tema / program ${BULAN[bulan]} ${tahun}`} sub="Dipaparkan di atas takwim bulan ini, dalam Excel dan Buku Pengurusan.">
      <div className="space-y-3">
        <div><label className="label">Tajuk, tema atau program bulan</label>
          <textarea autoFocus rows={3} className="input" placeholder={'cth. Bulan Bahasa\nTema: "Bahasa Jiwa Bangsa"'} value={teks} onChange={(e) => setTeks(e.target.value)} />
          <p className="text-xs text-navy-400 mt-1">Boleh lebih dari satu baris. Kosongkan untuk membuang.</p></div>
        <div className="flex justify-end gap-2 pt-1"><button onClick={tutup} className="btn-hantu">Batal</button>
          <button disabled={sibuk || (!teks.trim() && !sedia)} onClick={() => void simpan()} className="btn-utama">{sibuk && <Loader2 size={15} className="animate-spin" />} Simpan</button></div>
      </div>
    </Modal>
  )
}

// ───────────────────────── Borang aktiviti ─────────────────────────
function BorangAktiviti({ a, tutup, bidang, bolehIsi, hari, tahun }: {
  a: Partial<T>; tutup: () => void; bidang: { id: string; nama: string }[]; bolehIsi: (b: string | null) => boolean; hari: InfoHari[]; tahun: number
}) {
  const { ubah } = useAplikasi()
  const [f, setF] = useState<Partial<T>>(a)
  const [julat, setJulat] = useState(!!a.tarikh_tamat && a.tarikh_tamat !== a.tarikh)
  const [sibuk, setSibuk] = useState(false)
  const [elSahkan, sahkan] = useSahkan()
  const pilihan = bidang.filter((b) => bolehIsi(b.id) || b.id === a.bidang_id)
  const h = hari.find((x) => x.tarikh === f.tarikh)
  const sah = !!f.aktiviti?.trim() && !!f.tarikh && f.tarikh.startsWith(String(tahun)) && (!julat || (!!f.tarikh_tamat && f.tarikh_tamat >= f.tarikh))
  const simpan = async () => {
    setSibuk(true)
    try {
      await ubah((s) => s.simpan('takwim', { id: f.id, tahun, tarikh: f.tarikh, tarikh_tamat: julat ? f.tarikh_tamat : null, bidang_id: f.bidang_id ?? null, aktiviti: f.aktiviti!.trim(), susunan: f.susunan ?? 0 }))
      tutup()
    } finally { setSibuk(false) }
  }
  const buang = async () => {
    if (!f.id || !(await sahkan(`Buang aktiviti "${f.aktiviti}"?`, { butang: 'Buang' }))) return
    setSibuk(true)
    try { await ubah((s) => s.buang('takwim', f.id!)); tutup() } finally { setSibuk(false) }
  }
  return (
    <Modal buka tutup={tutup} lebar="max-w-lg" tajuk={f.id ? 'Sunting aktiviti' : 'Aktiviti baharu'} sub={f.tarikh ? formatTarikh(f.tarikh, true) + (h?.minggu ? ` · Minggu ${h.minggu}` : '') : undefined}>
      {elSahkan}
      <div className="space-y-3">
        <div><label className="label">Aktiviti / program</label>
          <textarea autoFocus rows={2} className="input" placeholder="cth. Mesyuarat Kurikulum Bil. 1/2027" value={f.aktiviti ?? ''} onChange={(e) => setF({ ...f, aktiviti: e.target.value })} /></div>
        <div><label className="label">Bidang (lajur takwim)</label>
          <select className="input" value={f.bidang_id ?? ''} onChange={(e) => setF({ ...f, bidang_id: e.target.value })}>
            {pilihan.map((b) => <option key={b.id} value={b.id}>{b.nama}</option>)}
          </select></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">{julat ? 'Tarikh mula' : 'Tarikh'}</label><input type="date" min={`${tahun}-01-01`} max={`${tahun}-12-31`} className="input" value={f.tarikh ?? ''} onChange={(e) => setF({ ...f, tarikh: e.target.value })} /></div>
          {julat ? <div><label className="label">Tarikh tamat</label><input type="date" min={f.tarikh} max={`${tahun}-12-31`} className="input" value={f.tarikh_tamat ?? ''} onChange={(e) => setF({ ...f, tarikh_tamat: e.target.value })} /></div>
            : <div className="flex items-end"><button onClick={() => { setJulat(true); setF({ ...f, tarikh_tamat: f.tarikh }) }} className="btn-hantu text-sm"><CalendarRange size={15} /> Lebih sehari</button></div>}
        </div>
        {h && h.status !== 'sekolah' && <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">Nota: {formatTarikh(h.tarikh, true)} ialah {h.label.length ? h.label.join(', ') : 'hujung minggu'} — bukan hari persekolahan.</p>}
        <div className="flex items-center justify-between pt-2">
          {f.id ? <button onClick={() => void buang()} disabled={sibuk} className="btn-hantu text-rose-600"><Trash2 size={15} /> Buang</button> : <span />}
          <div className="flex gap-2"><button onClick={tutup} className="btn-hantu">Batal</button>
            <button disabled={!sah || sibuk} onClick={() => void simpan()} className="btn-utama">{sibuk && <Loader2 size={15} className="animate-spin" />} Simpan</button></div>
        </div>
      </div>
    </Modal>
  )
}

// ───────────────────────── Urus kalendar (penggal, cuti, hari ganti) ─────────────────────────
function UrusKalendar({ tutup, tahun, lalai }: { tutup: () => void; tahun: number; lalai: Omit<KalendarHari, 'id' | 'tahun'>[] | null }) {
  const { k, ubah } = useAplikasi()
  const [f, setF] = useState<Partial<KalendarHari> | null>(null)
  const [sibuk, setSibuk] = useState(false)
  const [elSahkan, sahkan] = useSahkan()
  if (!k) return null
  const senarai = k.data.kalendar.filter((x) => x.tahun === tahun).sort((a, b) => a.tarikh_mula.localeCompare(b.tarikh_mula))
  const tiada = lalai?.filter((x) => !senarai.some((y) => y.nama === x.nama && y.tarikh_mula === x.tarikh_mula)) ?? []
  const simpan = async () => {
    if (!f?.nama?.trim() || !f.tarikh_mula || !f.jenis) return
    setSibuk(true)
    try {
      await ubah((s) => s.simpan('takwim_kalendar', { id: f.id, tahun, nama: f.nama!.trim(), jenis: f.jenis, tarikh_mula: f.tarikh_mula, tarikh_tamat: f.tarikh_tamat && f.tarikh_tamat >= f.tarikh_mula! ? f.tarikh_tamat : f.tarikh_mula }))
      setF(null)
    } finally { setSibuk(false) }
  }
  const buang = async (x: KalendarHari) => {
    if (!(await sahkan(`Buang "${x.nama}" (${formatTarikh(x.tarikh_mula)})?`, { butang: 'Buang' }))) return
    await ubah((s) => s.buang('takwim_kalendar', x.id))
  }
  const tambahLalai = async () => {
    setSibuk(true)
    try { await ubah((s) => s.simpanBanyak('takwim_kalendar', tiada.map((x) => ({ ...x, tahun })))) } finally { setSibuk(false) }
  }
  return (
    <Modal buka tutup={tutup} lebar="max-w-3xl" tajuk={`Cuti & penggal ${tahun}`} sub="Penggal menentukan hari & minggu persekolahan. Tambah cuti peristiwa sekolah, atau 'hari sekolah ganti' (cth. Sabtu ganti).">
      {elSahkan}
      <div className="flex flex-wrap gap-2 mb-4">
        <button onClick={() => setF({ jenis: 'cuti_peristiwa', tarikh_mula: `${tahun}-01-01` })} className="btn-utama"><Plus size={15} /> Tambah</button>
        {tiada.length > 0 && <button disabled={sibuk} onClick={() => void tambahLalai()} className="btn-garis"><Download size={15} /> Muat kalendar KPM ({tiada.length} belum ada)</button>}
      </div>
      {f && (
        <div className="mb-4 rounded-2xl bg-navy-50/70 p-4 grid sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2"><label className="label">Nama</label><input autoFocus className="input" placeholder="cth. Cuti Peristiwa Sekolah" value={f.nama ?? ''} onChange={(e) => setF({ ...f, nama: e.target.value })} /></div>
          <div><label className="label">Jenis</label>
            <select className="input" value={f.jenis} onChange={(e) => setF({ ...f, jenis: e.target.value as JenisKalendar })}>
              {(Object.keys(WARNA_JENIS) as JenisKalendar[]).map((j) => <option key={j} value={j}>{WARNA_JENIS[j].label}</option>)}
            </select></div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label">Mula</label><input type="date" className="input" min={`${tahun}-01-01`} max={`${tahun}-12-31`} value={f.tarikh_mula ?? ''} onChange={(e) => setF({ ...f, tarikh_mula: e.target.value })} /></div>
            <div><label className="label">Tamat</label><input type="date" className="input" min={f.tarikh_mula} max={`${tahun}-12-31`} value={f.tarikh_tamat ?? f.tarikh_mula ?? ''} onChange={(e) => setF({ ...f, tarikh_tamat: e.target.value })} /></div>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2"><button onClick={() => setF(null)} className="btn-hantu">Batal</button><button disabled={sibuk || !f.nama?.trim()} onClick={() => void simpan()} className="btn-utama">Simpan</button></div>
        </div>
      )}
      <div className="divide-y divide-navy-100 rounded-2xl border border-navy-100">
        {senarai.length === 0 && <p className="p-6 text-center text-sm text-navy-400">Belum ada penggal atau cuti.</p>}
        {senarai.map((x) => {
          const w = WARNA_JENIS[x.jenis]
          return (
            <div key={x.id} className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-navy-50/50">
              <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${w.titik}`} />
              <span className="w-36 shrink-0 font-mono text-xs text-navy-600">{formatTarikh(x.tarikh_mula)}{x.tarikh_tamat !== x.tarikh_mula ? ` – ${formatTarikh(x.tarikh_tamat)}` : ''}</span>
              <span className="flex-1 font-semibold">{x.nama}</span>
              <span className={`cip ${w.bg} ${w.teks}`}>{w.label}</span>
              <button onClick={() => setF(x)} className="p-1 text-navy-300 hover:text-navy-700"><Pencil size={13} /></button>
              <button onClick={() => void buang(x)} className="p-1 text-navy-300 hover:text-rose-600"><Trash2 size={13} /></button>
            </div>
          )
        })}
      </div>
    </Modal>
  )
}

function SenaraiMinggu({ nama, tahun, hari, kalendar, kump, pilih }: { nama: string; tahun: number; hari: InfoHari[]; kalendar: KalendarHari[]; kump: Kumpulan; pilih: (bulan: number) => void }) {
  const senarai = useMemo(() => senaraiMinggu(hari, kalendar, tahun, kump), [hari, kalendar, tahun, kump])
  const [sibuk, setSibuk] = useState(false)
  const kini = new Date().toISOString().slice(0, 10)
  if (!senarai.length) return <div className="kad p-8 text-center text-navy-500">Belum ada penggal dalam kalendar {tahun}. Muat Kalendar KPM atau tambah penggal melalui <b>Cuti &amp; penggal</b>.</div>
  let lepas: string | null = null
  return (
    <div className="kad overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-navy-100">
        <div>
          <h3 className="font-bold">Kalendar Minggu Akademik {tahun}</h3>
          <p className="text-xs text-navy-500">Dikira daripada kalendar takwim (penggal &amp; cuti). {senarai.length} minggu · {senarai.reduce((a, m) => a + m.hariSekolah, 0)} hari persekolahan. Klik baris untuk buka bulan tersebut.</p>
        </div>
        <div className="flex gap-2 no-print">
          <button onClick={() => window.print()} className="btn-garis"><Printer size={16} /> Cetak</button>
          <button disabled={sibuk} onClick={async () => { setSibuk(true); try { await keExcelMinggu(nama, tahun, senarai) } finally { setSibuk(false) } }} className="btn-utama">{sibuk ? <Loader2 size={16} className="animate-spin" /> : <FileDown size={16} />} Muat turun Excel</button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-navy-950 text-white text-xs uppercase tracking-wide">
            <tr><th className="px-3 py-2.5 w-20">Minggu</th><th className="px-3 py-2.5 text-left">Tarikh</th><th className="px-3 py-2.5 w-24">Hari sekolah</th><th className="px-3 py-2.5 text-left hidden sm:table-cell">Penggal</th><th className="px-3 py-2.5 text-left hidden sm:table-cell">Catatan / cuti</th></tr>
          </thead>
          <tbody>
            {senarai.map((m) => {
              const baru = m.penggal !== lepas; lepas = m.penggal
              const ini = kini >= m.mula && kini <= m.tamat
              return (
                <tr key={m.minggu} onClick={() => pilih(Number(m.mula.slice(5, 7)) - 1)}
                  className={`cursor-pointer hover:bg-brand-50/50 border-b border-navy-100 ${baru ? 'border-t-2 border-t-navy-300' : ''} ${ini ? 'bg-brand-50' : m.hariSekolah === 0 ? 'bg-rose-50/60' : m.catatan.length ? 'bg-amber-50/50' : ''}`}>
                  <td className="px-3 py-2 text-center"><span className={`inline-block rounded-lg px-2 py-0.5 font-black text-xs ${ini ? 'bg-brand-500 text-white' : 'bg-navy-900 text-white'}`}>M{m.minggu}</span></td>
                  <td className="px-3 py-2 font-medium"><span className="whitespace-nowrap">{julatTarikh(m.mula, m.tamat)}</span>{ini && <span className="ml-2 text-[10px] font-bold text-brand-700 uppercase">minggu ini</span>}{(m.catatan.length > 0 || (baru && m.penggal)) && <div className="sm:hidden text-[11px] font-normal text-navy-500 mt-0.5">{[baru ? m.penggal : null, ...m.catatan].filter(Boolean).join(' · ')}</div>}</td>
                  <td className="px-3 py-2 text-center font-mono">{m.hariSekolah}</td>
                  <td className="px-3 py-2 text-navy-600 whitespace-nowrap hidden sm:table-cell">{baru ? m.penggal ?? '' : ''}</td>
                  <td className="px-3 py-2 text-xs text-navy-600 hidden sm:table-cell">{m.catatan.join(' · ')}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
