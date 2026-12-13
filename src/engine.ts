// Számítómotor: FAO-56 egyszerűsített napi vízmérleg, tápanyag-, talajkezelési és naptári szabályok.
import { FEED, FRUITS, FRUIT_COMMON, FRUIT_GROUP_TASKS, FRUIT_TRUNK, LAWN, MEDIA, PLANTS, SOILS, TARGET, TREE_TARGET, type Plant, type SoilKey } from './data'
import { add, diff, m2d, pd } from './dates'
import type { DayWx, PlanItem, Planting, State, Zone } from './types'

export type Wx = (ds: string) => DayWx & { live: boolean }

export function kcOf(pl: { plant: string; date: string }, ds: string) {
  const p = PLANTS[pl.plant]; if (!p) return null
  const age = diff(pl.date, ds), L = p.days
  if (age < 0) return null
  const end = p.continuous ? Math.max(L + 40, diff(pl.date, pd(ds).getFullYear() + '-10-15')) : L + 14
  if (age > end) return null
  const [ki, km, ke] = p.kc, a = L * 0.2, b = L * 0.5, c = L * 0.85
  let kc: number
  if (age < a) kc = ki
  else if (age < b) kc = ki + (km - ki) * (age - a) / (b - a)
  else if (age < (p.continuous ? end : c)) kc = km
  else kc = km + (ke - km) * Math.min(1, (age - c) / (L * 0.15 + 14))
  const stage = age < a ? 'kezdeti' : age < b ? 'fejlődő' : (age < c || p.continuous) ? 'termő' : 'érés'
  return { kc, zr: p.root * Math.min(1, 0.35 + age / L), p: p.p, stage }
}

export const zoneArea = (z: Zone) => z.type === 'box' ? Math.max(0.03, (z.volume || 18) / 180) : z.type === 'tree' ? Math.max(0.5, (z.count || 1) * (z.canopy || 6)) : Math.max(0.1, Number(z.area) || 1)
export const zoneSoil = (z: Zone, s: State): SoilKey => z.soilSrc === 'city' ? s.citySoil : z.soil

function zoneParams(z: Zone, s: State, ds: string) {
  if (z.type === 'tree') { const m = pd(ds).getMonth(), f = FRUITS[z.fruit], grow = m >= 3 && m <= 8; return { kc: grow ? f.kc : 0.4, zr: f.group === 'bush' ? 0.5 : z.young ? 0.6 : 1.2, pp: 0.5, active: [] as { pl: Planting; stage: string }[] } }
  if (z.type === 'lawn') { const m = pd(ds).getMonth(); return { kc: m >= 3 && m <= 9 ? LAWN[z.lawn].kc : 0.5, zr: 0.25, pp: 0.4, active: [] as { pl: Planting; stage: string }[] } }
  const act = s.plantings.filter(p => p.zone === z.id).map(pl => ({ pl, k: kcOf(pl, ds) })).filter(x => x.k)
  if (!act.length) return { kc: z.type === 'box' ? 0.2 : 0.3, zr: 0.3, pp: 0.5, active: [] }
  return {
    kc: Math.max(...act.map(x => x.k!.kc)), zr: Math.max(0.3, ...act.map(x => x.k!.zr)), pp: Math.min(...act.map(x => x.k!.p)),
    active: act.map(x => ({ pl: x.pl, stage: x.k!.stage })),
  }
}

export interface Sim { Dr: number; TAW: number; RAW: number; etc: number; area: number; rain7: number; soon: number; active: { pl: Planting; stage: string }[]; live: boolean }

