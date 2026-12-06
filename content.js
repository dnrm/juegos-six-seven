// Edit freely. Each question is completed as: "¿Quién es más probable que ___?"
// Keep 30+ per level so a 10-round game (30 questions) never repeats.
const QUESTIONS = {
  suave: [
    'se quede dormido en su propia fiesta',
    'se pierda usando Google Maps',
    'llore viendo una película animada',
    'adopte diez gatos',
    'cante en un karaoke sin que nadie se lo pida',
    'se tropiece en público y finja que no pasó nada',
    'hable dormido',
    'se coma algo que se cayó al piso',
    'se ponga a bailar sin música',
    'se duerma en el cine',
    'se vuelva influencer de comida',
    'gane un concurso de comer tacos',
    'le hable a su planta como si fuera una persona',
    'se ría de su propio chiste antes de terminarlo',
    'tenga una colección rara de algo',
    'se emocione más que los niños en Disney',
    'llegue con regalo a una fiesta sin regalos',
    'salude a alguien que no lo estaba saludando a él',
    'se aprenda la coreografía completa de una canción',
    'ponga alarmas cada cinco minutos y no se levante con ninguna',
    'le ponga nombre a su coche',
    'termine viendo videos de gatitos a las 3 de la mañana',
    'se queme con la pizza por no esperar',
    'se ofrezca a lavar los platos en casa ajena',
    'se disfrace en Halloween con más esfuerzo que nadie',
    'se pierda en un centro comercial',
    'pida lo mismo de siempre en el restaurante',
    'mande buenos días al grupo de la familia',
    'llore en una boda aunque no conozca a los novios',
    'gane un reality de cocina',
    'tenga una playlist para cada estado de ánimo',
    'adopte al perro de la calle que lo siguió'
  ],
  medio: [
    'se haga famoso en TikTok por accidente',
    'mande un mensaje al grupo equivocado',
    'se coma la comida de otro del refri',
    'llegue tarde a su propia boda',
    'sobreviva a un apocalipsis zombie',
    'gaste todo su sueldo en un solo día',
    'se ría en el momento menos apropiado',
    'se haga millonario',
    'termine en la cárcel por algo ridículo',
    'olvide el cumpleaños de su mejor amigo',
    'se case con alguien que conoció en una app',
    'se vuelva vegano y lo diga cada cinco minutos',
    'pierda su celular en una fiesta',
    'se una a una secta sin darse cuenta',
    'responda un mensaje tres días después',
    'se tatúe algo de lo que se arrepienta',
    'sea el primero en irse de la fiesta',
    'sea el último en irse de la fiesta',
    'se invente una excusa para no ir al trabajo',
    'pelee con un desconocido en internet',
    'se vaya de viaje sin avisar a nadie',
    'tenga un diario secreto',
    'diga "ya voy" cuando ni se ha bañado',
    'se haga un corte de pelo desastroso',
    'compre algo inútil en un infomercial',
    'se quede atorado en un elevador',
    'cuente un chisme que le pidieron guardar',
    'gane un reality show',
    'mande un audio de 10 minutos',
    'renuncie a su trabajo por un mensaje de texto',
    'se haga pasar por otra persona para salir de un problema',
    'tenga una cuenta falsa en redes sociales'
  ],
  picante: [
    'tenga un crush en alguien de este cuarto',
    'regrese con su ex después de jurar que nunca lo haría',
    'haya stalkeado a su ex esta semana',
    'tenga una conversación que borraría si le revisan el celular',
    'haya mentido en este mismo juego',
    'se haya besado con alguien en una fiesta y no se acuerde',
    'mande un mensaje atrevido a la persona equivocada',
    'tenga un secreto que nadie aquí conoce',
    'haya fingido estar enfermo para no ver a alguien',
    'se enamore de su mejor amigo',
    'rompa su regla de "nunca saldría con alguien así"',
    'haya ghosteado a alguien que le gustaba de verdad',
    'diga "te amo" primero',
    'tenga a alguien en "visto" ahora mismo',
    'haya revisado el celular de su pareja',
    'tenga más de una persona "en espera"',
    'llore por amor esta semana',
    'haya tenido una cita a ciegas que terminó en desastre',
    'se haya ido de una cita por la puerta de atrás',
    'le escriba a su ex a las 2 de la mañana',
    'tenga una app de citas instalada ahora mismo',
    'confiese algo que nunca le ha dicho a nadie',
    'haya dicho una mentira enorme para impresionar a alguien',
    'sepa un secreto de alguien de este grupo',
    'haya salido con dos personas al mismo tiempo',
    'se arrepienta de una ruptura',
    'haya mandado una foto que todavía le da pena',
    'tenga el historial de búsqueda más comprometedor',
    'le guste en secreto el ex de un amigo',
    'termine una relación por mensaje',
    'haya tenido un amor de verano que no superó',
    'sea el más celoso del grupo'
  ]
};

