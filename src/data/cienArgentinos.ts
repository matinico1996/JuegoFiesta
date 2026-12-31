import rawRounds from './cienArgentinos.json'

export interface CienAnswer {
  text: string
  points: number
  keywords: string[]
}

export interface CienRound {
  id: string
  question: string
  category: string
  answers: CienAnswer[]
}

export const CIEN_ARGENTINOS_ROUNDS = rawRounds as CienRound[]
