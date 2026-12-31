export interface AhorcadoEntry {
  id: string
  word: string
  category: string
}

/**
 * Banco de datos de "Ahorcado"
 * 60 palabras y frases cortas argentinas, películas, comidas y temas de Año Nuevo.
 */
export const AHORCADO_ENTRIES: AhorcadoEntry[] = [
  // Año Nuevo y Fiestas
  { id: 'ah-01', word: 'VITEL TONE', category: 'Mesa de Año Nuevo' },
  { id: 'ah-02', word: 'BRINDIS DE LAS DOCE', category: 'Año Nuevo' },
  { id: 'ah-03', word: 'PAN DULCE', category: 'Mesa Dulce' },
  { id: 'ah-04', word: 'GARRAPIÑADA', category: 'Mesa Dulce' },
  { id: 'ah-05', word: 'FUEGOS ARTIFICIALES', category: 'Festejo' },
  { id: 'ah-06', word: 'CUENTA REGRESIVA', category: 'Año Nuevo' },
  { id: 'ah-07', word: 'SOBREMESA LARGA', category: 'Reunión Familiar' },
  { id: 'ah-08', word: 'ENSALADA RUSA', category: 'Mesa de Año Nuevo' },
  { id: 'ah-09', word: 'SIDRA BIEN FRIA', category: 'Brindis' },
  { id: 'ah-10', word: 'DOCE UVAS', category: 'Cábala de Año Nuevo' },
  { id: 'ah-11', word: 'VESTIRSE DE BLANCO', category: 'Cábala de Año Nuevo' },
  { id: 'ah-12', word: 'VALIJA EN LA VEREDA', category: 'Cábala de Año Nuevo' },
  { id: 'ah-13', word: 'PRIMER AMANECER', category: 'Año Nuevo' },
  { id: 'ah-14', word: 'MATAMBRE ARROLLADO', category: 'Mesa de Año Nuevo' },
  { id: 'ah-15', word: 'TURRON DE MANI', category: 'Mesa Dulce' },

  // Comidas Argentinas
  { id: 'ah-16', word: 'DULCE DE LECHE', category: 'Comida Argentina' },
  { id: 'ah-17', word: 'MILANESA NAPOLITANA', category: 'Comida Argentina' },
  { id: 'ah-18', word: 'CHORIPAN CON CHIMI', category: 'Parrilla Argentina' },
  { id: 'ah-19', word: 'FERNET CON COCA', category: 'Bebida Clásica' },
  { id: 'ah-20', word: 'MEDIALUNAS DE MANTECA', category: 'Panadería' },
  { id: 'ah-21', word: 'EMPANADA SALTEÑA', category: 'Comida Argentina' },
  { id: 'ah-22', word: 'ALFAJOR DE MAICENA', category: 'Merienda' },
  { id: 'ah-23', word: 'PROVOLETA A LA PARRILLA', category: 'Asado' },
  { id: 'ah-24', word: 'CHOCOTORTA', category: 'Postre Argentino' },
  { id: 'ah-25', word: 'PASTA FROLA', category: 'Merienda' },
  { id: 'ah-26', word: 'TORTA FRITA', category: 'Día de Lluvia' },
  { id: 'ah-27', word: 'BOLA DE FRAILE', category: 'Panadería' },
  { id: 'ah-28', word: 'SANGUCHITO DE MIGA', category: 'Cumpleaños y Fiestas' },
  { id: 'ah-29', word: 'ÑOQUIS DEL VEINTINUEVE', category: 'Tradición Argentina' },
  { id: 'ah-30', word: 'ASADO DE TIRA', category: 'Parrilla Argentina' },

  // Cultura Argentina y Lugares
  { id: 'ah-31', word: 'OBELISCO PORTEÑO', category: 'Lugar de Argentina' },
  { id: 'ah-32', word: 'CATARATAS DEL IGUAZU', category: 'Lugar de Argentina' },
  { id: 'ah-33', word: 'GLACIAR PERITO MORENO', category: 'Lugar de Argentina' },
  { id: 'ah-34', word: 'CERRO DE LOS SIETE COLORES', category: 'Norte Argentino' },
  { id: 'ah-35', word: 'MAR DEL PLATA', category: 'Vacaciones de Verano' },
  { id: 'ah-36', word: 'CAMINITO EN LA BOCA', category: 'Lugar de Argentina' },
  { id: 'ah-37', word: 'SIERRAS DE CORDOBA', category: 'Vacaciones' },
  { id: 'ah-38', word: 'VALLE DE LA LUNA', category: 'Lugar de Argentina' },
  { id: 'ah-39', word: 'RONDA DE MATE', category: 'Costumbre Argentina' },
  { id: 'ah-40', word: 'ENVIO Y TRUCO', category: 'Juego de Cartas' },
  { id: 'ah-41', word: 'CHAMUYO ARGENTINO', category: 'Modismo' },
  { id: 'ah-42', word: 'COLECTIVO LLENO', category: 'Vida Cotidiana' },
  { id: 'ah-43', word: 'SIESTA DE DOMINGO', category: 'Costumbre' },
  { id: 'ah-44', word: 'TERCERA ESTRELLA', category: 'Fútbol Argentino' },
  { id: 'ah-45', word: 'LA SCALONETA', category: 'Fútbol Argentino' },

  // Películas, Series y Música
  { id: 'ah-46', word: 'ESPERANDO LA CARROZA', category: 'Película Argentina' },
  { id: 'ah-47', word: 'RELATOS SALVAJES', category: 'Película Argentina' },
  { id: 'ah-48', word: 'NUEVE REINAS', category: 'Película Argentina' },
  { id: 'ah-49', word: 'EL SECRETO DE SUS OJOS', category: 'Película Argentina' },
  { id: 'ah-50', word: 'LOS SIMULADORES', category: 'Serie Argentina' },
  { id: 'ah-51', word: 'CASADOS CON HIJOS', category: 'Serie Argentina' },
  { id: 'ah-52', word: 'EL ENCARGADO', category: 'Serie Argentina' },
  { id: 'ah-53', word: 'VOLVER AL FUTURO', category: 'Película Clásica' },
  { id: 'ah-54', word: 'EL REY LEON', category: 'Película Animada' },
  { id: 'ah-55', word: 'PARQUE JURASICO', category: 'Película Clásica' },
  { id: 'ah-56', word: 'SODA STEREO', category: 'Rock Nacional' },
  { id: 'ah-57', word: 'EL BOMBON ASESINO', category: 'Canción de Fiesta' },
  { id: 'ah-58', word: 'MUCHACHOS AHORA NOS VOLVIMOS', category: 'Canción de Cancha' },
  { id: 'ah-59', word: 'BANDONEON DE TANGO', category: 'Música Argentina' },
  { id: 'ah-60', word: 'PIÑATA DE CUMPLEAÑOS', category: 'Festejo' },
]
