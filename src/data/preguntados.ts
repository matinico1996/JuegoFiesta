import rawQuestions from './preguntados.json'

export type PreguntadosCategory =
  | 'Deportes'
  | 'Historia'
  | 'Cine y Cultura General'
  | 'Frases de la TV y Farándula Argentina'

export interface PreguntadosQuestion {
  id: string
  category: PreguntadosCategory
  question: string
  options: [string, string, string, string]
  correctIndex: 0 | 1 | 2 | 3
  fact: string
}

export interface PreguntadosCategoryMeta {
  id: PreguntadosCategory
  shortName: string
  emoji: string
  color: string
  badge: string
}

export const PREGUNTADOS_CATEGORIES: PreguntadosCategoryMeta[] = [
  {
    id: 'Deportes',
    shortName: 'Deportes',
    emoji: '⚽',
    color: '#F97316',
    badge: 'border-orange-400/45 bg-orange-500/15 text-orange-300',
  },
  {
    id: 'Historia',
    shortName: 'Historia',
    emoji: '🏛️',
    color: '#EAB308',
    badge: 'border-yellow-400/45 bg-yellow-500/15 text-yellow-200',
  },
  {
    id: 'Cine y Cultura General',
    shortName: 'Cine y Cultura',
    emoji: '🎬',
    color: '#38BDF8',
    badge: 'border-sky-400/45 bg-sky-500/15 text-sky-200',
  },
  {
    id: 'Frases de la TV y Farándula Argentina',
    shortName: 'TV y Farándula',
    emoji: '📺',
    color: '#EC4899',
    badge: 'border-pink-400/45 bg-pink-500/15 text-pink-200',
  },
]

export const PREGUNTADOS_QUESTIONS = rawQuestions as PreguntadosQuestion[]
