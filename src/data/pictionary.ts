import rawPrompts from './pictionary.json'

export type PictionaryDifficulty = 'facil' | 'medio' | 'dificil'

export interface PictionaryPrompt {
  id: string
  prompt: string
  difficulty: PictionaryDifficulty
  points: 10 | 20 | 30
  category: string
}

export const PICTIONARY_PROMPTS = rawPrompts as PictionaryPrompt[]