// Censo de amigos: open questions everyone answers in secret. 10+ per level (max 10 rounds).
const CENSUS_QUESTIONS = {
  suave: [
    '¿Cuál es tu comida favorita de toda la vida?',
    '¿Qué caricatura veías de niño sin falta?',
    '¿Qué superpoder elegirías?',
    '¿Cuál es tu canción para cantar en la regadera?',
    '¿Qué harías con un día libre sin celular?',
    '¿A qué lugar del mundo te irías mañana mismo?',
    '¿Qué animal serías?',
    '¿Cuál es tu antojo de medianoche?',
    '¿Qué querías ser de grande cuando eras niño?',
    '¿Cuál es tu emoji más usado?',
    '¿Qué película podrías ver mil veces?',
    '¿Qué talento inútil tienes?'
  ],
  medio: [
    '¿Qué es lo más tonto en lo que has gastado dinero?',
    '¿Cuál fue tu apodo más vergonzoso?',
    '¿Cuál es la peor excusa que has dado para no ir a algo?',
    '¿Qué es lo más raro que has comido?',
    '¿Cuál es tu placer culpable?',
    '¿Qué es lo más ridículo que has buscado en Google?',
    '¿Cuál fue tu peor corte de pelo?',
    '¿Qué es lo más vergonzoso que te ha pasado en público?',
    '¿Qué app usas más de lo que admitirías?',
    '¿Cuál ha sido tu peor trabajo?',
    '¿Qué mentira piadosa dices seguido?',
    '¿Cuál es la cosa más infantil que todavía haces?'
  ],
  picante: [
    '¿Cuál fue tu peor cita?',
    '¿Qué es lo más atrevido que has hecho por amor?',
    '¿Qué es lo que nunca le contarías a tu mamá?',
    '¿Cuál es tu red flag más grande?',
    '¿Qué es lo más loco que has hecho en una fiesta?',
    '¿Cuál es la peor frase para ligar que has usado?',
    '¿Qué secreto guardas de tu adolescencia?',
    '¿Qué es lo más celoso que has hecho?',
    '¿Cuál es el mensaje que más te arrepientes de haber mandado?',
    '¿Qué es lo primero que te fijas en alguien que te gusta?',
    '¿Cuál fue tu ruptura más dramática?',
    '¿Qué es lo más vergonzoso que tienes en tu galería?'
  ]
};

