import { useMemo, useState } from 'react'
import { FileDown, Loader2, Plus, RefreshCw, Search, UserMinus, UserPlus, Wand2, X } from 'lucide-react'
import { AutoAgih } from '../components/AutoAgih'
import { useAplikasi } from '../context/Aplikasi'
import { TajukHalaman } from '../components/Kerangka'
import { CipStatus, Modal, TITIK_STATUS, WARNA_BIDANG, useSahkan } from '../components/ui'
import { PilihGuru } from '../components/PilihGuru'
import { binaKabinet, keExcelKabinet, kelasPeranan, namaPendekJK, type KelasPeranan } from '../lib/kabinet'
import { boleh } from '../lib/kuasa'
import { LABEL_STATUS, type StatusBeban } from '../lib/indeks'
import { STATUS_KUNCI } from '../lib/stor'
import { BtnBidang } from './Jawatankuasa'

type Helaian = 'tugas' | 'subjek'
type Sesi = 'semua' | 'Pagi' | 'Petang'

/** Paparan Kabinet — satu baris setiap guru: jawatan Ketua/SU/AJK ikut bidang, serta subjek ajar. */
export default function Kabinet() {
  const { k, peranan, bidangSaya } = useAplikasi()
  const [lantik, setLantik] = useState<{ guruId: string; bidangId: string; kelas: KelasPeranan } | null>(null)
  const [helaian, setHelaian] = useState<Helaian>('tugas')
  const [bidangPilih, setBidangPilih] = useState('semua')
  const [sesi, setSesi] = useState<Sesi>('semua')
  const [beban, setBeban] = useState<StatusBeban | 'semua'>('semua')
  const [cari, setCari] = useState('')
  const [staf, setStaf] = useState(false)
  const [sibuk, setSibuk] = useState(false)
  const [auto, setAuto] = useState(false)

  const kab = useMemo(() => (k ? binaKabinet(k, { termasukStaf: staf }) : null), [k, staf])
  const baris = useMemo(() => {
    if (!kab) return []
    const q = cari.trim().toLowerCase()
    return kab.baris.filter((b) => (sesi === 'semua' || b.sesi === sesi) && (beban === 'semua' || b.beban === beban) && (!q || b.g.nama.toLowerCase().includes(q)
      || b.subjek.some((s) => s.toLowerCase().includes(q))
      || [...b.sel.values()].some((c) => [...c.ketua, ...c.su].some((n) => n.toLowerCase().includes(q)))))
  }, [kab, sesi, beban, cari])

  if (!k || !kab) return null
  const d = k.data
  const bidang = kab.bidang.filter((b) => bidangPilih === 'semua' || b.id === bidangPilih)
  const maksSubjek = Math.max(4, ...baris.map((b) => b.subjek.length))
  const q = cari.trim().toLowerCase()
  const serlah = (n: string) => (q && n.toLowerCase().includes(q) ? 'bg-amber-100 rounded px-0.5' : '')

  async function eksport() {
    setSibuk(true)
    try { await keExcelKabinet(d.sekolah.nama, d.sekolah.tahun_semasa, kab!.bidang, baris) } finally { setSibuk(false) }
  }

  const sel = 'border-b border-r border-navy-100 px-2 py-1.5 align-top'
  const terkunci = STATUS_KUNCI.includes(d.kelulusan.status)
  const kosong = d.slot.filter((x) => !k.pemegangSlot.has(x.id)).length
  const bolehLantik = (bid: string) => !terkunci && boleh(peranan, 'lantik', bid, bidangSaya)
  const klik = (guruId: string, bidangId: string, kelas: KelasPeranan) => bolehLantik(bidangId) && setLantik({ guruId, bidangId, kelas })
  const selKlik = (bid: string) => `${sel} relative group/sel ${bolehLantik(bid) ? 'cursor-pointer hover:bg-brand-50/60' : ''}`
  const ikonTambah = (bid: string) => bolehLantik(bid) && <Plus size={12} className="absolute right-1 top-1 opacity-0 group-hover/sel:opacity-100 text-brand-600" />
  const kep = 'border-b border-r border-navy-200 px-2 py-1.5 text-[10px] font-black uppercase tracking-wider'

  return (
    <div className="animate-naik">
      <TajukHalaman tajuk="Kabinet" sub={`Satu baris setiap guru: jawatan Ketua / Setiausaha / AJK ikut bidang, serta subjek yang diajar.${terkunci ? ' Agihan telah ' + d.kelulusan.status + ' — paparan sahaja.' : ' Klik mana-mana sel untuk lantik, tukar atau gugurkan.'}`}
        tindakan={<>{!terkunci && boleh(peranan, 'lantik', null, bidangSaya) && <button onClick={() => setAuto(true)} className="btn-gelap"><Wand2 size={16} /> Cadang guru{kosong ? ` (${kosong} kosong)` : ''}</button>}<button onClick={() => void eksport()} disabled={sibuk || !baris.length} className="btn-utama">{sibuk ? <Loader2 size={16} className="animate-spin" /> : <FileDown size={16} />} Eksport Excel</button></>} />
      {auto && <AutoAgih tutup={() => setAuto(false)} bidangAwal={bidangPilih !== 'semua' ? bidangPilih : bidangSaya} />}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-white border border-navy-200 p-1">
          {([['tugas', 'Tugas'], ['subjek', 'Subjek Ajar']] as const).map(([v, l]) => (
            <button key={v} onClick={() => setHelaian(v)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${helaian === v ? 'bg-navy-900 text-white' : 'text-navy-600 hover:bg-navy-50'}`}>{l}</button>
          ))}
        </div>
        <div className="flex rounded-full bg-white border border-navy-200 p-1">
          {(['semua', 'Pagi', 'Petang'] as const).map((v) => (
            <button key={v} onClick={() => setSesi(v)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${sesi === v ? 'bg-brand-500 text-white' : 'text-navy-600 hover:bg-navy-50'}`}>{v === 'semua' ? 'Semua sesi' : `Sesi ${v}`} <span className="opacity-60">{v === 'semua' ? kab.baris.length : kab.baris.filter((b) => b.sesi === v).length}</span></button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1">
          {(['semua', 'terbeban', 'seimbang', 'kurang', 'tiada_tugas', 'dikecualikan'] as const).map((v) => {
            const n = kab.baris.filter((b) => (sesi === 'semua' || b.sesi === sesi) && (v === 'semua' || b.beban === v)).length
            if (v !== 'semua' && !n && beban !== v) return null
            return <button key={v} onClick={() => setBeban(v)} className={`rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${beban === v ? 'bg-navy-900 text-white' : 'bg-white border border-navy-200 text-navy-600 hover:bg-navy-50'}`}>{v === 'semua' ? 'Semua beban' : LABEL_STATUS[v]} <span className="opacity-60">{n}</span></button>
          })}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
            <input className="input pl-9 py-2 text-sm" placeholder="Cari guru, JK atau subjek…" value={cari} onChange={(e) => setCari(e.target.value)} />
            {cari && <button onClick={() => setCari('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-navy-400"><X size={14} /></button>}
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-navy-600 cursor-pointer"><input type="checkbox" className="accent-brand-500" checked={staf} onChange={(e) => setStaf(e.target.checked)} /> Staf sokongan</label>
          <span className="text-xs text-navy-400">{baris.length} orang</span>
        </div>
      </div>

      {helaian === 'tugas' && (
        <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1">
          <BtnBidang aktif={bidangPilih === 'semua'} onClick={() => setBidangPilih('semua')} label="Semua bidang" />
          {kab.bidang.map((b) => <BtnBidang key={b.id} aktif={bidangPilih === b.id} onClick={() => setBidangPilih(b.id)} label={b.nama} warna={b.warna} />)}
        </div>
      )}

      <div className="kad overflow-auto max-h-[calc(100vh-15rem)]">
        {helaian === 'tugas' ? (
          <table className="text-[12px] border-separate border-spacing-0 min-w-full">
            <thead className="sticky top-0 z-20 bg-white">
              <tr>
                <th rowSpan={2} className={`${kep} sticky left-0 z-30 bg-navy-900 text-white w-10`}>Bil</th>
                <th rowSpan={2} className={`${kep} sticky left-10 z-30 bg-navy-900 text-white text-left min-w-[15rem]`}>Nama</th>
                {bidang.map((b) => { const w = WARNA_BIDANG[b.warna] ?? WARNA_BIDANG.slate; return <th key={b.id} colSpan={3} className={`${kep} ${w.bg} ${w.teks}`}>{b.nama}</th> })}
                <th rowSpan={2} className={`${kep} bg-navy-900 text-white`}>Jumlah</th>
                <th rowSpan={2} className={`${kep} bg-navy-900 text-white`}>Sesi</th>
                <th rowSpan={2} className={`${kep} bg-navy-900 text-white`}>Gred</th>
                <th rowSpan={2} className={`${kep} bg-navy-900 text-white`}>Beban</th>
              </tr>
              <tr>
                {bidang.flatMap((b) => { const w = WARNA_BIDANG[b.warna] ?? WARNA_BIDANG.slate; return [
                  <th key={b.id + 'k'} className={`${kep} ${w.bg} ${w.teks} min-w-[11rem]`}>Ketua</th>,
                  <th key={b.id + 's'} className={`${kep} ${w.bg} ${w.teks} min-w-[11rem]`}>SU</th>,
                  <th key={b.id + 'a'} className={`${kep} ${w.bg} ${w.teks}`}>AJK</th>,
                ] })}
              </tr>
            </thead>
            <tbody>
              {baris.map((b, i) => {
                const h = k.hasil.get(b.g.id)
                return (
                  <tr key={b.g.id} className="hover:bg-slate-50">
                    <td className={`${sel} sticky left-0 z-10 bg-white text-center text-navy-400`}>{i + 1}</td>
                    <td className={`${sel} sticky left-10 z-10 bg-white font-semibold`}>
                      <span className="flex items-start gap-1.5">{h && <span title={h.status} className={`mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full ${TITIK_STATUS[h.status]}`} />}<span className={serlah(b.g.nama)}>{b.g.nama}</span></span>
                    </td>
                    {bidang.flatMap((bd) => {
                      const c = b.sel.get(bd.id)!
                      return [
                        <td key={bd.id + 'k'} className={selKlik(bd.id)} onClick={() => klik(b.g.id, bd.id, 'ketua')}>{ikonTambah(bd.id)}{c.ketua.map((n) => <div key={n} className="flex gap-1 leading-snug [&+&]:mt-1"><span className="text-navy-300">•</span><span className={serlah(n)}>{n}</span></div>)}</td>,
                        <td key={bd.id + 's'} className={selKlik(bd.id)} onClick={() => klik(b.g.id, bd.id, 'su')}>{ikonTambah(bd.id)}{c.su.map((n) => <div key={n} className="flex gap-1 leading-snug [&+&]:mt-1"><span className="text-navy-300">•</span><span className={serlah(n)}>{n}</span></div>)}</td>,
                        <td key={bd.id + 'a'} className={`${selKlik(bd.id)} text-center`} title={c.ajk.join('\n')} onClick={() => klik(b.g.id, bd.id, 'ajk')}>{ikonTambah(bd.id)}{c.ajk.length ? <span className="font-semibold text-navy-600 underline decoration-dotted">{c.ajk.length}</span> : ''}</td>,
                      ]
                    })}
                    <td className={`${sel} text-center font-bold`}>{b.jumlah}</td>
                    <td className={`${sel} text-center text-navy-500`}>{b.sesi}</td>
                    <td className={`${sel} text-center whitespace-nowrap text-navy-500`}>{b.gred}</td>
                    <td className={`${sel} text-center whitespace-nowrap`}>{b.beban && <span className="inline-flex items-center gap-1.5"><CipStatus s={b.beban} />{b.indeks != null && b.beban !== 'dikecualikan' && <span className="font-mono text-[11px] text-navy-500">{b.indeks.toFixed(2)}</span>}</span>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : (
          <table className="text-[12px] border-separate border-spacing-0 min-w-full">
            <thead className="sticky top-0 z-20">
              <tr>
                <th className={`${kep} sticky left-0 z-30 bg-navy-900 text-white w-10`}>Bil</th>
                <th className={`${kep} sticky left-10 z-30 bg-navy-900 text-white text-left min-w-[15rem]`}>Nama</th>
                {Array.from({ length: maksSubjek }, (_, j) => <th key={j} className={`${kep} bg-navy-900 text-white min-w-[9rem]`}>Subjek {j + 1}</th>)}
                <th className={`${kep} bg-navy-900 text-white`}>Sesi</th>
              </tr>
            </thead>
            <tbody>
              {baris.map((b, i) => (
                <tr key={b.g.id} className="hover:bg-slate-50">
                  <td className={`${sel} sticky left-0 z-10 bg-white text-center text-navy-400`}>{i + 1}</td>
                  <td className={`${sel} sticky left-10 z-10 bg-white font-semibold`}><span className={serlah(b.g.nama)}>{b.g.nama}</span></td>
                  {Array.from({ length: maksSubjek }, (_, j) => <td key={j} className={sel}><span className={b.subjek[j] ? serlah(b.subjek[j]) : ''}>{b.subjek[j] ?? ''}</span></td>)}
                  <td className={`${sel} text-center text-navy-500`}>{b.sesi}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {baris.length === 0 && <p className="p-6 text-center text-sm text-navy-400">Tiada guru sepadan.</p>}
      </div>
      {lantik && <LantikGuru {...lantik} tutup={() => setLantik(null)} />}
      <p className="mt-2 text-[11px] text-navy-400">Ketua = Pengerusi / Ketua / Penyelaras / Penasihat. SU = Setiausaha. AJK = bilangan JK dianggotai (Naib, Penolong &amp; AJK) — halakan tetikus pada nombor untuk senarai.</p>
    </div>
  )
}

const PERANAN_KELAS: Record<KelasPeranan, string> = { ketua: 'Ketua / Pengerusi', su: 'Setiausaha', ajk: 'AJK' }

/** Lantikan seorang guru dalam satu bidang: tukar / gugur jawatan sedia ada, atau lantik ke JK lain. */
function LantikGuru({ guruId, bidangId, kelas, tutup }: { guruId: string; bidangId: string; kelas: KelasPeranan; tutup: () => void }) {
  const { k, ubah } = useAplikasi()
  const [jkId, setJkId] = useState('')
  const [perananId, setPerananId] = useState('')
  const [tukarSlot, setTukarSlot] = useState<string | null>(null)
  const [sibuk, setSibuk] = useState(false)
  const [elSahkan, sahkan] = useSahkan()
  const d = k?.data
  const ada = useMemo(() => {
    if (!k || !d) return []
    const jk = new Map(d.jawatankuasa.map((j) => [j.id, j]))
    const per = new Map(d.peranan.map((p) => [p.id, p.nama]))
    return (k.lantikanGuru.get(guruId) ?? []).map((sid) => d.slot.find((s) => s.id === sid)).filter((s) => s && jk.get(s.jawatankuasa_id)?.bidang_id === bidangId)
      .map((s) => ({ s: s!, jk: jk.get(s!.jawatankuasa_id)!, label: s!.label || per.get(s!.peranan_id) || '', kelas: kelasPeranan(per.get(s!.peranan_id) ?? s!.label ?? '') }))
      .sort((a, b) => ['ketua', 'su', 'ajk'].indexOf(a.kelas) - ['ketua', 'su', 'ajk'].indexOf(b.kelas) || a.jk.susunan - b.jk.susunan)
  }, [k, d, guruId, bidangId])
  if (!k || !d) return null
  const g = d.guru.find((x) => x.id === guruId)
  const bd = d.bidang.find((x) => x.id === bidangId)
  const senaraiJK = d.jawatankuasa.filter((j) => j.bidang_id === bidangId).sort((a, b) => a.susunan - b.susunan)
  const jk = senaraiJK.find((j) => j.id === jkId)
  const per = new Map(d.peranan.map((p) => [p.id, p.nama]))
  const sudahAhli = jk ? d.slot.some((s) => s.jawatankuasa_id === jk.id && k.pemegangSlot.get(s.id) === guruId) : false
  const kosong = jk ? d.slot.filter((s) => s.jawatankuasa_id === jk.id && !k.pemegangSlot.get(s.id)).sort((a, b) => (kelasPeranan(per.get(a.peranan_id) ?? '') === kelas ? -1 : 0) - (kelasPeranan(per.get(b.peranan_id) ?? '') === kelas ? -1 : 0) || a.susunan - b.susunan) : []
  const perananLalai = d.peranan.find((p) => kelasPeranan(p.nama) === kelas && (kelas !== 'ajk' || p.nama === 'AJK'))?.id ?? d.peranan[0]?.id ?? ''
  const pid = perananId || perananLalai

  const jalan = async (fn: Parameters<typeof ubah>[0]) => { setSibuk(true); try { await ubah(fn) } finally { setSibuk(false) } }
  const gugur = async (sid: string, nama: string) => {
    if (await sahkan(`Gugurkan ${g?.nama} daripada ${nama}? Jawatan itu akan menjadi kosong.`, { butang: 'Gugurkan' })) await jalan((s) => s.batal(sid))
  }

  return (
    <Modal buka tutup={tutup} lebar="max-w-2xl" tajuk={<span>{g?.nama} <span className="text-navy-400 font-medium">·</span> <span className="text-brand-600">{bd?.nama}</span></span>}
      sub="Lantikan dalam bidang ini — tukar guru, gugurkan, atau lantik ke jawatankuasa lain.">
      {elSahkan}
      <div className="mb-5">
        <div className="label">Jawatan semasa ({ada.length})</div>
        {ada.length === 0 && <p className="text-sm text-navy-400 italic">Tiada jawatan dalam {bd?.nama}.</p>}
        <div className="space-y-1.5">
          {ada.map((x) => (
            <div key={x.s.id} className="flex items-center gap-2 rounded-xl border border-navy-100 px-3 py-2 text-sm">
              <span className={`cip shrink-0 ${x.kelas === 'ketua' ? 'bg-brand-100 text-brand-700' : x.kelas === 'su' ? 'bg-sky-100 text-sky-700' : 'bg-navy-100 text-navy-600'}`}>{x.label}</span>
              <span className="flex-1 min-w-0 truncate font-semibold">{namaPendekJK(x.jk.nama)}</span>
              {x.s.kumpulan ? <span className="text-[11px] text-sky-700 font-medium">ahli kumpulan</span> : <>
              <button disabled={sibuk} onClick={() => setTukarSlot(x.s.id)} title="Tukar kepada guru lain" className="btn-hantu py-1 px-2 text-xs"><RefreshCw size={13} /> Tukar</button>
              <button disabled={sibuk} onClick={() => void gugur(x.s.id, namaPendekJK(x.jk.nama))} title="Gugurkan" className="btn-hantu py-1 px-2 text-xs text-rose-600"><UserMinus size={13} /> Gugur</button></>}
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-navy-50/70 p-4">
        <div className="label flex items-center gap-1.5"><UserPlus size={14} /> Lantik ke jawatankuasa</div>
        <select className="input mb-3" value={jkId} onChange={(e) => { setJkId(e.target.value); setPerananId('') }}>
          <option value="">— pilih jawatankuasa {bd?.nama} —</option>
          {senaraiJK.map((j) => <option key={j.id} value={j.id}>{j.kod ? `${j.kod} · ` : ''}{j.nama}</option>)}
        </select>
        {jk && sudahAhli && <p className="text-xs text-amber-700 mb-2">{g?.nama} sudah memegang jawatan dalam JK ini — boleh juga ditambah jawatan lain.</p>}
        {jk && (
          <div className="space-y-3">
            {kosong.length > 0 && (
              <div>
                <div className="text-xs font-semibold text-navy-500 mb-1.5">Isi jawatan kosong:</div>
                <div className="flex flex-wrap gap-1.5">
                  {kosong.map((s) => (
                    <button key={s.id} disabled={sibuk} onClick={() => void jalan((st) => st.lantik(s.id, guruId)).then(() => setJkId(''))}
                      className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100">
                      {s.label || per.get(s.peranan_id)}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex-1 min-w-[180px]">
                <div className="text-xs font-semibold text-navy-500 mb-1">{kosong.length ? 'Atau cipta jawatan baharu:' : 'Cipta jawatan baharu:'}</div>
                <select className="input" value={pid} onChange={(e) => setPerananId(e.target.value)}>
                  {d.peranan.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}
                </select>
              </div>
              <button disabled={sibuk || !pid} onClick={() => void jalan((st) => st.tambahAhli(jk.id, pid, [guruId])).then(() => setJkId(''))} className="btn-utama">
                {sibuk ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />} Lantik sebagai {per.get(pid) ?? PERANAN_KELAS[kelas]}
              </button>
            </div>
          </div>
        )}
      </div>
      <PilihGuru slotId={tukarSlot} tutup={() => setTukarSlot(null)} />
    </Modal>
  )
}
