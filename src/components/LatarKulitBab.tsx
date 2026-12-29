import { hex, type Palet } from '../lib/tema'

/** Latar muka depan bab (794×1123 px): warna penuh ikut bab, bulatan dan nombor bab garis luar. Dikongsi oleh pratonton dan fail Word. */
export default function LatarKulitBab({ p, w, no }: { p: Palet; w: string; no: string }) {
  const c = hex(w), a = hex(p.utama === w ? p.aksen : p.utama), k = hex(w === p.kedua ? p.aksen : p.kedua)
  return (
    <svg aria-hidden viewBox="0 0 794 1123" className="absolute inset-0 h-full w-full pointer-events-none">
      <rect width={794} height={1123} fill={c} />
      <circle cx={650} cy={250} r={400} fill="#fff" opacity={0.08} />
      <circle cx={690} cy={215} r={265} fill="#fff" opacity={0.08} />
      <circle cx={70} cy={1090} r={250} fill="#fff" opacity={0.1} />
      <circle cx={794} cy={1080} r={190} fill={a} />
      <circle cx={560} cy={1123} r={92} fill={k} />
      <circle cx={112} cy={430} r={26} fill="none" stroke={k} strokeWidth={10} />
      {[0, 1, 2, 3, 4, 5].flatMap((y) => [0, 1, 2, 3].map((x) => <circle key={`${x}-${y}`} cx={66 + x * 16} cy={300 + y * 16} r={2.4} fill="#fff" opacity={0.6} />))}
      <text x={742} y={440} textAnchor="end" fontFamily="Arial, sans-serif" fontWeight={900} fontSize={390} letterSpacing={-14} fill="#fff" fillOpacity={0.1} stroke="#fff" strokeOpacity={0.75} strokeWidth={4}>{no.padStart(2, '0')}</text>
    </svg>
  )
}