// Duelo de ingenio: prompts two players answer with something funny. Sentence-style, no question needed.
const DUEL_PROMPTS = {
  suave: [
    'El peor nombre para un perro',
    'Lo que nunca debes decir en una primera cita con tu abuela',
    'Un sabor de helado que nadie pidió',
    'El título de la película de tu vida',
    'Lo que haría un gato si fuera presidente',
    'El peor regalo de cumpleaños posible',
    'Una mala idea para un parque de diversiones',
    'Lo que diría tu planta si pudiera hablar',
    'El nombre de una banda de rock formada por abuelitas',
    'Un superpoder completamente inútil',
    'Lo que encontrarías en el bolsillo de un pirata',
    'La peor clase que podrían enseñar en la escuela',
    'Lo primero que harías si fueras invisible un día',
    'Un nuevo deporte olímpico que debería existir',
    'El peor lugar para quedarse dormido',
    'Una frase que diría un robot con depresión',
    'El ingrediente secreto de la salsa de la abuela',
    'Un mal eslogan para una pizzería',
    'Lo que realmente hay dentro de una piñata',
    'La peor canción para el primer baile de una boda',
    'Un invento que solucionaría un problema que nadie tiene',
    'Lo que piensan las palomas de nosotros',
    'El nombre de un restaurante de comida para fantasmas',
    'Una regla nueva para el Monopoly',
    'Lo que dice tu refri cuando lo abres a las 3 a.m.'
  ],
  medio: [
    'Lo peor que puedes escuchar en una entrevista de trabajo',
    'Lo que nunca debes poner en tu perfil de una app de citas',
    'Una mala excusa para llegar tarde al trabajo',
    'El peor mensaje para mandar al grupo de la familia',
    'Lo que nadie quiere escuchar de su dentista',
    'Un mal consejo para una boda',
    'Lo que realmente significa "ahorita voy"',
    'La peor frase para romper el hielo',
    'Lo que haría tu ex si ganara la lotería',
    'Una mala razón para renunciar',
    'Lo último que quieres oír del piloto del avión',
    'El peor nombre para un bar',
    'El chisme más aburrido del mundo',
    'Una señal de que la fiesta ya se acabó',
    'Lo que no debes decir en el velorio',
    'El peor tatuaje para hacerte con tu pareja',
    'Lo que el GPS debería decir cuando te pierdes',
    'La verdadera razón por la que nadie contesta llamadas',
    'Un mal momento para decir "te amo"',
    'Lo que dice la gente en el gimnasio cuando no hay nadie',
    'La peor reseña de cinco estrellas',
    'Lo que pasa en el grupo de WhatsApp de los vecinos',
    'Un mal título para tu autobiografía',
    'Lo que no quieres encontrar en el historial de tu papá',
    'La peor forma de pedir aumento'
  ],
  picante: [
    'Lo que nunca debes gritar en la cama',
    'El peor apodo de cariño posible',
    'Lo que realmente pensaste en tu primera cita',
    'Lo que no debes decir después de un beso',
    'El peor lugar para una cita romántica',
    'Lo que escribirías borracho a tu ex a las 3 a.m.',
    'La peor confesión para hacer en Año Nuevo',
    'El nombre de un perfume que huele a mala decisión',
    'Lo que haría tu crush si supiera lo que piensas',
    'Una regla secreta para sobrevivir a una relación',
    'Lo que nadie admite que hace en la regadera',
    'El peor mensaje para recibir de "número desconocido"',
    'La verdadera razón de tu última ruptura',
    'Lo que diría tu cama si pudiera hablar',
    'El peor juguete para una despedida de soltera',
    'Lo que no debes decir cuando conoces a tus suegros',
    'Una mala frase para ligar en un funeral',
    'El peor secreto para descubrir en una boda',
    'Lo que realmente pasa en un viaje de solteros',
    'La peor canción para un momento romántico',
    'Lo que está prohibido hacer en la primera cita',
    'Lo que encontrarías en la mesita de noche de tu jefe',
    'Una mentira que todos dicen en las apps de citas',
    'El peor regalo de aniversario',
    'Lo que no quieres que tu mamá lea en tu celular'
  ]
};

