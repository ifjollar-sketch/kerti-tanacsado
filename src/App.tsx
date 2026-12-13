import { useCallback, useEffect, useMemo, useState } from 'react'
import { useStore, sampleGarden, emptyState } from './store'
import { loadWeather, lookupSoil, normalDay, searchPlaces, type WxData } from './services'
import { todayStr } from './dates'
import type { Place } from './types'
import type { Wx } from './engine'
import { TodayView } from './views/Today'
import { GardenView } from './views/Garden'
import { LogView } from './views/Log'
import { WeatherView } from './views/Weather'
import { CalendarView } from './views/Calendar'
import { SOILS } from './data'
import type { Ctx } from './views/ctx'

const TABS = [['ma', 'Ma'], ['kert', 'Kertem'], ['naptar', 'Naptár'], ['naplo', 'Napló'], ['idojaras', 'Időjárás']] as const
type Tab = typeof TABS[number][0]
const tabFromHash = (): Tab => { const h = location.hash.slice(1); return (TABS.find(t => t[0] === h)?.[0] || 'ma') as Tab }

export default function App() {
  const store = useStore()
  const { state, update } = store
  const [tab, setTab] = useState<Tab>(tabFromHash)
  const [wx, setWx] = useState<WxData | null>(null)
  const [wxErr, setWxErr] = useState('')
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<{ msg: string; undo: boolean } | null>(null)
  const [onboard, setOnboard] = useState(store.isNew)
  const [draft, setDraft] = useState<Ctx['draft']>(null)
  const today = todayStr()

  useEffect(() => { const f = () => setTab(tabFromHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const go = (t: Tab) => { location.hash = t; setTab(t); scrollTo(0, 0) }

  const refresh = useCallback(async (force = false) => {
    setLoading(true); setWxErr('')
    try { setWx(await loadWeather(state.place, force)) } catch { setWxErr('Az élő időjárás most nem érhető el, a havi átlagokkal számolok.') }
    setLoading(false)
  }, [state.place])
  useEffect(() => { refresh() }, [refresh])

  const getWx: Wx = useMemo(() => (ds: string) => {
    const d = wx?.days[ds]; return d ? { ...d, live: true } : { ...normalDay(ds), live: false }
  }, [wx])

  const notify = (msg: string, undo = false) => { setToast({ msg, undo }); setTimeout(() => setToast(t => t?.msg === msg ? null : t), 6000) }

  const choosePlace = async (pl: Place) => {
    update(s => ({ ...s, place: pl }))
    const soil = await lookupSoil(pl)
    update(s => ({ ...s, citySoil: soil.soil, citySoilSrc: soil.src }))
  }

  const ctx: Ctx = { state, update, today, wx: getWx, notify, go, live: !!wx, loading, refresh, wxErr, draft, setDraft }

  return (
    <>
      <header className="band">
        <div className="wrap">
          <div className="top">
            <h1><Logo />Kerti tanácsadó</h1>
            <PlacePicker place={state.place} onPick={choosePlace} />
          </div>
          <p className="sub">
            {state.place.name} · talaj: {SOILS[state.citySoil].name.toLowerCase()}, {state.citySoilSrc} · {loading ? 'időjárás betöltése…' : wx ? 'élő időjárás: Open-Meteo' : 'átlagos időjárással számolok'}
          </p>
          <nav role="tablist">
            {TABS.map(([k, n]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => go(k)}>{n}</button>)}
          </nav>
        </div>
      </header>
      <main className="band"><div className="wrap">
        {wxErr && <div className="banner">{wxErr} <button className="small ghost" onClick={() => refresh(true)}>Újra</button></div>}
        {onboard && (
          <div className="banner">
            <span>Üdv! Keresd meg fent a településed, majd a Kertem fülön vedd fel az ágyásaidat, ládáidat, gyepedet. Vagy kezdd egy példakerttel.</span>
            <span className="row">
              <button className="small" onClick={() => { update(s => sampleGarden(s)); setOnboard(false); notify('Példakert betöltve.') }}>Példakert</button>
              <button className="small ghost" onClick={() => { setOnboard(false); go('kert') }}>Saját kert</button>
            </span>
          </div>
        )}
        {tab === 'ma' && <TodayView {...ctx} />}
        {tab === 'kert' && <GardenView {...ctx} />}
        {tab === 'naptar' && <CalendarView {...ctx} />}
        {tab === 'naplo' && <LogView key={JSON.stringify(draft)} {...ctx} onReset={() => { update(() => emptyState(), true); notify('Minden adat törölve.', true) }} />}
        {tab === 'idojaras' && <WeatherView {...ctx} />}
      </div></main>
      <footer className="band"><div className="wrap note">
        Időjárás: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a> (CC BY 4.0) · Talaj: <a href="https://soilgrids.org" target="_blank" rel="noopener">ISRIC SoilGrids</a> (CC BY 4.0) vagy térségi becslés · Számítás: FAO-56 vízmérleg. Tesztverzió ({__BUILD__}), az adatok csak ezen az eszközön tárolódnak.
      </div></footer>
      {toast && <div className="toast" role="status"><span>{toast.msg}</span>{toast.undo && <button onClick={() => { store.undo(); setToast(null) }}>Visszavonás</button>}</div>}
    </>
  )
}

function Logo() {
  return <svg width="38" height="38" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4C12 14 9 20 9 26a11 11 0 0 0 22 0c0-6-3-12-11-22z" fill="#5fb0f5" /><path d="M20 36V22c0-5 4-9 9-9-1 6-4 9-9 9" fill="none" stroke="#9fe0a8" strokeWidth="3" strokeLinecap="round" /></svg>
}

function PlacePicker({ place, onPick }: { place: Place; onPick: (p: Place) => void }) {
  const [q, setQ] = useState('')
  const [res, setRes] = useState<Place[]>([])
  const [err, setErr] = useState('')
  useEffect(() => {
    if (q.trim().length < 2) { setRes([]); return }
    const t = setTimeout(() => { searchPlaces(q).then(r => { setRes(r); setErr(r.length ? '' : 'Nincs találat') }).catch(() => setErr('A keresés most nem elérhető')) }, 300)
    return () => clearTimeout(t)
  }, [q])
  return (
    <div className="picker">
      <label htmlFor="placeq" className="sr">Település keresése</label>
      <input id="placeq" value={q} placeholder={`Település: ${place.name}`} onChange={e => setQ(e.target.value)} autoComplete="off" />
      {q.length >= 2 && (
        <ul className="results">
          {res.map(r => <li key={r.lat + ',' + r.lon}><button onClick={() => { onPick(r); setQ(''); setRes([]) }}>{r.name}<span>{r.admin}</span></button></li>)}
          {err && !res.length && <li className="note pad">{err}</li>}
        </ul>
      )}
    </div>
  )
}
