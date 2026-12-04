import type { DataSekolah } from './types'

const cap = () => new Date().toISOString().slice(0, 10)

/** Sandaran penuh (JSON) — semua data sekolah yang dimuat, untuk simpanan / pemulihan. */
export async function sandaranJSON(d: DataSekolah) {
  const { saveAs } = await import('file-saver')
  const isi = { format: 'agih360-sandaran', versi: 1, dijana: new Date().toISOString(), data: d }
  saveAs(new Blob([JSON.stringify(isi, null, 1)], { type: 'application/json' }), `${d.sekolah.kod}-sandaran-${cap()}.json`)
}

/** Baris mudah dibaca untuk helaian Excel sandaran. */
export function barisSandaran(d: DataSekolah) {
  const bidang = new Map(d.bidang.map((b) => [b.id, b.nama]))
  const gred = new Map(d.gred.map((g) => [g.id, g.kod]))
  const guru = new Map(d.guru.map((g) => [g.id, g.nama]))
  const jk = new Map(d.jawatankuasa.map((j) => [j.id, j]))
  const peranan = new Map(d.peranan.map((p) => [p.id, p.nama]))
  const tahap = new Map(d.tahap.map((t) => [t.id, t.nama]))
  const tempoh = new Map(d.tempoh.map((t) => [t.id, t.nama]))
  const slot = new Map(d.slot.map((s) => [s.id, s]))
  const pemegang = new Map(d.lantikan.filter((l) => l.tahun === d.sekolah.tahun_semasa).map((l) => [l.slot_id, l.guru_id]))
  return {
    Guru: d.guru.map((g) => ({ Nama: g.nama, Emel: g.emel, Telefon: g.telefon, Gred: g.gred_id ? gred.get(g.gred_id) : null, 'Masa seminggu': g.masa_seminggu, 'Kelas peperiksaan': g.kelas_peperiksaan ? 'Ya' : '', Status: g.status, Dikecualikan: g.dikecualikan ? 'Ya' : '', Tag: g.tag, Kepakaran: g.kepakaran })),
    Jawatankuasa: d.jawatankuasa.map((j) => ({ Bidang: bidang.get(j.bidang_id), Jawatankuasa: j.nama, Tahap: tahap.get(j.tahap_id), Tempoh: tempoh.get(j.tempoh_id), Wajib: j.wajib ? 'Ya' : '', Catatan: j.catatan })),
    [`Jawatan ${d.sekolah.tahun_semasa}`]: d.slot.map((s) => { const j = jk.get(s.jawatankuasa_id); const g = pemegang.get(s.id); return { Bidang: j ? bidang.get(j.bidang_id) : null, Jawatankuasa: j?.nama, Peranan: peranan.get(s.peranan_id), Label: s.label, Guru: g ? guru.get(g) : '(kosong)' } }),
    'Sejarah Lantikan': d.lantikan.map((l) => { const s = slot.get(l.slot_id); const j = s ? jk.get(s.jawatankuasa_id) : undefined; return { Tahun: l.tahun, Bidang: l.bidang_nama ?? (j ? bidang.get(j.bidang_id) : null), Jawatankuasa: l.jk_nama ?? j?.nama, Peranan: l.peranan_nama ?? (s ? peranan.get(s.peranan_id) : null), Guru: guru.get(l.guru_id) ?? l.guru_id } }),
    'Tugas Luar': d.tugasLuar.map((t) => ({ Tahun: t.tahun, Guru: guru.get(t.guru_id), Jenis: t.jenis, Keterangan: t.keterangan, Nilai: t.nilai })),
    Takwim: d.takwim.map((t) => ({ Tahun: t.tahun, Tarikh: t.tarikh, 'Hingga': t.tarikh_tamat, Bidang: t.bidang_id ? bidang.get(t.bidang_id) : 'Umum', Aktiviti: t.aktiviti })),
    'Kalendar Cuti': d.kalendar.map((k) => ({ Tahun: k.tahun, Mula: k.tarikh_mula, Tamat: k.tarikh_tamat, Nama: k.nama, Jenis: k.jenis })),
  } as Record<string, Record<string, unknown>[]>
}

/** Sandaran Excel — satu helaian setiap jenis data, mudah dibaca. */
export async function sandaranExcel(d: DataSekolah) {
  const E = (await import('exceljs')).default
  const wb = new E.Workbook()
  wb.creator = 'AGIH360'
  for (const [nama, baris] of Object.entries(barisSandaran(d))) {
    const ws = wb.addWorksheet(nama.slice(0, 31), { views: [{ state: 'frozen', ySplit: 1 }] })
    const lajur = baris.length ? Object.keys(baris[0]) : ['(tiada data)']
    ws.columns = lajur.map((k) => ({ header: k, key: k, width: Math.min(50, Math.max(10, k.length + 2, ...baris.slice(0, 200).map((b) => String(b[k] ?? '').length + 2))) }))
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B1F3A' } }
    for (const b of baris) ws.addRow(b)
  }
  const buf = await wb.xlsx.writeBuffer()
  const { saveAs } = await import('file-saver')
  saveAs(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${d.sekolah.kod}-sandaran-${cap()}.xlsx`)
}