export function simulate(z: Zone, s: State, to: string, wx: Wx): Sim {
  const area = zoneArea(z)
  const sunF = z.type === 'box' ? (z.sun === 'full' ? 1.3 : 1) : (z.sun === 'part' ? 0.85 : 1)
  const first = s.plantings.filter(p => p.zone === z.id).map(p => p.date).sort()[0]
  let start = add(to, -60); if (first && first > start) start = first
  let Dr = 0, TAW = 0, RAW = 0, etc = 0, par = zoneParams(z, s, to), live = true
  const rains: number[] = []
  for (let d = start; d <= to; d = add(d, 1)) {
    par = zoneParams(z, s, d)
    TAW = z.type === 'box' ? (z.volume || 18) * MEDIA[z.media].avail / area : SOILS[zoneSoil(z, s)].taw * par.zr
    RAW = (z.type === 'box' ? 0.5 : par.pp) * TAW
    const w = wx(d); live = live && w.live
    const own = s.logs.filter(l => l.type === 'rain' && l.date === d)
    const P = z.covered ? 0 : own.length ? own.reduce((a, l) => a + Number(l.amount || 0), 0) : w.p
    const Pe = z.type === 'box' ? P * 0.9 : (P < 2 ? 0 : P * 0.8)
    const I = s.logs.filter(l => l.type === 'water' && l.zone === z.id && l.date === d).reduce((a, l) => a + Number(l.amount || 0), 0) / area
    etc = par.kc * w.et0 * sunF
    Dr = Math.min(TAW, Math.max(0, Dr - Pe - I + etc))
    rains.push(P)
  }
  let soon = 0; for (let i = 1; i <= 2; i++) soon += z.covered ? 0 : wx(add(to, i)).p
  return { Dr, TAW, RAW, etc, area, rain7: rains.slice(-7).reduce((a, b) => a + b, 0), soon, active: par.active, live }
}

export interface Advice { tone: 'ok' | 'go' | 'zz'; big: string; text: string; liters?: number }

export function advise(z: Zone, sm: Sim, today: DayWx): Advice {
  const r1 = (x: number) => Math.round(x * 10) / 10
  if (today.tx < 8 && z.type !== 'box') return { tone: 'zz', big: 'Téli nyugalom', text: 'Hideg időben a szabadföldi öntözés szünetel.' }
  if (z.type === 'bed' && !sm.active.length) return { tone: 'zz', big: 'Nincs növény', text: 'Ebben az ágyásban most nincs aktív ültetés.' }
  const need = sm.Dr >= sm.RAW
  const days = sm.etc > 0 ? Math.max(0, (sm.RAW - sm.Dr) / sm.etc) : 9
  if (need && sm.soon >= 5) return { tone: 'ok', big: 'Várj az esővel', text: `Kb. ${r1(sm.soon)} mm eső várható 2 napon belül, az öntözés halasztható.` }
  if (need) {
    if (z.type === 'lawn') { const mm = Math.max(15, Math.min(25, sm.Dr)); return { tone: 'go', big: `Öntözz ${Math.round(mm)} mm-t`, text: `Ez ${Math.round(mm * sm.area)} liter a ${sm.area} m² gyepre, kora reggel, egyszerre bőven.`, liters: mm * sm.area } }
    if (z.type === 'box') { const L = sm.Dr * sm.area; return { tone: 'go', big: `Öntözz ~${r1(L)} litert`, text: `A láda földje ${Math.round(sm.Dr / sm.TAW * 100)}%-ban kiszáradt. Lassan öntözd, amíg alul ki nem folyik.`, liters: L } }
    if (z.type === 'tree') { const mm = Math.min(sm.Dr, z.young ? 25 : 40), per = mm * (z.canopy || 6); return { tone: 'go', big: `Öntözz ~${Math.round(per)} l-t fánként`, text: `${z.count} db, összesen kb. ${Math.round(per * z.count)} liter, lassan a fatányérba, hogy beszivárogjon.${z.young ? ' Fiatal fánál ez különösen fontos.' : ''}`, liters: per * z.count } }
    const mm = Math.min(sm.Dr, 30), L = mm * sm.area
    return { tone: 'go', big: `Öntözz ~${Math.round(L)} litert`, text: `Ez ${r1(mm)} l/m² a ${sm.area} m² ágyásra, a tövekhez.` + (sm.Dr > 30 ? ` A hiány nagyobb (${Math.round(sm.Dr)} mm), holnap ismételd.` : ''), liters: L }
  }
  return { tone: 'ok', big: 'Ma nem kell', text: `A talajban kb. ${days >= 7 ? 'egy hétre' : Math.max(1, Math.round(days)) + ' napra'} elég víz van.` }
}