// Generador de excusas: an awkward situation everyone must excuse themselves from. Second person, past tense.
const EXCUSES = {
  suave: [
    'Llegaste tres horas tarde a tu propia boda',
    'Te quedaste dormido en tu propia presentación',
    'Te comiste el pastel de cumpleaños antes de la fiesta',
    'Olvidaste el nombre de tu mejor amigo al presentarlo',
    'Llegaste en pijama a una junta importante',
    'Rompiste el florero favorito de tu abuela',
    'Saludaste de mano a alguien que te iba a abrazar',
    'Le cantaste "Las mañanitas" a la persona equivocada',
    'Te encontraron hablando solo en el elevador',
    'Llevaste ensalada a una carne asada',
    'Te perdiste en tu propio edificio',
    'Contestaste "tú también" cuando el mesero dijo "buen provecho"'
  ],
  medio: [
    'Le diste like a una foto de tu ex de 2018',
    'Gastaste todo el presupuesto de la empresa en LEGO',
    'Mandaste un meme al grupo del trabajo en vez de al de amigos',
    'Tu jefe te vio en la playa el día que te reportaste enfermo',
    'Dejaste la cámara prendida en una videollamada mientras comías',
    'Te descubrieron usando la cuenta de Netflix de tu ex',
    'Llegaste a la boda de tu prima con el mismo vestido que la novia',
    'Tu mamá encontró tu historial de búsqueda',
    'Roncaste en plena junta con el director general',
    'Le dijiste "te amo" a tu jefe al colgar la llamada',
    'Te vieron saliendo del cine con alguien que no era tu pareja',
    'Reenviaste un audio criticando a alguien… a ese alguien'
  ],
  picante: [
    'Te equivocaste de nombre en plena cita romántica',
    'Tus suegros te encontraron en ropa interior en su cocina',
    'Le escribiste a tu ex a las 3 a.m. "¿estás despierto?"',
    'Te cacharon stalkeando el Instagram de tu crush… desde su cuenta',
    'Llegaste a casa a las 6 a.m. con la camisa de otra persona',
    'Tu pareja encontró un chat tuyo llamado "Plan B"',
    'Te fuiste de la fiesta con el ex de tu mejor amiga',
    'Despertaste en una boda que no era de nadie que conocieras',
    'Tu foto de perfil de la app de citas apareció en el grupo familiar',
    'Le diste "me encanta" a tu propia foto en traje de baño',
    'Tu jefe escuchó tu nota de voz describiendo tu cita de anoche',
    'Te cacharon besándote con alguien en la boda de tu ex'
  ]
};

// La peor respuesta: "Who: message" chats; players write the worst possible reply.
const WORST_CHATS = {
  suave: [
    'Tu abuela: Mijo, ¿ya comiste?',
    'Tu mamá: ¿A qué hora llegas a cenar?',
    'Tu vecino: Oye, creo que tu perro se metió a mi casa',
    'Servicio al cliente: Gracias por llamar, ¿en qué le puedo ayudar?',
    'Tu amigo: ¿Me puedes prestar 200 pesos?',
    'Tu maestra: ¿Por qué no entregaste la tarea?',
    'Tu papá: ¿Cómo se manda una foto por WhatsApp?',
    'El repartidor: Ya estoy afuera de tu casa',
    'Tu hermano: ¿Quién se acabó mi cereal?',
    'Tu doctor: Ya tengo los resultados de tus análisis',
    'Tu tía: ¿Y para cuándo la boda?',
    'Tu amigo: Estoy muy triste, ¿podemos hablar?'
  ],
  medio: [
    'Tu pareja: Tenemos que hablar de nuestra relación',
    'Reclutador: ¿Por qué deberíamos contratarte?',
    'Tu jefe: ¿Puedes pasar a mi oficina un momento?',
    'Tu cita: Me la pasé muy bien hoy, ¿nos vemos otra vez?',
    'Tu mamá: Encontré algo en tu cuarto…',
    'Tu casero: La renta venció hace una semana',
    'Tu mejor amigo: Me voy a casar y quiero que seas mi padrino',
    'Policía: ¿Sabe por qué lo detuve?',
    'Tu suegra: ¿Qué te pareció mi comida?',
    'Recursos Humanos: Recibimos una queja sobre ti',
    'Tu ex: Hola, ¿cómo has estado?',
    'Tu amiga: ¿Cómo me veo con este corte de pelo?'
  ],
  picante: [
    'Tu pareja: ¿Quién es esa persona que te escribe a las 2 a.m.?',
    'Tu crush: Oye, ¿te gusto?',
    'Tu cita: ¿Quieres subir a mi departamento?',
    'Tu ex: Te extraño',
    'Tu pareja: Creo que estoy embarazada',
    'Tu suegro: ¿Cuáles son tus intenciones con mi hija?',
    'Tu pareja: ¿Me estás engañando?',
    'Número desconocido: Sé lo que hiciste el sábado',
    'Tu cita: Te tengo que confesar algo: estoy casado',
    'Tu pareja: ¿Soy el mejor que has tenido?',
    'Tu mejor amigo: Me besé con tu ex',
    'Tu jefe: ¿Por qué llegaste con la misma ropa de ayer?'
  ]
};

