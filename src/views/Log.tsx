import { useState } from 'react'
import { hu, uid } from '../dates'
import { exportJson, importJson } from '../store'
import type { LogType } from '../types'
import type { Ctx } from './ctx'

const T: Record<LogType, string> = { rain: 'Eső (saját mérés)', water: 'Öntözés', feed: 'Tápanyag', soil: 'Talajkezelés', mow: 'Kaszálás', harvest: 'Betakarítás' }
const U: Partial<Record<LogType, string>> = { rain: ' mm', water: ' l' }

export function LogView({ state, update, today, notify, onReset }: Ctx & { onReset: () => void }) {
  const [type, setType] = useState<LogType>('rain')
  const [date, setDate] = useState(today)
  const [zone, setZone] = useState(state.zones[0]?.id || '')
  const [amount, setAmount] = useState('')
  const [io, setIo] = useState('')
  const [armed, setArmed] = useState(false)
  const rows = [...state.logs].sort((a, b) => a.date < b.date ? 1 : -1)
  return (
    <>
      <h2>Napló</h2>
      <p className="note">A saját esőmérő adata felülírja az időjárási modellt az adott napra. 1 mm eső = 1 liter/m².</p>
      <form className="form" onSubmit={e => {
        e.preventDefault()
        let a: string | number = amount.trim()
        if (type === 'rain' || type === 'water') { a = Number(a.replace(',', '.')); if (!(a >= 0)) return }
        update(s => ({ ...s, logs: [...s.logs, { id: uid(), date, type, zone: type === 'rain' ? undefined : zone, amount: a }] }))
        setAmount(''); notify('Rögzítve.')
      }}>
        <label>Dátum<input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
        <label>Esemény<select value={type} onChange={e => setType(e.target.value as LogType)}>{Object.entries(T).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        {type !== 'rain' && <label>Terület<select value={zone} onChange={e => setZone(e.target.value)}>{state.zones.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}</select></label>}
        <label>{type === 'rain' ? 'Csapadék (mm)' : type === 'water' ? 'Víz (liter)' : 'Megjegyzés'}<input value={amount} onChange={e => setAmount(e.target.value)} inputMode={type === 'rain' || type === 'water' ? 'decimal' : 'text'} /></label>
        <button type="submit">Rögzítés</button>
      </form>
      <div className="scroll mt"><table className="stack">
        <thead><tr><th>Dátum</th><th>Esemény</th><th>Terület</th><th>Részlet</th><th></th></tr></thead>
        <tbody>
          {rows.map(l => <tr key={l.id}><td>{hu(l.date)}</td><td>{T[l.type]}</td><td>{l.type === 'rain' ? 'minden terület' : state.zones.find(z => z.id === l.zone)?.name || ''}</td>
            <td>{l.note || (String(l.amount ?? '').startsWith('task:') ? '' : String(l.amount ?? '') + (U[l.type] || ''))}</td>
            <td><button className="small ghost" onClick={() => { update(s => ({ ...s, logs: s.logs.filter(x => x.id !== l.id) }), true); notify('Bejegyzés törölve.', true) }}>Törlés</button></td></tr>)}
          {!rows.length && <tr><td colSpan={5} className="note">Üres napló.</td></tr>}
        </tbody></table></div>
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