// ---------- Naptár és teendők ----------
export type Kind = 'pre' | 'soil' | 'sow' | 'feed' | 'harv' | 'lawn' | 'tree'
export const KINDS: Record<Kind, [string, string]> = {
  pre: ['Előnevelés', 'var(--k-pre)'], soil: ['Talajkezelés', 'var(--k-soil)'], sow: ['Vetés, ültetés', 'var(--k-sow)'],
  feed: ['Tápanyag', 'var(--k-feed)'], harv: ['Betakarítás', 'var(--k-harv)'], lawn: ['Gyep', 'var(--k-lawn)'], tree: ['Fakezelés', 'var(--k-tree)'],
}
export interface Task { date: string; kind: Kind; text: string; zone?: string; key: string }

export function nextWindow(k: string, from: string) {
  const q = PLANTS[k], y = Number(from.slice(0, 4))
  for (const yy of [y, y + 1]) for (const w of q.sow) { const a = m2d(yy, w[0]), b = m2d(yy, w[1]); if (b >= from) return a > from ? a : from }
  return m2d(y + 1, q.sow[0][0])
}

function feedDates(q: Plant, start: string, box: boolean) {
  const iv = FEED[q.feed][box ? 1 : 0]; if (!iv) return []
  const h = add(start, q.days)
  const end = q.continuous ? start.slice(0, 4) + '-10-01' : (q.leafy ? add(h, -28) : h)
  const out: string[] = []
  for (let d = add(start, box ? 14 : 21); d <= end; d = add(d, iv)) out.push(d)
  return out
}

export function warnPlant(p: { plant: string; date: string }) {
  const q = PLANTS[p.plant], d = pd(p.date), m = d.getMonth() + 1 + d.getDate() / 31
  if (q.frost && (d.getMonth() < 4 || (d.getMonth() === 4 && d.getDate() < 12))) return 'Fagyosszentek előtt, fagyveszély.'
  if (!q.sow.some(([a, b]) => m >= a - 0.3 && m <= b + 0.3)) return 'Az ajánlott vetési időn kívül esik.'
  return ''
}

