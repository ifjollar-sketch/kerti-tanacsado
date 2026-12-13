import { FRUITS, LAWN, MEDIA, SOILS } from '../data'
import { NutrientBars } from './Nutrients'
import { hu, r1, uid, diff } from '../dates'
import { advise, KINDS, simulate, sowNow, upcoming, zoneSoil } from '../engine'
import type { Zone, State } from '../types'
import type { Ctx } from './ctx'
import { PLANTS } from '../data'

export function zoneSub(z: Zone, s: State) {
  if (z.type === 'tree') return `${z.count} db ${FRUITS[z.fruit].name.toLowerCase()}, ${z.young ? 'fiatal' : 'termő'}, korona ${z.canopy} m²/db, ${SOILS[zoneSoil(z, s)].name.toLowerCase()}`
  if (z.type === 'box') return `Láda, ${z.volume} l, ${MEDIA[z.media].name.toLowerCase()}${z.covered ? ', fedett' : ''}`
  return `${z.type === 'lawn' ? 'Gyep' : 'Ágyás'}, ${z.area} m², ${SOILS[zoneSoil(z, s)].name.toLowerCase()}${z.soilSrc === 'city' ? ' (településből becsült)' : ''}`
}

export function TodayView({ state, update, today, wx, notify, go, setDraft }: Ctx) {
  const w = wx(today)
  const tasks = upcoming(state, today)
  const sow = sowNow(today)
  const doTask = (key: string, kind: string, text: string, zone?: string) => {
    const type = kind === 'feed' ? 'feed' : kind === 'lawn' && text.endsWith('kaszálás') ? 'mow' : kind === 'harv' ? 'harvest' : 'soil'
    update(s => ({ ...s, logs: [...s.logs, { id: uid(), date: today, type, zone, amount: 'task:' + key, task: 'task:' + key, note: text }] }), true)
    notify('Kész, rögzítve a naplóban.', true)
  }
  return (
    <>
      <h2>{hu(today)} – mit kér ma a kert?</h2>
      <p className="note">Ma {w.tx} °C / {w.tn} °C, csapadék {r1(w.p)} mm, párolgás (ET0) {r1(w.et0)} mm{w.live ? '' : ' (átlagos érték)'}</p>
      {!state.zones.length && <div className="card">Még nincs ágyásod, ládád vagy gyeped. <button className="small" onClick={() => go('kert')}>Felveszem</button></div>}
      <div className="grid">
        {state.zones.map(z => {
          const sm = simulate(z, state, today, wx), a = advise(z, sm, w)
          const moist = Math.max(0, 100 * (1 - sm.Dr / sm.TAW)), thr = 100 * (1 - sm.RAW / sm.TAW)
          const plants = z.type === 'lawn' ? LAWN[z.lawn].name : z.type === 'tree' ? FRUITS[z.fruit].name : sm.active.map(x => `${PLANTS[x.pl.plant].name} (${x.stage})`).join(', ') || 'nincs aktív növény'
          return (
            <article className="card" key={z.id}>
              <div className="row between"><h3>{z.name}</h3><span className="chip">{z.type === 'box' ? 'Balkonláda' : z.type === 'lawn' ? 'Gyep' : z.type === 'tree' ? 'Gyümölcs' : 'Veteményes'}</span></div>
              <div className="note">{zoneSub(z, state)}</div>
              <div className={'big ' + a.tone}>{a.big}</div>
              <div>{a.text}</div>
              <div className="gauge" role="img" aria-label={`Talajnedvesség ${Math.round(moist)}%`}><i style={{ width: moist + '%' }} /><b style={{ left: thr + '%' }} /></div>
              <div className="note">Talajnedvesség {Math.round(moist)}%. A piros jel alatt öntözni kell.</div>
              <div className="stats">
                <span>Hiány <b>{r1(sm.Dr)} mm</b></span><span>Tároló <b>{Math.round(sm.TAW)} mm</b></span>
                <span>Párolgás ma <b>{r1(sm.etc)} mm</b></span><span>Eső 7 nap <b>{r1(sm.rain7)} mm</b></span>
              </div>
              <div className="note">{plants}</div>
              <div className="mb"><NutrientBars z={z} s={state} year={Number(today.slice(0, 4))} compact /></div>
              <div className="row">
                {a.liters ? <button className="water" onClick={() => { update(s => ({ ...s, logs: [...s.logs, { id: uid(), date: today, type: 'water', zone: z.id, amount: r1(a.liters!) }] }), true); notify(`Öntözés rögzítve: ${r1(a.liters!)} l.`, true) }}>Megöntöztem ({a.liters < 10 ? r1(a.liters) : Math.round(a.liters)} l)</button> : null}
                <WaterOther z={z} {...{ update, today, notify }} />
              </div>
            </article>
          )
        })}
      </div>
      <div className="two">
        <section>
          <h2>Teendők</h2>
          <ul className="todo">
            {tasks.map(t => {
              const late = t.date < today && t.kind !== 'harv'
              const d = diff(today, t.date)
              return (
                <li key={t.key} className={late ? 'late' : ''}>
                  <span><i className="dot" style={{ background: KINDS[t.kind][1] }} />{t.text}
                    <span className="note"> · {late ? 'esedékes volt: ' + hu(t.date) : d === 0 ? 'ma' : t.date < today ? hu(t.date) + ' óta' : hu(t.date)}</span></span>
                  <span className="row">{t.kind === 'feed' && <button className="small ghost" onClick={() => { setDraft({ type: 'feed', zone: t.zone, note: 'task:' + t.key }); go('naplo') }}>Rögzítem szerrel</button>}<button className="small ghost" onClick={() => doTask(t.key, t.kind, t.text, t.zone)}>Kész</button></span>
                </li>
              )
            })}
            {!tasks.length && <li>Nincs teendő a következő 10 napban. A Naptár fülön tervezheted a következő szezont.</li>}
          </ul>
        </section>
        <section>
          <h2>Most vethető, ültethető</h2>
          <p>{sow.length ? sow.join(', ') : 'Most nincs szabadföldi vetés. Tervezd a következő szezont a Naptár fülön.'}</p>
          {today.slice(5, 7) === '05' && today < today.slice(0, 4) + '-05-15' && <p className="warn">Fagyosszentek (máj. 12–14.) előtt a fagyérzékeny palántákat még ne ültesd ki.</p>}
          {w.tn <= 2 && today.slice(5, 7) >= '03' && today.slice(5, 7) <= '05' && <p className="warn">Ma éjjel {w.tn} °C várható: takard le a palántákat.</p>}
        </section>
      </div>
    </>
  )
}

function WaterOther({ z, update, today, notify }: { z: Zone } & Pick<Ctx, 'update' | 'today' | 'notify'>) {
  return (
    <form className="row" onSubmit={e => {
      e.preventDefault()
      const v = Number(String(new FormData(e.currentTarget).get('l')).replace(',', '.'))
      if (!(v > 0)) return
      update(s => ({ ...s, logs: [...s.logs, { id: uid(), date: today, type: 'water', zone: z.id, amount: v }] }), true)
      notify(`Öntözés rögzítve: ${v} l.`, true); e.currentTarget.reset()
    }}>
      <label className="sr" htmlFor={'wl' + z.id}>Öntözött liter</label>
      <input id={'wl' + z.id} name="l" inputMode="decimal" placeholder="más mennyiség, l" className="narrow" />
      <button className="small ghost" type="submit">Rögzít</button>
    </form>
  )
}
