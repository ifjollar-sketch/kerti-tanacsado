import type { State } from '../types'
import type { Wx } from '../engine'

export interface Ctx {
  state: State
  update: (fn: (s: State) => State, undoable?: boolean) => void
  today: string
  wx: Wx
  notify: (msg: string, undo?: boolean) => void
  go: (t: 'ma' | 'kert' | 'naptar' | 'naplo' | 'idojaras') => void
  live: boolean
  loading: boolean
  refresh: (force?: boolean) => void
  wxErr: string
  draft: { type: 'feed'; zone?: string; note?: string } | null
  setDraft: (d: { type: 'feed'; zone?: string; note?: string } | null) => void
}