/** Minden naptári teendő a megadott évek körül */
export function calendarTasks(s: State, year: number): Task[] {
  const T: Task[] = []
  const push = (date: string, kind: Kind, text: string, zone?: string) => T.push({ date, kind, text, zone, key: kind + date + text })
  const one = (pl: PlanItem | Planting, planned: boolean) => {
    const q = PLANTS[pl.plant]; if (!q) return
    const z = s.zones.find(z => z.id === pl.zone), box = z?.type === 'box', nm = q.name, y = Number(pl.date.slice(0, 4)), zn = z ? ` (${z.name})` : ''
    const h = add(pl.date, q.days)
    if (planned) {
      if (q.pre) { const pr = m2d(y, q.pre[0]); if (pr < pl.date) push(pr, 'pre', `${nm}: előnevelés indul beltérben`) }
      push(add(pl.date, -10), 'soil', nm + ': ' + (box ? 'láda előkészítése: friss föld, lassan oldódó alaptrágya'
        : 'talaj-előkészítés, alaptrágya: ' + { h: '3–4 kg/m² érett marhatrágya vagy 3–5 l/m² komposzt, vagy 40–60 g/m² NPK 15-15-15', m: '2–3 l/m² komposzt vagy 25–35 g/m² NPK 15-15-15', l: 'nitrogén nem kell, legfeljebb 20–30 g/m² NPK 10-10-20 vagy kevés fahamu' }[q.feed]) + zn, pl.zone)
      push(pl.date, 'sow', `${nm}: ${q.method === 'ültet' ? 'kiültetés' : 'vetés'}${zn}`, pl.zone)
      const mm = pd(pl.date).getMonth() + 1 + pd(pl.date).getDate() / 31, w2 = q.sow.find(w => w[0] > mm + 1)
      if (w2) push(m2d(y, w2[0]), 'sow', `${nm}: újabb vetés lehetséges`)
    }
    if (q.frost && !box) push(add(pl.date, 21), 'soil', `${nm}: mulcsozás (szalma vagy fűnyesedék, kb. 5 cm), sorközkapálás${zn}`, pl.zone)
    else if (!box && q.days >= 60) push(add(pl.date, 30), 'soil', `${nm}: sorközkapálás, gyomlálás${zn}`, pl.zone)
    for (const f of feedDates(q, pl.date, box)) push(f, 'feed', nm + ': ' + (box ? 'folyékony tápoldat' + (f >= h && q.continuous ? ', káliumos' : '')
      : f >= add(h, -14) && q.continuous ? 'káliumos fejtrágya, kb. 4 g K₂O/m² (pl. 20 g/m² NPK 10-10-20 vagy 8 g/m² kálium-szulfát)' : q.feed === 'h' ? 'nitrogénes fejtrágya, kb. 3 g N/m² (pl. 20 g/m² NPK 15-15-15, 11 g/m² pétisó vagy 150 g/m² marhatrágya-granulátum)' : 'fél adag fejtrágya, kb. 1,5 g N/m² (pl. 10 g/m² NPK 15-15-15)') + zn, pl.zone)
    push(h, 'harv', `${nm}: ${q.continuous ? 'szedés kezdete, okt. közepéig folyamatos' : 'betakarítás'}${zn}`, pl.zone)
    if (!q.continuous && !q.leafy) push(add(h, 14), 'harv', `${nm}: betakarítás vége${zn}`, pl.zone)
  }
  s.plan.forEach(p => one(p, true))
  s.plantings.forEach(p => one(p, false))
  for (const y of [year - 1, year, year + 1]) {
    for (const z of s.zones) {
      const n = z.name
      if (z.type === 'bed') ([
        [`${y}-02-15`, 'soil', `${n}: talajvizsgálat (pH, P, K, humusz), 3–4 évente`],
        [`${y}-03-10`, 'soil', `${n}: tavaszi előkészítés, a téli takarás bedolgozása, gereblyézés`],
        [`${y}-09-10`, 'soil', `${n}: zöldtrágya vetése a lekerült helyre (mustár, facélia)`],
        [`${y}-10-20`, 'soil', `${n}: őszi ásás, 3–4 kg/m² érett istállótrágya vagy 30–50 g/m² foszfor–kálium műtrágya; meszezés, ha a pH 6 alatt van`],
        [`${y}-11-15`, 'soil', `${n}: téli takarás (lomb, szalma) a talaj védelmére`],
      ] as [string, Kind, string][]).forEach(([d, k, t]) => push(d, k, t, z.id))
      if (z.type === 'box') ([
        [`${y}-03-25`, 'soil', `${n}: föld frissítése (felső harmad csere), lassan oldódó trágya`],
        [`${y}-11-01`, 'soil', `${n}: növénymaradvány eltávolítása, a föld letakarása télre`],
      ] as [string, Kind, string][]).forEach(([d, k, t]) => push(d, k, t, z.id))
      if (z.type === 'tree') {
        const f = FRUITS[z.fruit], tasks = [...FRUIT_COMMON, ...FRUIT_GROUP_TASKS[f.group], ...f.extra, ...(f.group === 'bush' || f.group === 'vine' ? [] : [FRUIT_TRUNK])]
        for (const [md, k, t] of tasks) push(`${y}-${md}`, k, `${n}: ${t}`, z.id)
        push(`${y}-${f.harvest[0]}`, 'harv', `${n}: szüret kezdete`, z.id)
        push(`${y}-${f.harvest[1]}`, 'harv', `${n}: szüret vége`, z.id)
      }
      if (z.type === 'lawn') {
        ([
          [`${y}-03-15`, 'soil', 'gereblyézés, gyepszellőztetés (verticutálás)'], [`${y}-04-01`, 'soil', 'levegőztetés, homokolás a tömörödött részeken'],
          [`${y}-09-20`, 'soil', 'őszi levegőztetés, homokolás'], [`${y}-03-25`, 'feed', 'tavaszi trágya, kb. 6 g N/m² (pl. 30 g/m² NPK 20-5-8)'],
          [`${y}-05-20`, 'feed', '2. trágyázás, kb. 5 g N/m²'], [`${y}-06-30`, 'feed', 'könnyű nyári trágya, csak öntözött gyepre'],
          [`${y}-09-05`, 'feed', 'őszi trágya, káliumhangsúlyos (pl. 30 g/m² NPK 10-10-20)'], [`${y}-04-10`, 'lawn', 'felülvetés tavasszal'],
          [`${y}-09-06`, 'lawn', 'felülvetés (legjobb ideje)'], [`${y}-10-25`, 'lawn', 'utolsó kaszálás, lombgyűjtés'],
        ] as [string, Kind, string][]).forEach(([d, k, t]) => push(d, k, `${n}: ${t}`, z.id))
        for (let d = `${y}-04-04`; d <= `${y}-10-20`; d = add(d, 7)) push(d, 'lawn', `${n}: kaszálás`, z.id)
      }
    }
  }
  return T
}

