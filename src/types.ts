import type { FruitKey, LawnKey, MediaKey, SoilKey } from './data'

export type ZoneType = 'bed' | 'box' | 'lawn' | 'tree'
export interface Zone {
  id: string
  name: string
  type: ZoneType
  area: number
  volume: number
  soilSrc: 'city' | 'manual'
  soil: SoilKey
  media: MediaKey
  lawn: LawnKey
  covered: boolean
  sun: 'full' | 'part'
  fruit: FruitKey
  count: number
  /** lombkorona-terület m² / fa */
  canopy: number
  young: boolean
}
export interface Planting { id: string; zone: string; plant: string; date: string }
export interface PlanItem { id: string; plant: string; date: string; zone: string }
export type LogType = 'rain' | 'water' | 'feed' | 'mow' | 'harvest' | 'soil'
export interface LogEntry { id: string; date: string; type: LogType; zone?: string; amount?: number | string; note?: string; product?: string; task?: string; grams?: number; npk?: [number, number, number] }
export interface Place { name: string; admin?: string; lat: number; lon: number }
export interface DayWx { p: number; et0: number; tx: number; tn: number }

export interface State {
  v: 2
  place: Place
  citySoil: SoilKey
  citySoilSrc: string
  zones: Zone[]
  plantings: Planting[]
  plan: PlanItem[]
  logs: LogEntry[]
  calF: Record<string, boolean>
}
