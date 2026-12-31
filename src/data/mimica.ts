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

/**
 * Banco de datos de "Dígalo con Mímica"
 * 70 tarjetas variadas para actuar en grupo.
 */
export const MIMICA_CARDS: MimicaCard[] = [
  // Películas famosas (14)
  { id: 'mi-01', prompt: 'Titanic', category: 'Películas famosas' },
  { id: 'mi-02', prompt: 'Esperando la Carroza', category: 'Películas famosas' },
  { id: 'mi-03', prompt: 'El Rey León', category: 'Películas famosas' },
  { id: 'mi-04', prompt: 'Rocky', category: 'Películas famosas' },
  { id: 'mi-05', prompt: 'Harry Potter', category: 'Películas famosas' },
  { id: 'mi-06', prompt: 'Tiburón', category: 'Películas famosas' },
  { id: 'mi-07', prompt: 'Shrek', category: 'Películas famosas' },
  { id: 'mi-08', prompt: 'Volver al Futuro', category: 'Películas famosas' },
  { id: 'mi-09', prompt: 'Toy Story', category: 'Películas famosas' },
  { id: 'mi-10', prompt: 'Karate Kid', category: 'Películas famosas' },
  { id: 'mi-11', prompt: 'E.T. el Extraterrestre', category: 'Películas famosas' },
  { id: 'mi-12', prompt: 'Mi Pobre Angelito', category: 'Películas famosas' },
  { id: 'mi-13', prompt: 'Relatos Salvajes', category: 'Películas famosas' },
  { id: 'mi-14', prompt: 'Spider-Man', category: 'Películas famosas' },

  // Series / TV (14)
  { id: 'mi-15', prompt: 'Casados con Hijos', category: 'Series / TV' },
  { id: 'mi-16', prompt: 'Los Simuladores', category: 'Series / TV' },
  { id: 'mi-17', prompt: 'Los Simpson', category: 'Series / TV' },
  { id: 'mi-18', prompt: 'El Chavo del 8', category: 'Series / TV' },
  { id: 'mi-19', prompt: 'La Casa de Papel', category: 'Series / TV' },
  { id: 'mi-20', prompt: 'Stranger Things', category: 'Series / TV' },
  { id: 'mi-21', prompt: 'El Juego del Calamar', category: 'Series / TV' },
  { id: 'mi-22', prompt: 'Friends', category: 'Series / TV' },
  { id: 'mi-23', prompt: 'Breaking Bad', category: 'Series / TV' },
  { id: 'mi-24', prompt: 'MasterChef', category: 'Series / TV' },
  { id: 'mi-25', prompt: 'Gran Hermano', category: 'Series / TV' },
  { id: 'mi-26', prompt: 'Okupas', category: 'Series / TV' },
  { id: 'mi-27', prompt: 'El Encargado', category: 'Series / TV' },
  { id: 'mi-28', prompt: 'Dragon Ball Z', category: 'Series / TV' },

  // Canciones conocidas (14)
  { id: 'mi-29', prompt: 'El Bombón Asesino (Los Palmeras)', category: 'Canciones conocidas' },
  { id: 'mi-30', prompt: 'La Mano de Dios (Rodrigo)', category: 'Canciones conocidas' },
  { id: 'mi-31', prompt: 'De Música Ligera (Soda Stereo)', category: 'Canciones conocidas' },
  { id: 'mi-32', prompt: 'Muchachos, ahora nos volvimos a ilusionar', category: 'Canciones conocidas' },
  { id: 'mi-33', prompt: 'La Guitarra (Los Auténticos Decadentes)', category: 'Canciones conocidas' },
  { id: 'mi-34', prompt: 'No Me Arrepiento de Este Amor (Gilda)', category: 'Canciones conocidas' },
  { id: 'mi-35', prompt: 'Despacito', category: 'Canciones conocidas' },
  { id: 'mi-36', prompt: 'Thriller (Michael Jackson)', category: 'Canciones conocidas' },
  { id: 'mi-37', prompt: 'La Macarena', category: 'Canciones conocidas' },
  { id: 'mi-38', prompt: 'Torero (Chayanne)', category: 'Canciones conocidas' },
  { id: 'mi-39', prompt: 'Aserejé', category: 'Canciones conocidas' },
  { id: 'mi-40', prompt: 'Bohemian Rhapsody (Queen)', category: 'Canciones conocidas' },
  { id: 'mi-41', prompt: 'Color Esperanza (Diego Torres)', category: 'Canciones conocidas' },
  { id: 'mi-42', prompt: 'Beso a Beso (La Mona Jiménez)', category: 'Canciones conocidas' },

  // Personajes (14)
  { id: 'mi-43', prompt: 'Lionel Messi pateando un penal', category: 'Personajes' },
  { id: 'mi-44', prompt: 'Dibu Martínez atajando y festejando', category: 'Personajes' },
  { id: 'mi-45', prompt: 'Pepe Argento en el sillón', category: 'Personajes' },
  { id: 'mi-46', prompt: 'Homero Simpson comiendo rosquillas', category: 'Personajes' },
  { id: 'mi-47', prompt: 'Papá Noel bajando por la chimenea', category: 'Personajes' },
  { id: 'mi-48', prompt: 'Jack Sparrow caminando mareado', category: 'Personajes' },
  { id: 'mi-49', prompt: 'Darth Vader', category: 'Personajes' },
  { id: 'mi-50', prompt: 'Mirtha Legrand en la mesa', category: 'Personajes' },
  { id: 'mi-51', prompt: 'Freddie Mercury en un recital', category: 'Personajes' },
  { id: 'mi-52', prompt: 'Tarzán colgado de una liana', category: 'Personajes' },
  { id: 'mi-53', prompt: 'Mafalda mirando el globo terráqueo', category: 'Personajes' },
  { id: 'mi-54', prompt: 'Charly García tocando el piano', category: 'Personajes' },
  { id: 'mi-55', prompt: 'Hulk enojándose', category: 'Personajes' },
  { id: 'mi-56', prompt: 'Un árbitro cobrando el VAR', category: 'Personajes' },

  // Acciones cotidianas y de fiestas (14)
  { id: 'mi-57', prompt: 'Destapar una sidra y que te salpique', category: 'Acciones y Fiestas' },
  { id: 'mi-58', prompt: 'Comer las 12 uvas a las apuradas', category: 'Acciones y Fiestas' },
  { id: 'mi-59', prompt: 'Abanicar el fuego del asado', category: 'Acciones y Fiestas' },
  { id: 'mi-60', prompt: 'Cebar un mate que está hirviendo y quemarse', category: 'Acciones y Fiestas' },
  { id: 'mi-61', prompt: 'Pisar un Lego descalzo', category: 'Acciones y Fiestas' },
  { id: 'mi-62', prompt: 'Intentar matar un mosquito que no se deja', category: 'Acciones y Fiestas' },
  { id: 'mi-63', prompt: 'Hacer señas de truco con la cara', category: 'Acciones y Fiestas' },
  { id: 'mi-64', prompt: 'Ponerte ropa interior nueva para Año Nuevo', category: 'Acciones y Fiestas' },
  { id: 'mi-65', prompt: 'Sacar el corcho de un vino sin sacacorchos', category: 'Acciones y Fiestas' },
  { id: 'mi-66', prompt: 'Bailar el trencito carioca en una fiesta', category: 'Acciones y Fiestas' },
  { id: 'mi-67', prompt: 'Tratar de no dormirte en la sobremesa', category: 'Acciones y Fiestas' },
  { id: 'mi-68', prompt: 'Cambiar una rueda pinchada bajo la lluvia', category: 'Acciones y Fiestas' },
  { id: 'mi-69', prompt: 'Armar una reposera rebelde en la playa', category: 'Acciones y Fiestas' },
  { id: 'mi-70', prompt: 'Fingir que te encantó un regalo horrible', category: 'Acciones y Fiestas' },
]