/** A mai nap körüli teendők, a naplóban „kész”-nek jelöltek nélkül */
export function upcoming(s: State, today: string, days = 10) {
  const done = new Set(s.logs.flatMap(l => [l.task, String(l.amount)]))
  return calendarTasks(s, Number(today.slice(0, 4)))
    .filter(t => t.date <= add(today, days) && t.date >= add(today, t.kind === 'harv' ? -14 : -5))
    .filter(t => !done.has('task:' + t.key))
    .sort((a, b) => a.date < b.date ? -1 : 1)
}

export function sowNow(today: string) {
  const d = pd(today), m = d.getMonth() + 1 + d.getDate() / 31
  return Object.values(PLANTS).filter(p => p.sow.some(([a, b]) => m >= a && m <= b)).map(p => p.name)
}

// ---------- Tápanyagmérleg ----------
export const npkOf = (l: { grams?: number; npk?: [number, number, number] }): [number, number, number] =>
  l.grams && l.npk ? [l.grams * l.npk[0] / 100, l.grams * l.npk[1] / 100, l.grams * l.npk[2] / 100] : [0, 0, 0]

/** Idei kijuttatott és javasolt N, P₂O₅, K₂O grammban, valamint a viszonyítás egysége */
export function nutrientBalance(z: Zone, s: State, year: number) {
  if (z.type === 'box') return null
  const got: [number, number, number] = [0, 0, 0]
  for (const l of s.logs) if (l.type === 'feed' && l.zone === z.id && l.date.startsWith(String(year))) { const v = npkOf(l); got[0] += v[0]; got[1] += v[1]; got[2] += v[2] }
  let target: [number, number, number], per: number, unit: string
  if (z.type === 'tree') { target = (z.young ? TREE_TARGET.young : TREE_TARGET.mature).map(v => v * z.count) as [number, number, number]; per = z.count; unit = 'g/fa' }
  else if (z.type === 'lawn') { target = TARGET.lawn.map(v => v * zoneArea(z)) as [number, number, number]; per = zoneArea(z); unit = 'g/m²' }
  else {
    const groups = [...s.plantings, ...s.plan].filter(p => p.zone === z.id && p.date.startsWith(String(year))).map(p => PLANTS[p.plant]?.feed).filter(Boolean)
    const g = groups.includes('h') ? 'h' : groups.includes('m') ? 'm' : groups.length ? 'l' : 'm'
    target = TARGET[g].map(v => v * zoneArea(z)) as [number, number, number]; per = zoneArea(z); unit = 'g/m²'
  }
  return { got, target, per, unit }
}