// Impostor: [word, similar word]. Each round one side goes to everyone, the other to the impostor.
const WORD_PAIRS = [
  ['Playa', 'Alberca'], ['Café', 'Té'], ['Perro', 'Lobo'], ['Pizza', 'Hamburguesa'], ['Avión', 'Helicóptero'],
  ['Guitarra', 'Violín'], ['Doctor', 'Enfermero'], ['Cine', 'Teatro'], ['Leche', 'Yogur'], ['Sol', 'Luna'],
  ['Montaña', 'Volcán'], ['Tren', 'Metro'], ['Taco', 'Burrito'], ['Gato', 'Tigre'], ['Lápiz', 'Pluma'],
  ['Cerveza', 'Vino'], ['Navidad', 'Año Nuevo'], ['Bicicleta', 'Patineta'], ['Libro', 'Revista'], ['Fútbol', 'Basquetbol'],
  ['Zapato', 'Sandalia'], ['Chocolate', 'Dulce de leche'], ['Hospital', 'Farmacia'], ['Boda', 'Bautizo'], ['Mar', 'Lago'],
  ['Policía', 'Bombero'], ['Manzana', 'Pera'], ['Celular', 'Tablet'], ['Netflix', 'YouTube'], ['Almohada', 'Cobija'],
  ['Mariachi', 'Banda'], ['Tequila', 'Mezcal'], ['Paraguas', 'Impermeable'], ['Gimnasio', 'Spa'], ['Cumpleaños', 'Graduación'],
  ['Ajedrez', 'Damas chinas'], ['Fantasma', 'Zombi'], ['Escuela', 'Universidad'], ['Supermercado', 'Mercado'], ['Elote', 'Esquite'],
  ['Torta', 'Sándwich'], ['Delfín', 'Tiburón'], ['Karaoke', 'Concierto'], ['Uber', 'Taxi'], ['Instagram', 'TikTok'],
  ['Tatuaje', 'Piercing'], ['Hielo', 'Nieve'], ['Sofá', 'Cama'], ['Pirata', 'Vaquero'], ['Rey', 'Presidente']
];

// Opinión impopular: "Una opinión impopular sobre ___".
const OPINION_TOPICS = {
  suave: ['la comida', 'las películas', 'la música', 'los animales', 'las vacaciones', 'los deportes', 'la Navidad', 'el café', 'la escuela', 'las series', 'los videojuegos', 'el clima'],
  medio: ['el trabajo', 'las redes sociales', 'las bodas', 'los gimnasios', 'el dinero', 'las fiestas', 'la familia', 'los audios de WhatsApp', 'las citas', 'los famosos', 'la moda', 'los cumpleaños'],
  picante: ['las parejas', 'los ex', 'el amor', 'las apps de citas', 'la fidelidad', 'los celos', 'la amistad', 'el matrimonio', 'la gente de esta sala', 'el alcohol', 'la primera cita', 'los hombres y las mujeres']
};

// Red Flag: "Crea el perfil de citas de ___".
const DATING_THEMES = {
  suave: ['un vampiro de 600 años', 'tu abuelita', 'un robot de cocina', 'un pirata jubilado', 'un unicornio', 'un fantasma tímido', 'el perro del vecino', 'un mago de fiestas infantiles', 'un astronauta recién llegado', 'una sirena que odia el agua', 'un dinosaurio vegetariano', 'el villano de una telenovela'],
  medio: ['un influencer de criptomonedas', 'un coach de vida', 'tu persona ideal', 'un DJ de bodas', 'alguien que conociste en el gimnasio', 'un tiktoker de 45 años', 'un político en campaña', 'un vendedor de tiempos compartidos', 'un actor de comerciales', 'un chef con mucho ego', 'un youtuber de conspiraciones', 'un mesero que te reconoce'],
  picante: ['alguien que acaba de salir de la cárcel', 'tu crush de la secundaria', 'un sugar daddy', 'alguien recién divorciado', 'un stripper retirado', 'un líder de secta', 'alguien casado que "ya se va a separar"', 'tu versión de dentro de 20 años', 'el ex que nunca superaste', 'alguien que conociste a las 3 a.m.', 'un ex de alguien en esta sala', 'alguien que vive con su mamá a los 40']
};

