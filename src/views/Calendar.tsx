import { useState } from 'react'
import { FRUITS, MON, MONL, PLANTS, type FruitKey } from '../data'
import { add, fd, hu, pd, uid } from '../dates'
import { calendarTasks, KINDS, nextWindow, warnPlant, type Kind } from '../engine'
import type { Ctx } from './ctx'

const ORDER: Record<Kind, number> = { pre: 0, soil: 1, sow: 2, feed: 3, tree: 4, harv: 5, lawn: 6 }

export function CalendarView({ state, update, today, notify, go }: Ctx) {
  const [month, setMonth] = useState(today.slice(0, 7))
  const [sel, setSel] = useState<string | null>(null)
  const [Y, M] = month.split('-').map(Number)
  const first = new Date(Y, M - 1, 1), start = add(fd(first), -((first.getDay() + 6) % 7))
  const T = calendarTasks(state, Y).filter(t => state.calF[t.kind])
  const by: Record<string, typeof T> = {}
  for (const t of T) (by[t.date] ||= []).push(t)
  Object.values(by).forEach(a => a.sort((x, y) => ORDER[x.kind] - ORDER[y.kind]))
  const cells: string[] = []
  for (let i = 0; i < 42; i++) { const d = add(start, i); if (i >= 35 && pd(d).getMonth() !== M - 1) break; cells.push(d) }
  const mStart = month + '-01', mEnd = fd(new Date(Y, M, 0))
  const list = T.filter(t => sel ? t.date === sel : t.date >= mStart && t.date <= mEnd).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : ORDER[a.kind] - ORDER[b.kind])
  const planned = new Set(state.plan.map(p => p.plant))
  const shift = (n: number) => { const x = new Date(Y, M - 1 + n, 1); setMonth(fd(x).slice(0, 7)); setSel(null) }
  const togglePlant = (k: string) => {
    const ex = state.plan.find(p => p.plant === k)
    if (ex) { update(s => ({ ...s, plan: s.plan.filter(p => p !== ex) }), true); return }
    const date = nextWindow(k, today)
    const zone = state.zones.find(z => z.type === 'bed' || (z.type === 'box' && PLANTS[k].box))?.id || ''
    update(s => ({ ...s, plan: [...s.plan, { id: uid(), plant: k, date, zone }] }))
    setMonth(date.slice(0, 7)); setSel(null)
  }
  const nowPct = ((pd(today).getMonth() + pd(today).getDate() / 31) / 12) * 100
  const seg = (a: number, b: number, c: string, k: string) => <span key={k} className={c} style={{ left: (a - 1) / 12 * 100 + '%', width: (b - a) / 12 * 100 + '%' }} />
  return (
    <>
      <h2>Tervező naptár</h2>
      <h3>Zöldségek, fűszerek</h3>
      <p className="note">Jelöld ki, mit szeretnél vetni vagy ültetni. A dátum a legközelebbi ajánlott időpontra áll, átírható. A naptár ebből, a már elvetett növényeidből és a területeidből számolja a talajkezelési, tápanyag- és betakarítási teendőket.</p>
      <div className="pick mt">
        {Object.entries(PLANTS).map(([k, p]) => <button key={k} aria-pressed={planned.has(k)} onClick={() => togglePlant(k)}>{p.name}</button>)}
      </div>
      <h3 className="mt2">Gyümölcsfák, szőlő, bogyósok</h3>
      <p className="note">Kattints a fajra: felveszem a kertedbe, és a naptárban megjelenik a metszés, permetezés, trágyázás és szüret. A darabszámot és a korona méretét a Kertem fülön állíthatod.</p>
      <div className="pick mt">
        {(Object.entries(FRUITS) as [FruitKey, (typeof FRUITS)[FruitKey]][]).map(([k, f]) => {
          const has = state.zones.some(z => z.type === 'tree' && z.fruit === k)
          return <button key={k} aria-pressed={has} onClick={() => {
            if (has) { go('kert'); return }
            update(s => ({ ...s, zones: [...s.zones, { id: uid(), name: f.name, type: 'tree', area: 0, volume: 0, soilSrc: 'city', soil: 'loam', media: 'peat', lawn: 'disz', covered: false, sun: 'full', fruit: k, count: 1, canopy: 6, young: false }] }), true)
            notify(`${f.name} felvéve. A darabszámot a Kertem fülön állíthatod.`, true)
          }}>{f.name}</button>
        })}
      </div>
      <h3 className="mt2">Tervezett zöldségek</h3>
      {state.plan.length ? (
        <div className="scroll mt"><table className="stack">
          <thead><tr><th>Tervezett növény</th><th>Vetés / kiültetés</th><th>Hely</th><th></th></tr></thead>
          <tbody>
            {[...state.plan].sort((a, b) => a.date < b.date ? -1 : 1).map(p => {
              const q = PLANTS[p.plant], w = warnPlant(p)
              const setP = (patch: Partial<typeof p>) => update(s => ({ ...s, plan: s.plan.map(x => x.id === p.id ? { ...x, ...patch } : x) }))
              return <tr key={p.id}>
                <td><b>{q.name}</b><div className="note">{q.method === 'ültet' ? 'kiültetés' : 'vetés'}</div></td>
                <td><input type="date" aria-label={`${q.name} dátuma`} value={p.date} onChange={e => { if (e.target.value) { setP({ date: e.target.value }); setMonth(e.target.value.slice(0, 7)) } }} />{w && <div className="warn">{w}</div>}</td>
                <td><select aria-label={`${q.name} helye`} value={p.zone} onChange={e => setP({ zone: e.target.value })}>
                  <option value="">Hely később</option>
                  {state.zones.filter(z => z.type !== 'lawn').map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
                </select></td>
                <td><div className="row">
                  <button className="small" disabled={!p.zone} title={p.zone ? '' : 'Előbb válassz helyet'} onClick={() => {
                    update(s => ({ ...s, plantings: [...s.plantings, { id: uid(), zone: p.zone, plant: p.plant, date: p.date }], plan: s.plan.filter(x => x.id !== p.id) }), true)
                    notify(`${q.name} átkerült a kertedbe.`, true)
                  }}>{q.method === 'ültet' ? 'Kiültettem' : 'Elvetettem'}</button>
                  <button className="small ghost" onClick={() => update(s => ({ ...s, plan: s.plan.filter(x => x.id !== p.id) }), true)}>Törlés</button>
                </div></td>
              </tr>
            })}
          </tbody></table></div>
      ) : <p className="note">Még nincs tervezett növény. Kattints a fenti nevekre.</p>}

      <div className="row between mt2">
        <h2 className="m0">{Y}. {MONL[M - 1]}</h2>
        <div className="row">
          <button className="small ghost" onClick={() => shift(-1)} aria-label="Előző hónap">‹ Előző</button>
          <button className="small ghost" onClick={() => { setMonth(today.slice(0, 7)); setSel(null) }}>Ma</button>
          <button className="small ghost" onClick={() => shift(1)} aria-label="Következő hónap">Következő ›</button>
        </div>
      </div>
      <div className="pick mb">
        {(Object.keys(KINDS) as Kind[]).map(k => <button key={k} aria-pressed={!!state.calF[k]} style={state.calF[k] ? { background: KINDS[k][1], borderColor: KINDS[k][1], color: '#fff' } : undefined}
          onClick={() => update(s => ({ ...s, calF: { ...s.calF, [k]: !s.calF[k] } }))}>{KINDS[k][0]}</button>)}
      </div>
      <div className="mg">
        {['H', 'K', 'Sze', 'Cs', 'P', 'Szo', 'V'].map(d => <div key={d} className="dh">{d}</div>)}
        {cells.map(d => {
          const ev = by[d] || [], out = pd(d).getMonth() !== M - 1
          return <button key={d} className={'dc' + (out ? ' out' : '') + (d === sel ? ' sel' : '') + (d === today ? ' td' : '')} onClick={() => setSel(d === sel ? null : d)} aria-label={`${hu(d)}, ${ev.length} teendő`}>
            <span className="n">{pd(d).getDate()}</span>
            {ev.slice(0, 3).map(e => <span key={e.key} className="ev" style={{ background: KINDS[e.kind][1] }}>{e.text}</span>)}
            {ev.length > 3 && <span className="more">+{ev.length - 3} további</span>}
          </button>
        })}
      </div>
      <div className="row between mt2"><h3>{sel ? hu(sel) + ' teendői' : 'A hónap teendői'}</h3>{sel && <button className="small ghost" onClick={() => setSel(null)}>Egész hónap</button>}</div>
      <ul className="agenda">
        {list.map(t => <li key={t.key}><span className="note">{hu(t.date)}</span><span><i className="dot" style={{ background: KINDS[t.kind][1] }} />{t.text}</span></li>)}
        {!list.length && <li><span /><span className="note">Nincs teendő.</span></li>}
      </ul>
      {M === 5 && <p className="warn">Fagyosszentek: máj. 12–14. Fagyérzékeny palántát utána ültess ki.</p>}
      <details className="mt2"><summary><b>Éves áttekintés: vetési és betakarítási ablakok</b></summary>
        <p className="note">Közép-magyarországi időzítés. Hűvösebb tájon 1–2 héttel később, az Alföld déli részén korábban.</p>
        <div className="cal">
          <div /><div className="months">{MON.map(m => <span key={m}>{m}</span>)}</div>
          {Object.entries(PLANTS).map(([k, p]) => [
            <div key={k + 'l'} className="lab">{p.name}</div>,
            <div key={k + 't'} className="track">
              {p.pre && seg(p.pre[0], p.pre[1], 'pre', 'p')}
              {p.sow.map((s, i) => seg(s[0], s[1], 'sow', 's' + i))}
              {p.harvest.map((s, i) => seg(s[0], s[1], 'har', 'h' + i))}
              <span className="now" style={{ left: nowPct + '%' }} />
            </div>,
          ])}
        </div>
      </details>
    </>
  )
}
