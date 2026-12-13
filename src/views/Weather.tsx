import { useEffect, useRef, useState } from 'react'
import { add, hu, pd, r1 } from '../dates'
import type { Ctx } from './ctx'

export function WeatherView({ state, today, wx, live, loading, refresh }: Ctx) {
  const rainOn = (d: string) => { const own = state.logs.filter(l => l.type === 'rain' && l.date === d); return own.length ? { p: own.reduce((a, l) => a + Number(l.amount || 0), 0), own: true } : { p: wx(d).p, own: false } }
  const days: { d: string; p: number; e: number; own: boolean; tx: number; tn: number }[] = []
  for (let d = add(today, -21); d <= add(today, 10); d = add(d, 1)) { const r = rainOn(d), w = wx(d); days.push({ d, p: r.p, e: w.et0, own: r.own, tx: w.tx, tn: w.tn }) }
  const past = days.filter(x => x.d <= today && x.d > add(today, -7))
  const ps = past.reduce((a, x) => a + x.p, 0), es = past.reduce((a, x) => a + x.e, 0)
  const next = days.filter(x => x.d > today).slice(0, 7)
  return (
    <>
      <div className="row between"><h2>Időjárás – {state.place.name}</h2><button className="small ghost" disabled={loading} onClick={() => refresh(true)}>{loading ? 'Frissítés…' : 'Frissítés'}</button></div>
      <div className="grid three">
        <div className="card"><div className="note">Eső, utolsó 7 nap</div><div className="big go">{r1(ps)} mm</div></div>
        <div className="card"><div className="note">Párolgás (ET0), 7 nap</div><div className="big hot">{r1(es)} mm</div></div>
        <div className="card"><div className="note">Vízmérleg, 7 nap</div><div className={'big ' + (ps - es < 0 ? 'hot' : 'ok')}>{ps - es > 0 ? '+' : ''}{r1(ps - es)} mm</div></div>
      </div>
      <div className="card mt">
        <div className="key"><span><i style={{ background: 'var(--water)' }} />Csapadék (mm)</span><span><i style={{ background: 'var(--tom)', height: 3 }} />Párolgás, ET0 (mm)</span><span className="note">{hu(days[0].d)} – {hu(days[days.length - 1].d)}, szaggatott vonal: ma</span></div>
        <Chart days={days} today={today} />
        <p className="note">{live ? 'Forrás: Open-Meteo, az elmúlt 3 hónap és 16 napos előrejelzés.' : 'Élő adat nélkül havi átlagokkal számolok.'} A saját esőmérő-bejegyzés felülírja az adott napot.</p>
      </div>
      <h3 className="mt2">Következő 7 nap</h3>
      <div className="scroll"><table>
        <thead><tr><th>Nap</th><th>Max / min</th><th>Eső</th><th>Párolgás</th></tr></thead>
        <tbody>{next.map(x => <tr key={x.d}><td>{hu(x.d)}</td><td>{x.tx} / {x.tn} °C</td><td>{r1(x.p)} mm</td><td>{r1(x.e)} mm</td></tr>)}</tbody>
      </table></div>
    </>
  )
}

function Chart({ days, today }: { days: { d: string; p: number; e: number; own: boolean }[]; today: string }) {
  const ref = useRef<SVGSVGElement>(null)
  const [W, setW] = useState(600)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth || 600)); ro.observe(el); return () => ro.disconnect()
  }, [])
  const H = 240, pl = 34, pb = 26, pt = 10
  const mx = Math.max(8, ...days.map(x => Math.max(x.p, x.e))) * 1.1, n = days.length, bw = (W - pl - 8) / n
  const y = (v: number) => pt + (H - pt - pb) * (1 - v / mx)
  const step = mx > 30 ? 10 : mx > 15 ? 5 : 2, ticks: number[] = []; for (let t = 0; t <= mx; t += step) ticks.push(t)
  const every = Math.max(1, Math.ceil(n / (W / 48)))
  return (
    <svg ref={ref} className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Napi csapadék és párolgás">
      {ticks.map(t => <g key={t}><line x1={pl} x2={W - 4} y1={y(t)} y2={y(t)} stroke="var(--line)" /><text x={pl - 6} y={y(t) + 4} textAnchor="end" fontSize="12" fill="var(--mute)">{t}</text></g>)}
      {days.map((x, i) => {
        const X = pl + i * bw
        return <g key={x.d}>
          {x.p > 0 && <rect x={X + bw * 0.15} y={y(x.p)} width={bw * 0.7} height={y(0) - y(x.p)} rx="2" fill="var(--water)" opacity={x.d > today ? 0.45 : 1}><title>{hu(x.d)}: {r1(x.p)} mm{x.own ? ' (saját mérés)' : ''}</title></rect>}
          {i % every === 0 && <text x={X + bw / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="var(--mute)">{pd(x.d).getDate()}.</text>}
          {x.d === today && <line x1={X + bw / 2} x2={X + bw / 2} y1={pt} y2={H - pb} stroke="var(--ink)" strokeDasharray="3 3" />}
        </g>
      })}
      <polyline fill="none" stroke="var(--tom)" strokeWidth="2.5" points={days.map((x, i) => `${pl + i * bw + bw / 2},${y(x.e)}`).join(' ')} />
    </svg>
  )
}