// Video de disculpa: the scandal, and the phrases the apology must include.
const CONTROVERSIES = [
    'Te expusieron por calentar café de especialidad en el microondas.',
    'Se filtró que le pones piña a la pizza y además la mojas en café.',
    'Te cacharon dando like a una foto de tu ex de 2014 a las 3 a.m.',
    'Encontraron un video tuyo aplaudiendo cuando aterrizó el avión.',
    'Se descubrió que llevas 6 años sin regresar un tupper prestado.',
    'Te grabaron diciéndole “igualmente” al mesero que te dijo “buen provecho”.',
    'Publicaste una reseña de una estrella a un restaurante porque te sirvieron muy rápido.',
    'Se supo que le contaste el final de una serie a tu abuela.',
    'Te descubrieron usando la contraseña del Wi-Fi del vecino desde hace 3 años.',
    'Un exempleado reveló que respondes los correos con “ok.” con punto.',
    'Te cacharon reciclando un regalo de cumpleaños… a la misma persona que te lo dio.',
    'Se filtró un audio tuyo de 9 minutos que pudo ser un mensaje de texto.',
    'Te vieron poniendo ketchup a unos tacos al pastor.',
    'Se descubrió que pausas las películas para explicar lo que acaba de pasar.',
    'Admitiste en un en vivo que nunca has visto a tu propio perro como “tu hijo”.',
    'Te grabaron saludando a alguien que no te estaba saludando a ti.',
    'Se supo que dejas en visto a tu mamá pero le contestas a la pizzería.',
    'Encontraron fotos tuyas usando calcetines con sandalias en una boda.',
    'Te cacharon fingiendo que hablabas por teléfono para no saludar a un conocido.',
    'Revelaron que te comiste la comida etiquetada de alguien más en el refri de la oficina.',
    'Se viralizó un video tuyo cantando mal el himno en un partido.',
    'Te descubrieron pidiendo agua del grifo en un restaurante con estrella Michelin y quejándote.',
    'Se supo que siempre dices “ya casi llego” cuando apenas te estás bañando.',
    'Te cacharon reclamándole a un niño por ganarte en el Uno.'
];
const APOLOGY_PHRASES = [
    'He estado reflexionando mucho.', 'Esto no es quién soy.', 'Me hago responsable.',
    'Hola a todos, este video es diferente.', 'No voy a poner excusas, pero…', 'Estoy en un proceso de aprendizaje.',
    'Mi intención nunca fue lastimar a nadie.', 'Me alejé de las redes un tiempo para sanar.', 'He hablado con las partes involucradas.',
    'Esto es muy difícil para mí.', 'Prometo ser una mejor versión de mí.', 'No es lo que parece.',
    'Mi equipo y yo hemos tomado acciones.', 'Gracias a los que me apoyaron incondicionalmente.', 'Fue un error de juicio.'
];

const INTENSITIES = [
  { id: 'suave', label: 'Suave', hint: 'Preguntas tiernas, para cualquier grupo' },
  { id: 'medio', label: 'Medio', hint: 'Chistosas, un poquito comprometedoras' },
  { id: 'picante', label: 'Picante', hint: 'Personales, profundas y atrevidas' }
];

// Exactly 8: one per wheel slice.
const CHALLENGES = [
  { label: 'Baile', text: 'Baila 15 segundos sin música' },
  { label: 'Historia', text: 'Cuenta tu historia más vergonzosa' },
  { label: 'Imitación', text: 'Imita a alguien del grupo hasta que adivinen quién es' },
  { label: 'Canta', text: 'Canta el coro de una canción a todo pulmón' },
  { label: 'Acento', text: 'Habla con un acento ridículo hasta la siguiente ruleta' },
  { label: 'Sentadillas', text: 'Haz 10 sentadillas diciendo el abecedario' },
  { label: 'Amor', text: 'Declárale tu amor de telenovela a un objeto' },
  { label: 'Galería', text: 'Enseña la última foto de tu galería' }
];

module.exports = { QUESTIONS, CENSUS_QUESTIONS, DUEL_PROMPTS, EXCUSES, WORST_CHATS, WORD_PAIRS, OPINION_TOPICS, DATING_THEMES, INTENSITIES, CHALLENGES, CONTROVERSIES, APOLOGY_PHRASES };
