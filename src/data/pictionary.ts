export type PictionaryDifficulty = 'facil' | 'medio' | 'dificil'

export interface PictionaryPrompt {
  id: string
  prompt: string
  difficulty: PictionaryDifficulty
  points: 10 | 20 | 30
  category: string
}

/**
 * Banco de datos de "Pictionary"
 * 72 consignas dibujables en español (24 Fácil / 10 pts, 24 Medio / 20 pts, 24 Difícil / 30 pts).
 */
export const PICTIONARY_PROMPTS: PictionaryPrompt[] = [
  // FÁCIL — 10 pts (24)
  { id: 'pic-01', prompt: 'Mate con bombilla', difficulty: 'facil', points: 10, category: 'Cultura Argentina' },
  { id: 'pic-02', prompt: 'Empanada', difficulty: 'facil', points: 10, category: 'Comida' },
  { id: 'pic-03', prompt: 'Copa de champagne', difficulty: 'facil', points: 10, category: 'Año Nuevo' },
  { id: 'pic-04', prompt: 'Fuegos artificiales', difficulty: 'facil', points: 10, category: 'Año Nuevo' },
  { id: 'pic-05', prompt: 'Pelota de fútbol', difficulty: 'facil', points: 10, category: 'Deporte' },
  { id: 'pic-06', prompt: 'Obelisco', difficulty: 'facil', points: 10, category: 'Cultura Argentina' },
  { id: 'pic-07', prompt: 'Helado de dos bochas', difficulty: 'facil', points: 10, category: 'Comida' },
  { id: 'pic-08', prompt: 'Reloj marcando las 12', difficulty: 'facil', points: 10, category: 'Año Nuevo' },
  { id: 'pic-09', prompt: 'Guitarra criolla', difficulty: 'facil', points: 10, category: 'Música' },
  { id: 'pic-10', prompt: 'Parrilla con fuego', difficulty: 'facil', points: 10, category: 'Cultura Argentina' },
  { id: 'pic-11', prompt: 'Pan dulce', difficulty: 'facil', points: 10, category: 'Fiestas' },
  { id: 'pic-12', prompt: 'Sombrilla en la playa', difficulty: 'facil', points: 10, category: 'Verano' },
  { id: 'pic-13', prompt: 'Choripán', difficulty: 'facil', points: 10, category: 'Comida' },
  { id: 'pic-14', prompt: 'Colectivo', difficulty: 'facil', points: 10, category: 'Ciudad' },
  { id: 'pic-15', prompt: 'Pizza con aceitunas', difficulty: 'facil', points: 10, category: 'Comida' },
  { id: 'pic-16', prompt: 'Ventilador', difficulty: 'facil', points: 10, category: 'Verano' },
  { id: 'pic-17', prompt: 'Regalo con moño', difficulty: 'facil', points: 10, category: 'Fiestas' },
  { id: 'pic-18', prompt: 'Gafas de sol', difficulty: 'facil', points: 10, category: 'Verano' },
  { id: 'pic-19', prompt: 'Medialuna', difficulty: 'facil', points: 10, category: 'Comida' },
  { id: 'pic-20', prompt: 'Bicicleta', difficulty: 'facil', points: 10, category: 'Objeto' },
  { id: 'pic-21', prompt: 'Estrella fugaz', difficulty: 'facil', points: 10, category: 'Noche' },
  { id: 'pic-22', prompt: 'Parlante con música', difficulty: 'facil', points: 10, category: 'Fiesta' },
  { id: 'pic-23', prompt: 'Pileta de lona', difficulty: 'facil', points: 10, category: 'Verano' },
  { id: 'pic-24', prompt: 'Botella de sidra', difficulty: 'facil', points: 10, category: 'Año Nuevo' },

  // MEDIO — 20 pts (24)
  { id: 'pic-25', prompt: 'Destapar la sidra y que salte el corcho', difficulty: 'medio', points: 20, category: 'Año Nuevo' },
  { id: 'pic-26', prompt: 'Messi levantando la Copa del Mundo', difficulty: 'medio', points: 20, category: 'Cultura Argentina' },
  { id: 'pic-27', prompt: 'Hacer un asado con calor', difficulty: 'medio', points: 20, category: 'Cultura Argentina' },
  { id: 'pic-28', prompt: 'Jugar al truco haciendo señas', difficulty: 'medio', points: 20, category: 'Juegos' },
  { id: 'pic-29', prompt: 'Cortar el pan dulce sin frutas abrillantadas', difficulty: 'medio', points: 20, category: 'Fiestas' },
  { id: 'pic-30', prompt: 'Titanic en la proa del barco', difficulty: 'medio', points: 20, category: 'Película' },
  { id: 'pic-31', prompt: 'Matar un mosquito en la oscuridad', difficulty: 'medio', points: 20, category: 'Verano' },
  { id: 'pic-32', prompt: 'Bailar tango', difficulty: 'medio', points: 20, category: 'Cultura Argentina' },
  { id: 'pic-33', prompt: 'Dar la vuelta a la manzana con valija', difficulty: 'medio', points: 20, category: 'Año Nuevo' },
  { id: 'pic-34', prompt: 'Cebando mate con termo bajo el brazo', difficulty: 'medio', points: 20, category: 'Cultura Argentina' },
  { id: 'pic-35', prompt: 'Sacarse una selfie grupal', difficulty: 'medio', points: 20, category: 'Fiesta' },
  { id: 'pic-36', prompt: 'Quedarse dormido en la sobremesa', difficulty: 'medio', points: 20, category: 'Fiestas' },
  { id: 'pic-37', prompt: 'Harry Potter jugando Quidditch', difficulty: 'medio', points: 20, category: 'Película' },
  { id: 'pic-38', prompt: 'Comer las 12 uvas apurado', difficulty: 'medio', points: 20, category: 'Año Nuevo' },
  { id: 'pic-39', prompt: 'Perro asustado por los cohetes', difficulty: 'medio', points: 20, category: 'Fiestas' },
  { id: 'pic-40', prompt: 'Carpincho tomando mate', difficulty: 'medio', points: 20, category: 'Cultura Argentina' },
  { id: 'pic-41', prompt: 'Corte de luz en verano', difficulty: 'medio', points: 20, category: 'Vida Cotidiana' },
  { id: 'pic-42', prompt: 'Hacer un gol de chilena', difficulty: 'medio', points: 20, category: 'Deporte' },
  { id: 'pic-43', prompt: 'Jurassic Park / Dinosaurio persiguiendo un auto', difficulty: 'medio', points: 20, category: 'Película' },
  { id: 'pic-44', prompt: 'Cantar karaoke desafinando', difficulty: 'medio', points: 20, category: 'Fiesta' },
  { id: 'pic-45', prompt: 'Armar el arbolito de Navidad', difficulty: 'medio', points: 20, category: 'Fiestas' },
  { id: 'pic-46', prompt: 'Pisar una baldosa floja con lluvia', difficulty: 'medio', points: 20, category: 'Vida Cotidiana' },
  { id: 'pic-47', prompt: 'Tomar fernet en botella cortada', difficulty: 'medio', points: 20, category: 'Cultura Argentina' },
  { id: 'pic-48', prompt: 'Empujar un auto sin batería', difficulty: 'medio', points: 20, category: 'Acción' },

  // DIFÍCIL — 30 pts (24)
  { id: 'pic-49', prompt: 'Esperando la Carroza', difficulty: 'dificil', points: 30, category: 'Película Argentina' },
  { id: 'pic-50', prompt: 'Resaca del 1 de enero', difficulty: 'dificil', points: 30, category: 'Año Nuevo' },
  { id: 'pic-51', prompt: 'Inflación en el supermercado', difficulty: 'dificil', points: 30, category: 'Cultura Argentina' },
  { id: 'pic-52', prompt: 'Volver al Futuro (el DeLorean viajando)', difficulty: 'dificil', points: 30, category: 'Película' },
  { id: 'pic-53', prompt: 'Discusión familiar en la mesa navideña', difficulty: 'dificil', points: 30, category: 'Fiestas' },
  { id: 'pic-54', prompt: 'Un aplauso para el asador', difficulty: 'dificil', points: 30, category: 'Cultura Argentina' },
  { id: 'pic-55', prompt: 'Quedarse sin hielo a las 11:55 PM', difficulty: 'dificil', points: 30, category: 'Año Nuevo' },
  { id: 'pic-56', prompt: 'El Eternauta caminando en la nieve', difficulty: 'dificil', points: 30, category: 'Cultura Argentina' },
  { id: 'pic-57', prompt: 'Olvidarse la contraseña del Wi-Fi', difficulty: 'dificil', points: 30, category: 'Vida Cotidiana' },
  { id: 'pic-58', prompt: 'Relatos Salvajes (Bombita)', difficulty: 'dificil', points: 30, category: 'Película Argentina' },
  { id: 'pic-59', prompt: 'Efecto dominó', difficulty: 'dificil', points: 30, category: 'Concepto' },
  { id: 'pic-60', prompt: 'El grupo de WhatsApp familiar explotando a las 12', difficulty: 'dificil', points: 30, category: 'Año Nuevo' },
  { id: 'pic-61', prompt: 'Matrix esquivando balas', difficulty: 'dificil', points: 30, category: 'Película' },
  { id: 'pic-62', prompt: 'Buscar el último tupper que prestó tu mamá', difficulty: 'dificil', points: 30, category: 'Vida Cotidiana' },
  { id: 'pic-63', prompt: 'Cataratas del Iguazú en gomón', difficulty: 'dificil', points: 30, category: 'Turismo' },
  { id: 'pic-64', prompt: 'Hacer dieta a partir del lunes', difficulty: 'dificil', points: 30, category: 'Propósito' },
  { id: 'pic-65', prompt: 'Mafalda odiando la sopa', difficulty: 'dificil', points: 30, category: 'Cultura Argentina' },
  { id: 'pic-66', prompt: 'El secreto de sus ojos', difficulty: 'dificil', points: 30, category: 'Película Argentina' },
  { id: 'pic-67', prompt: 'Piquete en la 9 de Julio', difficulty: 'dificil', points: 30, category: 'Cultura Argentina' },
  { id: 'pic-68', prompt: 'Sonámbulo yendo a la heladera', difficulty: 'dificil', points: 30, category: 'Acción' },
  { id: 'pic-69', prompt: 'Viajar apretado en el subte en hora pico', difficulty: 'dificil', points: 30, category: 'Vida Cotidiana' },
  { id: 'pic-70', prompt: 'Despedir el año viejo y recibir el nuevo', difficulty: 'dificil', points: 30, category: 'Año Nuevo' },
  { id: 'pic-71', prompt: 'Un argentino explicando qué es el mate', difficulty: 'dificil', points: 30, category: 'Cultura Argentina' },
  { id: 'pic-72', prompt: 'Gritar un gol en penales', difficulty: 'dificil', points: 30, category: 'Fútbol' },
]
