import { useState } from 'react'
import { FERTS } from '../data'
import { hu, r1, uid } from '../dates'
import { npkOf, zoneArea } from '../engine'
import { exportJson, importJson } from '../store'
import type { LogType } from '../types'
import type { Ctx } from './ctx'

const T: Record<LogType, string> = { rain: 'Eső (saját mérés)', water: 'Öntözés', feed: 'Trágyázás, tápanyag', soil: 'Talajkezelés', mow: 'Kaszálás', harvest: 'Betakarítás' }
const U: Partial<Record<LogType, string>> = { rain: ' mm', water: ' l' }
const fmtG = (g: number) => g >= 1000 ? r1(g / 1000) + ' kg' : Math.round(g) + ' g'

export function LogView({ state, update, today, notify, onReset, draft, setDraft }: Ctx & { onReset: () => void }) {
  const [type, setType] = useState<LogType>(draft?.type || 'rain')
  const [date, setDate] = useState(today)
  const [zone, setZone] = useState(draft?.zone || state.zones[0]?.id || '')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [prod, setProd] = useState('npk151515')
  const [unit, setUnit] = useState<'g' | 'kg'>(FERTS.npk151515.unit)
  const [own, setOwn] = useState(['', '', ''])
  const [io, setIo] = useState('')
  const [armed, setArmed] = useState(false)
  const rows = [...state.logs].sort((a, b) => a.date < b.date ? 1 : -1)
  const z = state.zones.find(x => x.id === zone)
  const f = FERTS[prod]
  const npk: [number, number, number] = prod === 'egyeni' ? own.map(v => Number(v.replace(',', '.')) || 0) as [number, number, number] : [f.n, f.p, f.k]
  const grams = (Number(amount.replace(',', '.')) || 0) * (unit === 'kg' ? 1000 : 1)
  const prev = npkOf({ grams, npk })
  const per = z ? (z.type === 'tree' ? z.count : zoneArea(z)) : 1, perU = z?.type === 'tree' ? 'fa' : 'm²'
  return (
    <>
      <h2>Napló</h2>
      <p className="note">A saját esőmérő adata felülírja az időjárási modellt az adott napra (1 mm eső = 1 l/m²). A trágyáknál a hatóanyag-tartalomból kiszámolom, mennyi nitrogén, foszfor és kálium került a talajba.</p>
      <form className="form" onSubmit={e => {
        e.preventDefault()
        if (type === 'feed') {
          if (!(grams > 0) || !zone) return
          const name = prod === 'egyeni' ? `Egyéni NPK ${npk.join('-')}` : f.name
          update(s => ({ ...s, logs: [...s.logs, { id: uid(), date, type, zone, product: name, grams, npk, amount: grams, task: draft?.note, note: note.trim() || undefined }] }))
          setDraft(null)
        } else {
          let a: string | number = amount.trim()
          if (type === 'rain' || type === 'water') { a = Number(a.replace(',', '.')); if (!(a >= 0)) return }
          update(s => ({ ...s, logs: [...s.logs, { id: uid(), date, type, zone: type === 'rain' ? undefined : zone, amount: a }] }))
        }
        setAmount(''); setNote(''); notify('Rögzítve.')
      }}>
        <label>Dátum<input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
        <label>Esemény<select value={type} onChange={e => setType(e.target.value as LogType)}>{Object.entries(T).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        {type !== 'rain' && <label>Terület<select value={zone} onChange={e => setZone(e.target.value)}>{state.zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}</select></label>}
        {type === 'feed' ? <>
          <label>Trágya (N–P₂O₅–K₂O %)<select value={prod} onChange={e => { setProd(e.target.value); setUnit(FERTS[e.target.value].unit) }}>
            <optgroup label="Szerves">{Object.entries(FERTS).filter(([, x]) => x.organic).map(([k, x]) => <option key={k} value={k}>{x.name} ({x.n}-{x.p}-{x.k})</option>)}</optgroup>
            <optgroup label="Műtrágya">{Object.entries(FERTS).filter(([k, x]) => !x.organic && k !== 'egyeni').map(([k, x]) => <option key={k} value={k}>{x.name}</option>)}</optgroup>
            <option value="egyeni">Egyéni (saját NPK-értékkel)</option>
          </select></label>
          {prod === 'egyeni' && ['N %', 'P₂O₅ %', 'K₂O %'].map((l, i) => <label key={l}>{l}<input inputMode="decimal" value={own[i]} onChange={e => setOwn(o => o.map((v, j) => j === i ? e.target.value : v))} /></label>)}
          <label>Kijuttatott mennyiség<span className="row nowrap"><input inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} placeholder="pl. 200" />
            <select value={unit} onChange={e => setUnit(e.target.value as 'g' | 'kg')} aria-label="Mértékegység" className="unit"><option value="g">g</option><option value="kg">kg</option></select></span></label>
          <label>Megjegyzés<input value={note} onChange={e => setNote(e.target.value)} placeholder="pl. termék neve" /></label>
        </> : <label>{type === 'rain' ? 'Csapadék (mm)' : type === 'water' ? 'Víz (liter)' : 'Megjegyzés'}<input value={amount} onChange={e => setAmount(e.target.value)} inputMode={type === 'rain' || type === 'water' ? 'decimal' : 'text'} /></label>}
        <button type="submit">Rögzítés</button>
      </form>
      {type === 'feed' && grams > 0 && <p className="note">Ez {fmtG(prev[0])} N, {fmtG(prev[1])} P₂O₅ és {fmtG(prev[2])} K₂O{z && z.type !== 'box' ? `, vagyis ${r1(prev[0] / per)} g N / ${perU}` : ''}.</p>}
      <div className="scroll mt"><table className="stack">
        <thead><tr><th>Dátum</th><th>Esemény</th><th>Terület</th><th>Részlet</th><th></th></tr></thead>
        <tbody>
          {rows.map(l => {
            const v = npkOf(l)
            const detail = l.type === 'feed' && l.grams ? `${l.product}, ${fmtG(l.grams)} → N ${fmtG(v[0])}, P₂O₅ ${fmtG(v[1])}, K₂O ${fmtG(v[2])}${l.note ? ' · ' + l.note : ''}`
              : l.note || (String(l.amount ?? '').startsWith('task:') ? '' : String(l.amount ?? '') + (U[l.type] || ''))
            return <tr key={l.id}><td>{hu(l.date)}</td><td>{T[l.type]}</td><td>{l.type === 'rain' ? 'minden terület' : state.zones.find(z => z.id === l.zone)?.name || ''}</td>
              <td>{detail}</td>
              <td><button className="small ghost" onClick={() => { update(s => ({ ...s, logs: s.logs.filter(x => x.id !== l.id) }), true); notify('Bejegyzés törölve.', true) }}>Törlés</button></td></tr>
          })}
          {!rows.length && <tr><td colSpan={5} className="note">Üres napló.</td></tr>}
        </tbody></table></div>
      <p className="note">A hatóanyag-tartalom szerves trágyáknál közelítő átlag, a tényleges érték a trágya érettségétől és tárolásától függ. Műtrágyánál a zsák címkéjén lévő értéket használd, ha eltér.</p>
      <details className="mt2"><summary><b>Adatok mentése, áthozása másik eszközre</b></summary>
        <p className="note">A tesztverzió a böngészőben tárol. Másik eszközre a mentett szöveggel viheted át.</p>
        <div className="row">
          <button className="small ghost" onClick={async () => { const t = exportJson(state); setIo(t); try { await navigator.clipboard.writeText(t); notify('Vágólapra másolva.') } catch { notify('Jelöld ki és másold ki a szöveget.') } }}>Mentés vágólapra</button>
          <button className="small ghost" onClick={() => { const s = importJson(io); if (s) { update(() => s, true); notify('Adatok betöltve.', true) } else notify('Nem érvényes mentés.') }}>Betöltés a mezőből</button>
          <button className="small ghost danger" onClick={() => { if (!armed) { setArmed(true); return } setArmed(false); onReset() }}>{armed ? 'Biztosan? Kattints újra' : 'Minden adat törlése'}</button>
        </div>
        <textarea value={io} onChange={e => setIo(e.target.value)} placeholder="Ide illeszd be a mentett adatot" />
      </details>
    </>
  )
}
