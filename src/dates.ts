import { MON } from './data'

export const pd = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const fd = (d: Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
export const add = (s: string, n: number) => { const d = pd(s); d.setDate(d.getDate() + n); return fd(d) }
export const diff = (a: string, b: string) => Math.round((pd(b).getTime() - pd(a).getTime()) / 864e5)
export const hu = (s: string) => { const d = pd(s); return MON[d.getMonth()] + ' ' + d.getDate() + '.' }
export const todayStr = () => fd(new Date())
export const r1 = (x: number) => Math.round(x * 10) / 10
export const uid = () => Math.random().toString(36).slice(2, 10)
/** hónap törtszám → dátum az adott évben (5.4 → máj. 13.) */
export const m2d = (y: number, m: number) => {
  const mo = Math.floor(m), day = Math.min(28, Math.max(1, Math.round((m - mo) * 30) + 1))
  return y + '-' + String(mo).padStart(2, '0') + '-' + String(day).padStart(2, '0')
}
