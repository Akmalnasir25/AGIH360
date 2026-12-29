import { hex, type GayaHiasan, type Palet } from '../lib/tema'

/** Hiasan latar setiap muka surat isi (794×1123 px), ikut warna bab. Warna pekat hanya di jidar; di belakang teks sangat pudar. */
export default function HiasanHalaman({ gaya, p, w, no }: { gaya?: GayaHiasan; p: Palet; w: string; no?: string }) {
  if (!gaya || gaya === 'tiada') return null
  const c = hex(w), k = hex(p.kedua), a = hex(p.aksen)
  const n = Number(no)
  return (
    <svg aria-hidden viewBox="0 0 794 1123" className="absolute inset-0 h-full w-full pointer-events-none">
      {gaya === 'geometri' && <>
        <circle cx={794} cy={960} r={230} fill={c} opacity={0.07} />
        <circle cx={620} cy={1123} r={130} fill={k} opacity={0.12} />
        <circle cx={0} cy={1123} r={150} fill={c} opacity={0.1} />
        <circle cx={794} cy={0} r={60} fill={c} />
        <circle cx={782} cy={82} r={13} fill={k} />
        <circle cx={24} cy={968} r={13} fill="none" stroke={a} strokeWidth={5} />
        <circle cx={794} cy={1123} r={48} fill={k} />
        {[0, 1, 2, 3, 4, 5].flatMap((y) => [0, 1, 2].map((x) => <circle key={`${x}-${y}`} cx={18 + x * 12} cy={76 + y * 12} r={1.8} fill={c} opacity={0.45} />))}
      </>}
      {gaya === 'jalur' && <>
        <rect x={0} y={0} width={16} height={1123} fill={c} />
        <rect x={20} y={0} width={4} height={1123} fill={k} />
        <polygon points="794,940 794,1123 611,1123" fill={c} opacity={0.08} />
        <polygon points="794,1010 794,1123 681,1123" fill={c} opacity={0.1} />
        <polygon points="794,1078 794,1123 749,1123" fill={k} />
        {n > 0 && <g>
          <path d={`M794 ${84 + (n - 1) * 92} h-24 a10 10 0 0 0 -10 10 v56 a10 10 0 0 0 10 10 h24 z`} fill={c} />
          <text x={777} y={128 + (n - 1) * 92} textAnchor="middle" fontSize={18} fontWeight={900} fill="#fff">{n}</text>
        </g>}
      </>}
      {gaya === 'ombak' && <>
        <path d="M0 985 C150 925 290 1045 450 995 S700 925 794 975 V1123 H0 Z" fill={c} opacity={0.07} />
        <path d="M0 1045 C170 1000 300 1085 470 1045 S710 1005 794 1035 V1123 H0 Z" fill={c} opacity={0.1} />
        <path d="M0 1112 C170 1098 300 1121 470 1111 S710 1100 794 1108 V1123 H0 Z" fill={c} />
        <path d="M0 1109 C170 1095 300 1118 470 1108 S710 1097 794 1105" fill="none" stroke={k} strokeWidth={3} />
        <path d="M0 0 H794 V12 C640 24 520 4 360 13 S110 20 0 9 Z" fill={c} />
        <path d="M0 12 C110 23 200 25 360 16 S640 27 794 15" fill="none" stroke={k} strokeWidth={3} />
      </>}
    </svg>
  )
}
