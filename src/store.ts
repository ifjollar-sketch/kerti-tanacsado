import { useEffect, useRef, useState } from 'react'
import { add, todayStr } from './dates'
import type { State } from './types'

const KEY = 'kt-state-v2'

export const emptyState = (): State => ({
  v: 2, place: { name: 'Budapest', admin: 'Budapest, Magyarország', lat: 47.498, lon: 19.04 },
  citySoil: 'lsand', citySoilSrc: 'becslés a térség alapján (Budapest)',
  zones: [], plantings: [], plan: [], logs: [],
  calF: { pre: true, soil: true, sow: true, feed: true, harv: true, lawn: true, tree: true },
})

/** Példakert az aktuális szezonhoz igazítva */
export function sampleGarden(s: State): State {
  const t = todayStr(), y = Number(t.slice(0, 4)), mo = Number(t.slice(5, 7))
  const season = mo >= 5 && mo <= 9 // nyáron már elültetett növények, egyébként a következő szezon terve
  const ny = mo >= 10 ? y + 1 : y
  const zd = { fruit: 'alma' as const, count: 1, canopy: 6, young: false }
  const zones: State['zones'] = [
    { id: 'z1', name: 'Hátsó ágyás', type: 'bed', area: 6, volume: 0, soilSrc: 'city', soil: 'loam', media: 'peat', lawn: 'disz', covered: false, sun: 'full', ...zd },
    { id: 'z2', name: 'Erkélyláda (60 cm)', type: 'box', area: 0, volume: 18, soilSrc: 'manual', soil: 'loam', media: 'peat', lawn: 'disz', covered: false, sun: 'full', ...zd },
    { id: 'z3', name: 'Gyep', type: 'lawn', area: 80, volume: 0, soilSrc: 'city', soil: 'loam', media: 'peat', lawn: 'disz', covered: false, sun: 'full', ...zd },
    { id: 'z4', name: 'Almafák', type: 'tree', area: 0, volume: 0, soilSrc: 'city', soil: 'loam', media: 'peat', lawn: 'disz', covered: false, sun: 'full', fruit: 'alma', count: 2, canopy: 10, young: false },
  ]
  const plantings = season ? [
    { id: 'p1', zone: 'z1', plant: 'paradicsom', date: `${y}-05-16` }, { id: 'p2', zone: 'z1', plant: 'paprika', date: `${y}-05-18` },
    { id: 'p3', zone: 'z2', plant: 'bazsalikom', date: `${y}-05-20` },
  ] : []
  const plan = season ? [{ id: 't1', plant: 'salata', date: `${y}-08-10`, zone: 'z2' }] : [
    { id: 't1', plant: 'sargarepa', date: `${ny}-03-20`, zone: 'z1' }, { id: 't2', plant: 'paradicsom', date: `${ny}-05-16`, zone: 'z1' },
    { id: 't3', plant: 'paprika', date: `${ny}-05-18`, zone: 'z1' }, { id: 't4', plant: 'bazsalikom', date: `${ny}-05-20`, zone: 'z2' },
  ]
  return { ...s, zones, plantings, plan, logs: season ? [{ id: 'l1', date: add(t, -2), type: 'water', zone: 'z1', amount: 60 }] : [] }
}

export function migrate(s: State): State {
  const e = emptyState()
  return {
    ...e, ...s, calF: { ...e.calF, ...s.calF },
    zones: s.zones.map(z => ({ ...({ fruit: 'alma', count: 1, canopy: 6, young: false } as const), ...(z as Partial<typeof z>) }) as typeof z),
  }
}
function load(): State | null {
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 2) return migrate(s) } catch { /* üres */ }
  return null
}

export function useStore() {
  const [state, setState] = useState<State>(() => load() || emptyState())
  const [isNew] = useState(() => !load())
  const hist = useRef<State[]>([])
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* tele */ } }, [state])
  const update = (fn: (s: State) => State, undoable = false) => setState(prev => { if (undoable) hist.current = [prev, ...hist.current].slice(0, 20); return fn(prev) })
  const undo = () => { const p = hist.current.shift(); if (p) setState(p) }
  return { state, update, undo, isNew }
}

export function exportJson(s: State) { return JSON.stringify(s, null, 1) }
export function importJson(txt: string): State | null {
  try { const s = JSON.parse(txt); if (s && s.v === 2 && Array.isArray(s.zones)) return migrate(s) } catch { /* hibás */ }
  return null
}
