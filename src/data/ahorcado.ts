import rawEntries from './ahorcado.json'

export interface AhorcadoEntry {
  id: string
  word: string
  category: string
}

export const AHORCADO_ENTRIES = rawEntries as AhorcadoEntry[]
