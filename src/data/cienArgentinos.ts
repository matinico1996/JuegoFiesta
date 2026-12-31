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

/**
 * Banco de datos de "100 Argentinos Dicen"
 * 28 rondas con cultura argentina, vida cotidiana y temática de Año Nuevo.
 * Podés editar o agregar nuevas rondas fácilmente respetando esta estructura.
 */
export const CIEN_ARGENTINOS_ROUNDS: CienRound[] = [
  {
    id: 'ca-01',
    category: 'Fiestas y Año Nuevo',
    question: 'Algo que NO puede faltar en la mesa de Año Nuevo en Argentina',
    answers: [
      { text: 'Vitel toné', points: 32, keywords: ['vitel', 'tone', 'viteltone'] },
      { text: 'Sidra / Champagne para brindar', points: 22, keywords: ['sidra', 'champagne', 'champan', 'brindis', 'espumante'] },
      { text: 'Asado / Lechón', points: 17, keywords: ['asado', 'lechon', 'carne', 'parrilla', 'vacio'] },
      { text: 'Pan dulce / Garrapiñada / Turrón', points: 13, keywords: ['pan dulce', 'turron', 'garrapinada', 'mantecol', 'mesa dulce'] },
      { text: 'Ensalada rusa / Matambre', points: 10, keywords: ['ensalada rusa', 'matambre', 'arrollado', 'pionono'] },
      { text: 'Helado / Ensalada de frutas', points: 6, keywords: ['helado', 'ensalada de frutas', 'postre'] },
    ],
  },
  {
    id: 'ca-02',
    category: 'Vida cotidiana',
    question: 'Excusa típica argentina para llegar tarde a una juntada',
    answers: [
      { text: 'Había mucho tránsito / piquete', points: 31, keywords: ['transito', 'trafico', 'piquete', 'corte', 'embotellamiento'] },
      { text: 'Se atrasó el colectivo / tren', points: 22, keywords: ['colectivo', 'bondi', 'tren', 'subte', 'transporte'] },
      { text: 'Me quedé dormido/a', points: 18, keywords: ['dormido', 'dormida', 'siesta', 'despertador'] },
      { text: 'Ya estoy saliendo (y ni se bañó)', points: 14, keywords: ['saliendo', 'esquina', 'camino', 'bañando', 'banando'] },
      { text: 'Tuve que pasar a comprar hielo / bebida', points: 9, keywords: ['hielo', 'bebida', 'kiosco', 'comprar', 'fernet'] },
      { text: 'Se me pinchó una rueda / problema con el auto', points: 6, keywords: ['auto', 'rueda', 'pincho', 'uber', 'taxi'] },
    ],
  },
  {
    id: 'ca-03',
    category: 'Fiestas y Año Nuevo',
    question: 'Comida que siempre sobra y se come recalentada el 1 de enero',
    answers: [
      { text: 'Vitel toné', points: 30, keywords: ['vitel', 'tone'] },
      { text: 'Asado / Carne fría en sanguchito', points: 25, keywords: ['asado', 'carne', 'sanguchito', 'sandwich', 'lechon'] },
      { text: 'Ensalada rusa', points: 18, keywords: ['rusa', 'ensalada'] },
      { text: 'Matambre arrollado / Pionono', points: 13, keywords: ['matambre', 'pionono', 'arrollado'] },
      { text: 'Pan dulce / Turrones / Mantecol', points: 8, keywords: ['pan dulce', 'turron', 'mantecol', 'confites'] },
      { text: 'Empanadas / Lengua a la vinagreta', points: 6, keywords: ['empanadas', 'lengua', 'vinagreta', 'tomate relleno'] },
    ],
  },
  {
    id: 'ca-04',
    category: 'Cultura argentina',
    question: 'Frase típica de una madre argentina',
    answers: [
      { text: 'Llevá abrigo que refresca', points: 30, keywords: ['abrigo', 'campera', 'refresca', 'frio', 'buzo'] },
      { text: 'Avisame cuando llegues', points: 24, keywords: ['avisame', 'llegues', 'mandame', 'mensaje'] },
      { text: '¿Te pensás que esto es un hotel?', points: 16, keywords: ['hotel', 'pension', 'restaurante'] },
      { text: 'Si voy yo y lo encuentro...', points: 14, keywords: ['encuentro', 'busco', 'voy yo'] },
      { text: 'Comé todo / Te vas a enfermar', points: 10, keywords: ['come', 'enfermar', 'descalzo', 'pelo mojado'] },
      { text: 'Mientras vivas bajo mi techo...', points: 6, keywords: ['techo', 'casa', 'mando yo'] },
    ],
  },
  {
    id: 'ca-05',
    category: 'Fiestas y Año Nuevo',
    question: 'Algo que pasa sí o sí en una sobremesa larga de Año Nuevo',
    answers: [
      { text: 'Alguien se duerme en la silla o sillón', points: 27, keywords: ['duerme', 'siesta', 'sillon', 'cabecea'] },
      { text: 'Se arma partida de truco o juegos de mesa', points: 24, keywords: ['truco', 'cartas', 'juegos', 'bingo', 'loteria'] },
      { text: 'Alguien saca la guitarra o ponen karaoke', points: 17, keywords: ['guitarra', 'cantar', 'karaoke', 'musica', 'bailar'] },
      { text: 'Discusión eterna de fútbol o política', points: 15, keywords: ['futbol', 'politica', 'discusion', 'pelea', 'tio'] },
      { text: 'Siguen picando sobras y helado', points: 10, keywords: ['picar', 'sobras', 'helado', 'mantecol', 'pan dulce'] },
      { text: 'Se ponen a contar anécdotas repetidas', points: 7, keywords: ['anecdotas', 'historias', 'chismes', 'recuerdos'] },
    ],
  },
  {
    id: 'ca-06',
    category: 'Fiestas y Año Nuevo',
    question: 'Cábala o ritual típico de las 12 en Año Nuevo',
    answers: [
      { text: 'Usar ropa interior rosa o nueva', points: 31, keywords: ['bombacha', 'rosa', 'ropa interior', 'calzon', 'estrenar'] },
      { text: 'Comer las 12 uvas', points: 23, keywords: ['uvas', 'doce uvas', '12 uvas'] },
      { text: 'Vestirse de blanco', points: 18, keywords: ['blanco', 'ropa blanca', 'vestirse'] },
      { text: 'Dar la vuelta a la manzana con valija', points: 12, keywords: ['valija', 'maleta', 'viajar', 'vuelta'] },
      { text: 'Tirar un baldazo de agua o papelitos', points: 9, keywords: ['agua', 'baldazo', 'papelitos', 'lentejas'] },
      { text: 'Brindar con un anillo en la copa / dinero en el zapato', points: 7, keywords: ['anillo', 'plata', 'dinero', 'billete', 'zapato', 'copa'] },
    ],
  },
  {
    id: 'ca-07',
    category: 'Cultura argentina',
    question: 'Gusto de empanada más pedido en Argentina',
    answers: [
      { text: 'Carne (suave o cortada a cuchillo)', points: 35, keywords: ['carne', 'cuchillo', 'suave', 'picante'] },
      { text: 'Jamón y queso', points: 27, keywords: ['jamon', 'queso', 'jyq'] },
      { text: 'Pollo', points: 16, keywords: ['pollo'] },
      { text: 'Humita / Choclo', points: 10, keywords: ['humita', 'choclo'] },
      { text: 'Caprese / Queso y cebolla', points: 7, keywords: ['caprese', 'cebolla', 'albahaca', 'tomate'] },
      { text: 'Verdura / Espinaca / Roquefort', points: 5, keywords: ['verdura', 'espinaca', 'roquefort', 'atun'] },
    ],
  },
  {
    id: 'ca-08',
    category: 'Cultura argentina',
    question: 'Algo que un argentino lleva siempre a la playa',
    answers: [
      { text: 'El mate y el termo', points: 36, keywords: ['mate', 'termo', 'yerba'] },
      { text: 'Reposera y sombrilla', points: 24, keywords: ['reposera', 'sombrilla', 'silla', 'lona'] },
      { text: 'Heladerita con bebidas / sanguchitos', points: 16, keywords: ['heladerita', 'conservadora', 'bebida', 'comida', 'sanguchitos'] },
      { text: 'Protector solar', points: 10, keywords: ['protector', 'bronceador', 'crema'] },
      { text: 'Paletas / Pelota / Tejo', points: 8, keywords: ['paletas', 'pelota', 'tejo', 'cartas', 'truco'] },
      { text: 'Parlante con música', points: 6, keywords: ['parlante', 'musica', 'radio'] },
    ],
  },
  {
    id: 'ca-09',
    category: 'Fiestas y Año Nuevo',
    question: 'Propósito de Año Nuevo que casi nadie cumple después de enero',
    answers: [
      { text: 'Empezar el gimnasio / hacer ejercicio', points: 35, keywords: ['gimnasio', 'gym', 'entrenar', 'ejercicio', 'correr'] },
      { text: 'Hacer dieta / comer sano', points: 25, keywords: ['dieta', 'adelgazar', 'comer sano', 'bajar de peso'] },
      { text: 'Ahorrar plata', points: 16, keywords: ['ahorrar', 'plata', 'dinero', 'gastar menos'] },
      { text: 'Dejar de fumar / tomar menos', points: 10, keywords: ['fumar', 'alcohol', 'tomar', 'vicio'] },
      { text: 'Estudiar un idioma / leer más', points: 8, keywords: ['ingles', 'idioma', 'leer', 'estudiar', 'libros'] },
      { text: 'Acostarse temprano / usar menos el celular', points: 6, keywords: ['temprano', 'dormir', 'celular', 'pantalla'] },
    ],
  },
  {
    id: 'ca-10',
    category: 'Cultura argentina',
    question: 'Bebida clásica de una previa o fiesta en Argentina',
    answers: [
      { text: 'Fernet con Coca', points: 38, keywords: ['fernet', 'coca', 'branca'] },
      { text: 'Cerveza bien fría', points: 24, keywords: ['cerveza', 'birra', 'porron'] },
      { text: 'Vino con gaseosa / Soda', points: 14, keywords: ['vino', 'pritty', 'soda', 'tinto'] },
      { text: 'Gin tonic', points: 10, keywords: ['gin', 'tonic'] },
      { text: 'Campari con naranja / Aperol', points: 8, keywords: ['campari', 'aperol', 'gancia', 'vermut'] },
      { text: 'Sidra / Champagne / Speed con vodka', points: 6, keywords: ['sidra', 'champagne', 'vodka', 'speed', 'daiquiri'] },
    ],
  },
  {
    id: 'ca-11',
    category: 'Cultura argentina',
    question: 'Gusto de helado que nunca falla en una heladería argentina',
    answers: [
      { text: 'Dulce de leche (granizado o clásico)', points: 36, keywords: ['dulce de leche', 'granizado', 'ddl'] },
      { text: 'Chocolate (amargo, suizo o con almendras)', points: 23, keywords: ['chocolate', 'choco', 'suizo', 'bariloche'] },
      { text: 'Frutilla a la crema / al agua', points: 14, keywords: ['frutilla'] },
      { text: 'Tramonto / Tramontana', points: 11, keywords: ['tramontana', 'tramonto'] },
      { text: 'Limón', points: 9, keywords: ['limon'] },
      { text: 'Sambayón / Menta granizada', points: 7, keywords: ['sambayon', 'menta', 'americana', 'pistacho'] },
    ],
  },
  {
    id: 'ca-12',
    category: 'Vida cotidiana',
    question: 'Algo que hacés ni bien te despertás a la mañana',
    answers: [
      { text: 'Mirar el celular / WhatsApp', points: 34, keywords: ['celular', 'telefono', 'whatsapp', 'hora', 'alarma'] },
      { text: 'Ir al baño', points: 26, keywords: ['bano', 'baño', 'pis', 'dientes', 'lavarse'] },
      { text: 'Poner la pava para el mate o café', points: 20, keywords: ['mate', 'cafe', 'pava', 'desayuno', 'te'] },
      { text: 'Posponer la alarma 5 minutos más', points: 12, keywords: ['alarma', 'posponer', 'dormir', 'despertador'] },
      { text: 'Estirarte / abrir la persiana', points: 8, keywords: ['estirar', 'persiana', 'ventana', 'cortina'] },
    ],
  },
  {
    id: 'ca-13',
    category: 'Cultura argentina',
    question: 'Factura infaltable en una docena de panadería',
    answers: [
      { text: 'Medialunas (de manteca o grasa)', points: 36, keywords: ['medialuna', 'medialunas', 'manteca', 'grasa'] },
      { text: 'Vigilante / Churrinche con dulce de leche', points: 18, keywords: ['vigilante', 'dulce de leche', 'cañoncito', 'canon'] },
      { text: 'Bola de fraile / Berlinesa', points: 16, keywords: ['bola', 'fraile', 'berlinesa', 'suspiro'] },
      { text: 'Crema pastelera / Sacramento', points: 14, keywords: ['pastelera', 'crema', 'sacramento'] },
      { text: 'Tortita negra / Cara sucia', points: 10, keywords: ['tortita negra', 'cara sucia', 'azucar negra'] },
      { text: 'Membrillo / Batata / Palmerita', points: 6, keywords: ['membrillo', 'batata', 'palmerita', 'librito'] },
    ],
  },
  {
    id: 'ca-14',
    category: 'Fiestas y Año Nuevo',
    question: 'Canción o artista que SÍ o SÍ suena en una fiesta argentina a las 3 AM',
    answers: [
      { text: 'Los Palmeras (El Bombón Asesino)', points: 28, keywords: ['palmeras', 'bombon', 'cumbia'] },
      { text: 'Rodrigo / La Mona / Cuarteto', points: 22, keywords: ['rodrigo', 'cuarteto', 'mona', 'beso a beso', 'potro'] },
      { text: 'Los Auténticos Decadentes', points: 18, keywords: ['decadentes', 'guitarra', 'corazon', 'autenticos'] },
      { text: 'Gilda / Damas Gratis / Amar Azul', points: 15, keywords: ['gilda', 'damas gratis', 'amar azul', 'rafaga', 'nueva luna'] },
      { text: 'Karina / Ke Personajes / La Konga', points: 10, keywords: ['karina', 'ke personajes', 'konga', 'luck ra', 'q lokura'] },
      { text: 'Chayanne / Luis Miguel / Soda Stereo', points: 7, keywords: ['chayanne', 'luis miguel', 'soda', 'trenza', 'carnaval'] },
    ],
  },
  {
    id: 'ca-15',
    category: 'Cultura argentina',
    question: 'Corte o achura que no puede faltar en un buen asado',
    answers: [
      { text: 'Vacío', points: 28, keywords: ['vacio'] },
      { text: 'Asado de tira / Costilla', points: 24, keywords: ['tira', 'costilla', 'asado'] },
      { text: 'Chorizo (para el choripán)', points: 18, keywords: ['chorizo', 'choripan', 'chori'] },
      { text: 'Morcilla', points: 11, keywords: ['morcilla'] },
      { text: 'Entraña / Matambre', points: 10, keywords: ['entrana', 'entraña', 'matambre', 'bondiola'] },
      { text: 'Molleja / Chinchulín / Provoleta', points: 9, keywords: ['molleja', 'chinchulin', 'provoleta', 'achuras'] },
    ],
  },
  {
    id: 'ca-16',
    category: 'Vida cotidiana',
    question: 'Algo que siempre se pierde adentro de la casa',
    answers: [
      { text: 'Las llaves', points: 32, keywords: ['llaves', 'llave'] },
      { text: 'El control remoto de la tele', points: 26, keywords: ['control', 'remoto', 'tele'] },
      { text: 'El celular / cargador', points: 17, keywords: ['celular', 'cargador', 'telefono'] },
      { text: 'Los anteojos / lentes', points: 11, keywords: ['anteojos', 'lentes', 'gafas'] },
      { text: 'Una media (el par nunca aparece)', points: 8, keywords: ['media', 'medias', 'calcetin'] },
      { text: 'La tapa del tupper / encendedor', points: 6, keywords: ['tupper', 'tapa', 'encendedor', 'lapicera', 'colita'] },
    ],
  },
  {
    id: 'ca-17',
    category: 'Cultura argentina',
    question: 'Palabra o modismo bien argentino que un extranjero no entiende',
    answers: [
      { text: 'Boludo / Che', points: 30, keywords: ['boludo', 'che', 'chabon'] },
      { text: 'Chamuyo / Chamuyar', points: 20, keywords: ['chamuyo', 'chamuyar'] },
      { text: 'Quilombo', points: 17, keywords: ['quilombo', 'bardo'] },
      { text: 'Fiaca / Paja', points: 13, keywords: ['fiaca', 'paja', 'paja'] },
      { text: 'Bondi / Laburo / Guita', points: 12, keywords: ['bondi', 'laburo', 'guita', 'mango', 'birra'] },
      { text: 'Piola / Copado / Flashar', points: 8, keywords: ['piola', 'copado', 'flashar', 'grosso', 'manija'] },
    ],
  },
  {
    id: 'ca-18',
    category: 'Fiestas y Año Nuevo',
    question: 'Algo que decís justo después del brindis de las 12',
    answers: [
      { text: '¡Feliz Año Nuevo!', points: 36, keywords: ['feliz ano', 'feliz año', 'felicidades'] },
      { text: 'Por un año mejor / Con salud y trabajo', points: 24, keywords: ['salud', 'trabajo', 'mejor', 'plata', 'amor'] },
      { text: '¡Qué calor hace! / ¡Vamos afuera!', points: 14, keywords: ['calor', 'afuera', 'fuegos', 'cohetes'] },
      { text: '¿Quién manda el mensaje al grupo de la familia?', points: 11, keywords: ['mensaje', 'whatsapp', 'llamar', 'foto', 'selfie'] },
      { text: '¡Chin chin! / ¡Hasta el fondo!', points: 9, keywords: ['chin', 'fondo', 'salud', 'trago'] },
      { text: 'Che, sacá el helado / la mesa dulce', points: 6, keywords: ['helado', 'dulce', 'postre', 'musica', 'bailar'] },
    ],
  },
  {
    id: 'ca-19',
    category: 'Vida cotidiana',
    question: 'Algo que te saca de quicio cuando vas al supermercado',
    answers: [
      { text: 'Fila eterna en la caja (y una sola abierta)', points: 34, keywords: ['fila', 'cola', 'caja', 'esperar', 'cajera'] },
      { text: 'Los precios / Que aumentó todo', points: 24, keywords: ['precios', 'caro', 'aumento', 'plata', 'oferta'] },
      { text: 'Carrito con la rueda trabada', points: 17, keywords: ['carrito', 'changuito', 'rueda', 'trabada'] },
      { text: 'Olvidarte las bolsas reutilizables', points: 11, keywords: ['bolsa', 'bolsas'] },
      { text: 'Gente que deja el carrito atravesado en el pasillo', points: 8, keywords: ['pasillo', 'atravesado', 'gente', 'medio'] },
      { text: 'Que no tengan cambio / que falle el posnet', points: 6, keywords: ['cambio', 'posnet', 'tarjeta', 'codigo', 'stock'] },
    ],
  },
  {
    id: 'ca-20',
    category: 'Cultura argentina',
    question: 'Ídolo o personalidad argentina reconocida en todo el mundo',
    answers: [
      { text: 'Lionel Messi', points: 38, keywords: ['messi', 'lio', 'leo', 'pulga'] },
      { text: 'Diego Maradona', points: 28, keywords: ['maradona', 'diego', 'pelusa'] },
      { text: 'Papa Francisco', points: 13, keywords: ['papa', 'francisco', 'bergoglio'] },
      { text: 'Manu Ginóbili / Fangio / Del Potro', points: 8, keywords: ['ginobili', 'manu', 'fangio', 'del potro', 'sabatini', 'colapinto'] },
      { text: 'Charly García / Gustavo Cerati / Gardel', points: 7, keywords: ['charly', 'cerati', 'gardel', 'spinetta', 'piazzolla', 'bizarrap'] },
      { text: 'Ricardo Darín / Mafalda / Borges', points: 6, keywords: ['darin', 'mafalda', 'borges', 'evita', 'che guevara'] },
    ],
  },
  {
    id: 'ca-21',
    category: 'Vida cotidiana',
    question: 'Algo que hacés cuando se corta la luz en pleno verano',
    answers: [
      { text: 'Salir al balcón o vereda a mirar si los vecinos tienen luz', points: 31, keywords: ['vecinos', 'balcon', 'vereda', 'ventana', 'mirar'] },
      { text: 'Prender la linterna del celular o velas', points: 24, keywords: ['linterna', 'celular', 'vela', 'velas', 'luz'] },
      { text: 'Abanicarse y quejarse del calor', points: 16, keywords: ['calor', 'abanicar', 'aire', 'ventilador'] },
      { text: 'Llamar o reclamar a la empresa de luz', points: 12, keywords: ['reclamar', 'edesur', 'edenor', 'llamar', 'putear'] },
      { text: 'No abrir la heladera para que no pierda frío', points: 10, keywords: ['heladera', 'frio', 'freezer'] },
      { text: 'Ahorrar batería del celular', points: 7, keywords: ['bateria', 'cargar', 'wifi', 'datos'] },
    ],
  },
  {
    id: 'ca-22',
    category: 'Cultura argentina',
    question: 'Condimento o acompañamiento clásico de la milanesa',
    answers: [
      { text: 'Puré de papas', points: 31, keywords: ['pure', 'papa'] },
      { text: 'Papas fritas', points: 27, keywords: ['fritas', 'papas fritas'] },
      { text: 'Limón', points: 17, keywords: ['limon'] },
      { text: 'Salsa de tomate, jamón y queso (Napolitana)', points: 12, keywords: ['napolitana', 'queso', 'salsa', 'jamon'] },
      { text: 'Mayonesa / Ketchup / Mostaza', points: 7, keywords: ['mayonesa', 'ketchup', 'mostaza', 'aderezo'] },
      { text: 'Ensalada / Huevo frito a caballo', points: 6, keywords: ['ensalada', 'huevo', 'caballo', 'fideos'] },
    ],
  },
  {
    id: 'ca-23',
    category: 'Fiestas y Año Nuevo',
    question: 'Regalo clásico de emergencia cuando no sabés qué regalar',
    answers: [
      { text: 'Un vino o bebida', points: 29, keywords: ['vino', 'fernet', 'champagne', 'botella', 'bebida'] },
      { text: 'Medias / Ropa interior', points: 22, keywords: ['medias', 'ropa', 'remera', 'boxer'] },
      { text: 'Perfume / Desodorante / Crema', points: 18, keywords: ['perfume', 'colonia', 'crema', 'set'] },
      { text: 'Chocolates / Bombones', points: 14, keywords: ['chocolate', 'bombones', 'alfajores'] },
      { text: 'Taza / Mate / Termo', points: 10, keywords: ['taza', 'mate', 'termo', 'vaso'] },
      { text: 'Gift card / Plata en un sobre', points: 7, keywords: ['plata', 'sobre', 'gift', 'orden', 'vela'] },
    ],
  },
  {
    id: 'ca-24',
    category: 'Cultura argentina',
    question: 'Destino de vacaciones favorito de los argentinos en verano',
    answers: [
      { text: 'Mar del Plata / La Costa Atlántica', points: 35, keywords: ['mar del plata', 'mardel', 'costa', 'gesell', 'pinamar', 'san bernardo'] },
      { text: 'Córdoba (Carlos Paz / Sierras)', points: 24, keywords: ['cordoba', 'carlos paz', 'sierras', 'mina clavero'] },
      { text: 'Brasil (Florianópolis / Río / Buzios)', points: 18, keywords: ['brasil', 'florianopolis', 'rio', 'buzios', 'camboriu'] },
      { text: 'Bariloche / La Patagonia', points: 11, keywords: ['bariloche', 'patagonia', 'sur', 'san martin'] },
      { text: 'Uruguay (Punta del Este / Rocha)', points: 7, keywords: ['uruguay', 'punta del este', 'rocha', 'piriapolis'] },
      { text: 'Mendoza / Cataratas del Iguazú / Norte', points: 5, keywords: ['mendoza', 'iguazu', 'cataratas', 'salta', 'jujuy'] },
    ],
  },
  {
    id: 'ca-25',
    category: 'Vida cotidiana',
    question: 'Algo que hacés en el grupo de WhatsApp de la familia',
    answers: [
      { text: 'Silenciarlo por 1 año', points: 30, keywords: ['silenciar', 'mutear', 'ignorar', 'no leer'] },
      { text: 'Mandar stickers o imágenes de "Buen día"', points: 24, keywords: ['buen dia', 'stickers', 'piolin', 'imagenes', 'memes'] },
      { text: 'Organizar el asado o qué lleva cada uno', points: 19, keywords: ['asado', 'organizar', 'comida', 'domingo', 'fiestas'] },
      { text: 'Saludar por cumpleaños', points: 13, keywords: ['cumpleanos', 'cumpleaños', 'feliz cumple', 'saludar'] },
      { text: 'Mandar fotos de mascotas, sobrinos o viajes', points: 8, keywords: ['fotos', 'perro', 'sobrinos', 'hijos', 'viajes'] },
      { text: 'Reenviar cadenas o noticias falsas', points: 6, keywords: ['cadenas', 'noticias', 'audio', 'audios largos'] },
    ],
  },
  {
    id: 'ca-26',
    category: 'Cultura argentina',
    question: 'Juego de cartas o mesa clásico en juntadas argentinas',
    answers: [
      { text: 'Truco', points: 40, keywords: ['truco'] },
      { text: 'UNO', points: 19, keywords: ['uno'] },
      { text: 'Chinchón / Escoba de 15', points: 14, keywords: ['chinchon', 'escoba', 'casita', 'canasta'] },
      { text: 'TEG / Monopoly / Estanciero', points: 11, keywords: ['teg', 'monopoly', 'estanciero', 'juego de la vida'] },
      { text: 'Generala / Lotería / Bingo', points: 9, keywords: ['generala', 'dados', 'loteria', 'bingo', 'burako'] },
      { text: 'Dígalo con Mímica / Tutti Frutti / Pictionary', points: 7, keywords: ['mimica', 'tutti', 'pictionary', 'chancho'] },
    ],
  },
  {
    id: 'ca-27',
    category: 'Fiestas y Año Nuevo',
    question: 'Algo que siempre pasa el 31 de diciembre a la tarde antes de cenar',
    answers: [
      { text: 'Correr al súper o kiosco porque faltó hielo o algo', points: 32, keywords: ['hielo', 'super', 'comprar', 'falta', 'kiosco', 'ultimo momento'] },
      { text: 'Bañarse y apurarse a cambiar (alguien tarda horas)', points: 23, keywords: ['banarse', 'bañarse', 'cambiar', 'ropa', 'ducha', 'bano'] },
      { text: 'Prender el fuego del asado con calor infernal', points: 17, keywords: ['fuego', 'asado', 'parrilla', 'carbon'] },
      { text: 'Armar la mesa larga en el patio o living', points: 12, keywords: ['mesa', 'sillas', 'patio', 'mantel'] },
      { text: 'Poner a enfriar las bebidas / sidra', points: 10, keywords: ['enfriar', 'bebidas', 'heladera', 'freezer', 'sidra'] },
      { text: 'Mandar saludos anticipados antes de que colapse todo', points: 6, keywords: ['saludos', 'mensajes', 'whatsapp', 'llamar'] },
    ],
  },
  {
    id: 'ca-28',
    category: 'Cultura argentina',
    question: 'Golosina o alfajor clásico de kiosco argentino',
    answers: [
      { text: 'Alfajor (Guaymallén, Jorgito, Capitán, Havanna)', points: 34, keywords: ['alfajor', 'guaymallen', 'jorgito', 'capitan', 'havanna', 'fulbito'] },
      { text: 'Mantecol / Marroc', points: 20, keywords: ['mantecol', 'marroc', 'bon o bon'] },
      { text: 'Bon o Bon', points: 16, keywords: ['bon o bon', 'bonobon'] },
      { text: 'Tita / Rhodesia', points: 12, keywords: ['tita', 'rhodesia'] },
      { text: 'Flynn Paff / Sugus / Palitos de la selva', points: 10, keywords: ['flynn', 'sugus', 'palitos', 'caramelos', 'pico dulce'] },
      { text: 'Chocotorta / Bananita Dolca / Turrón', points: 8, keywords: ['bananita', 'dolca', 'turron', 'kinder', 'rocklets', 'bocadito'] },
    ],
  },
]
