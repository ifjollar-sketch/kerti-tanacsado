import { nutrientBalance } from '../engine'
import type { State, Zone } from '../types'

const r = (x: number) => x >= 10 ? Math.round(x) : Math.round(x * 10) / 10

/** Idei kijuttatott tápanyag a javasolt éves mennyiséghez képest */
export function NutrientBars({ z, s, year, compact = false }: { z: Zone; s: State; year: number; compact?: boolean }) {
  const b = nutrientBalance(z, s, year)
  if (!b) return null
  const names = ['N', 'P₂O₅', 'K₂O']
  if (compact) return <div className="note">Idei tápanyag: {names.map((n, i) => `${n} ${r(b.got[i] / b.per)}/${r(b.target[i] / b.per)}`).join(', ')} {b.unit}</div>
  return (
    <div className="mt">
      <div className="note">Idén kijuttatott tápanyag a javasolt éves mennyiséghez képest ({b.unit}). A Napló fülön rögzített trágyák alapján számolom.</div>
      <div className="nb">
        {names.map((n, i) => {
          const pct = b.target[i] ? b.got[i] / b.target[i] * 100 : 0
          return [<b key={n + 'n'}>{n}</b>, <div key={n + 'b'} className="bar"><i className={pct > 120 ? 'over' : ''} style={{ width: Math.min(100, pct) + '%' }} /></div>,
            <span key={n + 'v'}>{r(b.got[i] / b.per)} / {r(b.target[i] / b.per)}</span>]
        })}
      </div>
    </div>
  )
}
