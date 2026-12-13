import { useState } from 'react'
import { FEED_NAME, FRUITS, LAWN, MEDIA, PLANTS, SOILS, type FruitKey, type LawnKey, type MediaKey, type SoilKey } from '../data'
import { add, hu, uid } from '../dates'
import { warnPlant } from '../engine'
import { NutrientBars } from './Nutrients'
import { zoneSub } from './Today'

const OPEN_KEY = 'kt-open-zones'
const loadOpen = (): string[] => { try { return JSON.parse(localStorage.getItem(OPEN_KEY) || '[]') } catch { return [] } }
import type { Zone, ZoneType } from '../types'
import type { Ctx } from './ctx'

const newZone = (type: ZoneType, name: string): Zone => ({
  id: uid(), name, type, area: type === 'lawn' ? 50 : 4, volume: 18, soilSrc: type === 'box' ? 'manual' : 'city',
  soil: 'loam', media: 'peat', lawn: 'disz', covered: false, sun: 'full', fruit: 'alma', count: 1, canopy: 6, young: true,
})

export function GardenView({ state, update, today, notify }: Ctx) {
  const [name, setName] = useState('')
  const [type, setType] = useState<ZoneType>('bed')
  const [open, setOpenRaw] = useState<string[]>(loadOpen)
  const setOpen = (v: string[]) => { setOpenRaw(v); try { localStorage.setItem(OPEN_KEY, JSON.stringify(v)) } catch { /* nincs tár */ } }
  const toggle = (id: string) => setOpen(open.includes(id) ? open.filter(x => x !== id) : [...open, id])
  const setZ = (id: string, patch: Partial<Zone>) => update(s => ({ ...s, zones: s.zones.map(z => z.id === id ? { ...z, ...patch } : z) }))
  return (
    <>
      <h2>Kertem</h2>
      <p className="note">A településből becsült talaj csak kiindulópont. Marokpróba nedves földdel: {Object.values(SOILS).map(s => `${s.name.toLowerCase()}: ${s.test}`).join('; ')}.</p>
      <form className="form" onSubmit={e => {
        e.preventDefault()
        const nz = newZone(type, name.trim() || { bed: 'Új ágyás', box: 'Új láda', lawn: 'Gyep', tree: 'Gyümölcsfa' }[type])
        update(s => ({ ...s, zones: [...s.zones, nz] })); setOpen([...open, nz.id])
        setName('')
      }}>
        <label>Új terület neve<input value={name} onChange={e => setName(e.target.value)} placeholder="pl. Paradicsomágyás" /></label>
        <label>Típus<select value={type} onChange={e => setType(e.target.value as ZoneType)}>
          <option value="bed">Veteményes ágyás</option><option value="box">Balkonláda / cserép</option><option value="lawn">Gyep</option><option value="tree">Gyümölcsfa (alma, barack, szilva…), szőlő, bogyós</option>
        </select></label>
        <button type="submit">Hozzáadás</button>
      </form>
      {state.zones.length > 1 && <div className="row mt2">
        <button className="small ghost" onClick={() => setOpen(state.zones.map(z => z.id))}>Mind kinyitva</button>
        <button className="small ghost" onClick={() => setOpen([])}>Mind becsukva</button>
      </div>}
      {state.zones.map(z => {
        const pls = state.plantings.filter(p => p.zone === z.id).sort((a, b) => a.date < b.date ? -1 : 1)
        return (
          <section className="zone" key={z.id}>
            <button className="zhead" aria-expanded={open.includes(z.id)} onClick={() => toggle(z.id)}>
              <span className="caret" aria-hidden="true">{open.includes(z.id) ? '▾' : '▸'}</span>
              <span><b>{z.name}</b><span className="note"> · {zoneSub(z, state)}{(z.type === 'bed' || z.type === 'box') ? ` · ${pls.length} növény` : ''}</span></span>
            </button>
            {open.includes(z.id) && <div className="zbody">
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="small ghost" onClick={() => { update(s => ({ ...s, zones: s.zones.filter(x => x.id !== z.id), plantings: s.plantings.filter(p => p.zone !== z.id) }), true); notify('Terület törölve.', true) }}>Terület törlése</button></div>
            <div className="form mt">
              <label>Név<input defaultValue={z.name} onBlur={e => e.target.value.trim() && setZ(z.id, { name: e.target.value.trim() })} /></label>
              {z.type === 'box' ? <>
                <label>Föld a ládában<select value={z.media} onChange={e => setZ(z.id, { media: e.target.value as MediaKey })}>
                  {Object.entries(MEDIA).map(([k, m]) => <option key={k} value={k}>{m.name} ({Math.round(m.avail * 100)}% víz)</option>)}</select></label>
                <label>Földmennyiség (liter)<input type="number" min={1} defaultValue={z.volume} onBlur={e => +e.target.value > 0 && setZ(z.id, { volume: +e.target.value })} /></label>
              </> : <>
                {z.type !== 'tree' && <label>Terület (m²)<input type="number" min={0.1} step={0.1} defaultValue={z.area} onBlur={e => +e.target.value > 0 && setZ(z.id, { area: +e.target.value })} /></label>}
                <label>Talaj<select value={z.soilSrc === 'city' ? 'city' : z.soil} onChange={e => e.target.value === 'city' ? setZ(z.id, { soilSrc: 'city' }) : setZ(z.id, { soilSrc: 'manual', soil: e.target.value as SoilKey })}>
                  <option value="city">Településből becsülve ({SOILS[state.citySoil].name.toLowerCase()})</option>
                  {Object.entries(SOILS).map(([k, s]) => <option key={k} value={k}>{s.name} ({s.taw} mm/m)</option>)}</select></label>
                {z.type === 'tree' && <>
                  <label>Faj<select value={z.fruit} onChange={e => setZ(z.id, { fruit: e.target.value as FruitKey })}>
                    {Object.entries(FRUITS).map(([k, f]) => <option key={k} value={k}>{f.name}</option>)}</select></label>
                  <label>Darabszám<input type="number" min={1} defaultValue={z.count} onBlur={e => +e.target.value > 0 && setZ(z.id, { count: Math.round(+e.target.value) })} /></label>
                  <label>Lombkorona (m²/db)<input type="number" min={0.5} step={0.5} defaultValue={z.canopy} onBlur={e => +e.target.value > 0 && setZ(z.id, { canopy: +e.target.value })} /></label>
                  <label className="check"><input type="checkbox" checked={z.young} onChange={e => setZ(z.id, { young: e.target.checked })} /> Fiatal (1–3 éves)</label>
                </>}
                {z.type === 'lawn' && <label>Fűtípus<select value={z.lawn} onChange={e => setZ(z.id, { lawn: e.target.value as LawnKey })}>
                  {Object.entries(LAWN).map(([k, l]) => <option key={k} value={k}>{l.name}</option>)}</select></label>}
              </>}
              <label>Napfény<select value={z.sun} onChange={e => setZ(z.id, { sun: e.target.value as Zone['sun'] })}>
                <option value="full">Egész nap napos</option><option value="part">Félárnyék</option></select></label>
              <label className="check"><input type="checkbox" checked={z.covered} onChange={e => setZ(z.id, { covered: e.target.checked })} /> Fedett, az eső nem éri</label>
            </div>
            <NutrientBars z={z} s={state} year={Number(today.slice(0, 4))} />
            {(z.type === 'bed' || z.type === 'box') && <>
              <div className="scroll mt"><table className="stack">
                <thead><tr><th>Növény</th><th>Vetés / ültetés</th><th>Várható szedés</th><th>Tápigény</th><th></th></tr></thead>
                <tbody>
                  {pls.map(p => {
                    const q = PLANTS[p.plant], w = warnPlant(p)
                    return <tr key={p.id}><td>{q.name}</td><td>{hu(p.date)} <span className="note">{q.method}</span>{w && <div className="warn">{w}</div>}</td>
                      <td>{hu(add(p.date, q.days))}{q.continuous ? ' – okt.' : ''}</td><td>{FEED_NAME[q.feed]}</td>
                      <td><button className="small ghost" onClick={() => { update(s => ({ ...s, plantings: s.plantings.filter(x => x.id !== p.id) }), true); notify('Növény törölve.', true) }}>Törlés</button></td></tr>
                  })}
                  {!pls.length && <tr><td colSpan={5} className="note">Még nincs növény. Ide a már elvetett növények kerülnek; a tervezetteket a Naptár fülön veheted fel.</td></tr>}
                </tbody></table></div>
              <AddPlant zoneId={z.id} box={z.type === 'box'} today={today} onAdd={(plant, date) => update(s => ({ ...s, plantings: [...s.plantings, { id: uid(), zone: z.id, plant, date }] }))} />
            </>}
            </div>}
          </section>
        )
      })}
    </>
  )
}

function AddPlant({ zoneId, box, today, onAdd }: { zoneId: string; box: boolean; today: string; onAdd: (p: string, d: string) => void }) {
  const opts = Object.entries(PLANTS).filter(([, p]) => !box || p.box)
  const [plant, setPlant] = useState(opts[0][0])
  const [date, setDate] = useState(today)
  return (
    <form className="form mt" onSubmit={e => { e.preventDefault(); if (date) onAdd(plant, date) }}>
      <label htmlFor={'np' + zoneId}>Elvetett / ültetett növény<select id={'np' + zoneId} value={plant} onChange={e => setPlant(e.target.value)}>{opts.map(([k, p]) => <option key={k} value={k}>{p.name}</option>)}</select></label>
      <label>Dátum<input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
      <button type="submit">Hozzáadás</button>
    </form>
  )
}
