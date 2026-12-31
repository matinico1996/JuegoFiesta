import rawWords from './impostor.json'

export type ImpostorCategory =
  | 'Comidas y bebidas'
  | 'Lugares'
  | 'Famosos y personajes'
  | 'Objetos cotidianos'
  | 'Fiestas y Año Nuevo'
  | 'Películas, series y deportes'

export interface ImpostorWord {
  id: string
  /** Palabra secreta que reciben los inocentes */
  word: string
  /** Palabra diferente pero similar que reciben los impostores */
  impostorWord: string
  category: ImpostorCategory
}

export const IMPOSTOR_CATEGORIES: ImpostorCategory[] = [
  'Comidas y bebidas',
  'Lugares',
  'Famosos y personajes',
  'Objetos cotidianos',
  'Fiestas y Año Nuevo',
  'Películas, series y deportes',
]

export const IMPOSTOR_WORDS = rawWords as ImpostorWord[]
