// Élő adatok: Open-Meteo (geokódolás, időjárás), ISRIC SoilGrids (talaj), helyi tartalék táblával.
import { NORM, SOIL_TOWNS, type SoilKey } from './data'
import type { DayWx, Place } from './types'

export async function searchPlaces(q: string): Promise<Place[]> {
  if (q.trim().length < 2) return []
  const u = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.trim())}&count=8&language=hu&format=json`
  const r = await fetch(u)
  if (!r.ok) throw new Error('Városkeresés sikertelen')
  const j = await r.json()
  return (j.results || []).map((x: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }) => ({
    name: x.name, admin: [x.admin1, x.country].filter(Boolean).join(', '), lat: x.latitude, lon: x.longitude,
  }))
}

export interface WxData { days: Record<string, DayWx>; fetched: number; key: string }
const WXKEY = 'kt-wx'

export async function loadWeather(pl: Place, force = false): Promise<WxData> {
  const key = pl.lat.toFixed(2) + ',' + pl.lon.toFixed(2)
  try {
    const c = JSON.parse(localStorage.getItem(WXKEY) || 'null') as WxData | null
    if (!force && c && c.key === key && Date.now() - c.fetched < 3 * 3600e3) return c
  } catch { /* nincs gyorsítótár */ }
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${pl.lat}&longitude=${pl.lon}` +
    '&daily=precipitation_sum,et0_fao_evapotranspiration,temperature_2m_max,temperature_2m_min' +
    '&past_days=92&forecast_days=16&timezone=auto'
  const r = await fetch(u)
  if (!r.ok) throw new Error('Az időjárás nem tölthető le')
  const j = await r.json()
  const D = j.daily, days: Record<string, DayWx> = {}
  D.time.forEach((t: string, i: number) => {
    if (D.et0_fao_evapotranspiration[i] == null) return
    days[t] = {
      p: Number(D.precipitation_sum[i]) || 0, et0: Number(D.et0_fao_evapotranspiration[i]) || 0,
      tx: Math.round(Number(D.temperature_2m_max[i])), tn: Math.round(Number(D.temperature_2m_min[i])),
    }
  })
  const data = { days, fetched: Date.now(), key }
  try { localStorage.setItem(WXKEY, JSON.stringify(data)) } catch { /* tele a tár */ }
  return data
}

/** Tartalék napi érték a havi átlagból (ha a dátum kívül esik az élő adaton). */
export function normalDay(ds: string): DayWx {
  const m = Number(ds.slice(5, 7)) - 1
  const dim = new Date(Number(ds.slice(0, 4)), m + 1, 0).getDate()
  return { p: NORM.p[m] / dim, et0: NORM.et0[m], tx: NORM.tx[m], tn: NORM.tn[m] }
}

const dist = (a: number, b: number, c: number, d: number) => Math.hypot(a - c, (b - d) * Math.cos(a * Math.PI / 180)) * 111

/** USDA textúraosztály egyszerűsítve a saját 6 osztályunkra */
export function texture(sand: number, clay: number, silt: number): SoilKey {
  if (clay >= 40) return 'clay'
  if (clay >= 27) return 'cloam'
  if (sand >= 85) return 'sand'
  if (sand >= 52) return 'lsand'
  if (silt >= 50) return 'sloam'
  return 'loam'
}

export async function lookupSoil(pl: Place): Promise<{ soil: SoilKey; src: string }> {
  // 1) SoilGrids (ISRIC) – a REST API időnként szünetel, ezért rövid időkorláttal próbáljuk
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000)
    const u = `https://rest.isric.org/soilgrids/v2.0/properties/query?lon=${pl.lon}&lat=${pl.lat}&property=clay&property=sand&property=silt&depth=0-5cm&depth=5-15cm&depth=15-30cm&value=mean`
    const r = await fetch(u, { signal: ctl.signal }); clearTimeout(t)
    if (r.ok) {
      const j = await r.json()
      const v: Record<string, number> = {}
      for (const l of j.properties.layers) {
        const vals = l.depths.map((d: { values: { mean: number | null } }) => d.values.mean).filter((x: number | null) => x != null) as number[]
        if (vals.length) v[l.name] = vals.reduce((a, b) => a + b, 0) / vals.length / 10
      }
      if (v.clay != null && v.sand != null) return { soil: texture(v.sand, v.clay, v.silt ?? 100 - v.sand - v.clay), src: `SoilGrids: homok ${Math.round(v.sand)}%, agyag ${Math.round(v.clay)}%` }
    }
  } catch { /* tartalék */ }
  // 2) legközelebbi ismert magyar település
  let best = SOIL_TOWNS[0], bd = 1e9
  for (const t of SOIL_TOWNS) { const d = dist(pl.lat, pl.lon, t[1], t[2]); if (d < bd) { bd = d; best = t } }
  if (bd < 40) return { soil: best[3], src: `becslés a térség alapján (${best[0]})` }
  return { soil: 'loam', src: 'nincs adat, vályoggal számolok' }
}
