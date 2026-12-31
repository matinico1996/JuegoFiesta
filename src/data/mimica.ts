import rawCards from './mimica.json'

export type MimicaCategory =
  | 'Películas famosas'
  | 'Series / TV'
  | 'Canciones conocidas'
  | 'Personajes'
  | 'Acciones y Fiestas'

export interface MimicaCard {
  id: string
  prompt: string
  category: MimicaCategory
}

export const MIMICA_CARDS = rawCards as MimicaCard[]
