// Contenidos que los dueños pueden cambiar desde el panel. Los usan la web (al generarse y al abrirse) y el CRM.
// Entre llaves van datos que se repiten: {hora_salida} se reemplaza en todos los textos. Vacío = vuelve al original.
const t = (clave, texto, original, extra) => ({ clave, texto, original, ...extra });
const largo = { tipo: 'largo', ancho: 'completo' },
  entero = { ancho: 'completo' },
  foto = (clave, texto, original) => ({ clave, texto, original, tipo: 'foto', ancho: 'completo' });
const SI_NO = [
  ['si', 'Sí'],
  ['no', 'No'],
];
const ESCALERA = 'Acceso por escalera',
  PLANTA_BAJA = 'En planta baja';
const habitacion = (n, titulo, personas, detalle, acceso) => {
  const k = 'hab' + n.replace('/', '');
  return {
    id: k,
    titulo: `Habitación ${n}`,
    campos: [
      t(k + '_visible', 'Mostrar en la web', 'si', { opciones: SI_NO }),
      t(k + '_personas', 'Personas', personas),
      t(k + '_titulo', 'Tipo', titulo, entero),
      t(k + '_acceso', 'Acceso', acceso, entero),
      t(k + '_detalle', 'Descripción', detalle, largo),
      {
        clave: k + '_fotos',
        texto: 'Fotos',
        original: '',
        tipo: 'fotos',
        ancho: 'completo',
        ayuda: 'La primera es la portada. Si no agregás ninguna, quedan las actuales.',
      },
    ],
  };
};
const paso = (n, hora, titulo, texto, img) => [
  t(`dia${n}_hora`, `Momento ${n}: hora`, hora),
  t(`dia${n}_titulo`, 'Título', titulo),
  t(`dia${n}_texto`, 'Texto', texto, largo),
  foto(`dia${n}_foto`, 'Foto', img),
];
const dato = (n, valor, texto) => [t(`dato${n}_valor`, `Dato ${n}`, valor), t(`dato${n}_texto`, 'Detalle', texto)];
const servicio = (n, titulo, texto, img, fotos) => [
  t(`servicio${n}_titulo`, `Servicio ${n}`, titulo),
  t(`servicio${n}_texto`, 'Detalle', texto),
  foto(`servicio${n}_foto`, 'Foto', img),
  {
    clave: `servicio${n}_fotos`,
    texto: 'Galería que se abre al tocarla',
    original: fotos.map((x) => `imagenes/${x}.webp`).join('\n'),
    tipo: 'fotos',
    ancho: 'completo',
  },
];

export const GRUPOS = [
  {
    id: 'aviso',
    titulo: 'Aviso destacado',
    ayuda: 'Una franja arriba de todo. Sirve para avisar fechas completas o cierres.',
    campos: [t('aviso_activo', 'Mostrar', 'no', { opciones: SI_NO }), t('aviso_texto', 'Texto', '', { ...entero, max: 160 })],
  },
  {
    id: 'horarios',
    titulo: 'Horarios',
    ayuda: 'Cambian en todos los textos donde aparecen.',
    campos: [
      t('hora_ingreso', 'Ingreso, desde las', '13'),
      t('hora_salida', 'Salida, hasta las', '10'),
      t('desayuno_desde', 'Desayuno, desde las', '9'),
      t('desayuno_hasta', 'Desayuno, hasta las', '12'),
      t('desayuno_temprano', 'Desayuno pedido antes, desde las', '8'),
      t('bar_desde', 'Bar, desde las', '10'),
      t('bar_hasta', 'Bar, hasta las', '22'),
      t('hora_reserva', 'La reserva se guarda hasta las', '19'),
      t('horarios_titulo', 'Título del recuadro destacado', 'Llegá antes o quedate después, sin costo', entero),
      t(
        'horarios_texto',
        'Texto del recuadro destacado',
        'El horario de ingreso es a las {hora_ingreso} hs y el de egreso a las {hora_salida} hs. Si llegan antes pueden esperar en nuestro parque ({parque} m²), sin ningún problema ni costo adicional, hasta que la habitación esté lista. Lo mismo si por horario de viaje deben quedarse más tiempo el día que se retiran, incluso por la tarde. Lo importante para nosotros es que la habitación se ocupe y/o libere en los horarios indicados para poder prepararla. El resto de la posada está a vuestra disposición durante ambos días.',
        largo,
      ),
    ],
  },
  {
    id: 'contacto',
    titulo: 'Contacto y redes',
    campos: [
      t('whatsapp', 'WhatsApp de consultas', '5493424449203', { ayuda: 'Solo números, con 54 9 adelante' }),
      t('whatsapp2', 'WhatsApp alternativo', '5493425424502'),
      t('telefono', 'Teléfono fijo', '(03544) 47-2460'),
      t('correo', 'Correo', 'posada.don.angel@gmail.com', { tipo: 'email' }),
      t('instagram', 'Usuario de Instagram', 'posada.donangel'),
      t('facebook', 'Usuario de Facebook', 'posada.don.angel'),
      t('direccion', 'Dirección', 'Bv. Maestro Tomás Hernán Cortés 1875', entero),
      t('mapa', 'Enlace de Google Maps', 'https://maps.app.goo.gl/QmVCSHBfhXVkMywy6', { tipo: 'url', ancho: 'completo' }),
      t(
        'resenas',
        'Enlace para leer las opiniones de Google',
        'https://search.google.com/local/reviews?placeid=ChIJm5W3Z9clLZQRed3QqUysnjE',
        { tipo: 'url', ancho: 'completo' },
      ),
      t(
        'resena_nueva',
        'Enlace para dejar una reseña en Google',
        'https://search.google.com/local/writereview?placeid=ChIJm5W3Z9clLZQRed3QqUysnjE',
        { tipo: 'url', ancho: 'completo' },
      ),
      t('agenda', 'Enlace a la agenda oficial de espectáculos', 'https://cordobaturismo.gov.ar/eventos/', {
        tipo: 'url',
        ancho: 'completo',
      }),
    ],
  },
  {
    id: 'portada',
    titulo: 'Portada',
    campos: [
      t('portada_titulo', 'Título', 'Las sierras, el río y tiempo para descansar.', entero),
      t(
        'portada_texto',
        'Texto',
        'Hostería familiar en Mina Clavero, a cinco cuadras del centro y con sendero propio al río.',
        largo,
      ),
      t('portada_tarde', 'Frase del atardecer', 'Quedate a ver cómo cae la tarde.', {
        ancho: 'completo',
        ayuda: 'Aparece al deslizar, cuando la foto pasa a la tarde.',
      }),
      t('portada_modo', 'Qué se ve', 'tarde', {
        ancho: 'completo',
        opciones: [
          ['tarde', 'La pileta, del día al atardecer'],
          ['fotos', 'Fotos que se alternan'],
        ],
      }),
      {
        clave: 'portada_fotos',
        texto: 'Fotos',
        tipo: 'fotos',
        ancho: 'completo',
        original: ['pileta', 'atardecer', 'terraza', 'rio'].map((x) => `imagenes/portada-${x}.webp`).join('\n'),
        ayuda: 'Se usan si elegís «Fotos que se alternan». Mejor apaisadas y de buen tamaño.',
      },
    ],
  },
  {
    id: 'datos',
    titulo: 'Datos principales',
    ayuda: 'Los cinco datos que se ven debajo de la portada.',
    campos: [
      t('parque', 'Superficie del parque, en m²', '3000', {
        ancho: 'completo',
        ayuda: 'Cambia en todos los textos donde aparece.',
      }),
      ...dato(1, '200 m', 'al río, por un sendero interno'),
      ...dato(2, '5 cuadras', 'del centro de Mina Clavero'),
      ...dato(3, '930 m', 'sobre el nivel del mar'),
      ...dato(4, '{parque} m²', 'de parque, con vista a las Sierras Grandes'),
      ...dato(5, 'Desde 1995', 'atendida por sus dueños'),
    ],
  },
  {
    id: 'posada',
    titulo: 'La posada',
    campos: [
      t('posada_titulo', 'Título', 'Nos encanta recibir gente. Lo hacemos en familia desde 1995.', entero),
      t(
        'posada_texto1',
        'Primer párrafo',
        'Estamos a 930 metros sobre el nivel del mar, en una zona muy tranquila del pueblo. Desde el parque se ve una de las mejores postales de las Sierras Grandes.',
        largo,
      ),
      t(
        'posada_texto2',
        'Segundo párrafo',
        'Es un lugar pensado para mirar la puesta del sol, escuchar los pájaros y el agua entre las rocas. La posada funcionó entre 1995 y 2002, y volvió a abrir en diciembre de 2012, siempre atendida por sus dueños.',
        largo,
      ),
    ],
  },
  {
    id: 'dia',
    titulo: 'Un día en la posada',
    campos: [
      ...paso(
        1,
        'De {desayuno_desde} a {desayuno_hasta}',
        'Desayuno serrano libre',
        'Pan de campo, facturas y criollitos de horno a leña. Las mermeladas las hacemos nosotros, con fruta propia. Está incluido en la estadía.',
        'imagenes/dia-desayuno.webp',
      ),
      ...paso(
        2,
        'A la mañana',
        'Bajar al río caminando',
        'Un sendero interno llega al río Mina Clavero en unos 200 metros. No hace falta sacar el auto.',
        'imagenes/dia-rio.webp',
      ),
      ...paso(
        3,
        'A la tarde',
        'Pileta, terraza y parque',
        'Reposeras, sombrillas y más de {parque} m² de parque arbolado. El bar atiende de {bar_desde} a {bar_hasta}.',
        'imagenes/dia-terraza.webp',
      ),
      ...paso(
        4,
        'A la noche',
        'Asado bajo las estrellas',
        'Hay asadores, fogón para estaca o disco y un anafe. Nosotros prestamos la vajilla; vos traés la carne y la leña.',
        'imagenes/dia-noche.webp',
      ),
    ],
  },
  {
    id: 'habitaciones',
    titulo: 'Habitaciones: texto general',
    campos: [
      t(
        'hab_texto',
        'Introducción',
        'Para una persona o para una familia de siete, todas con baño privado. Decinos cuántos son y te marcamos las que sirven.',
        largo,
      ),
      t(
        'hab_incluye',
        'Todas incluyen',
        'Baño privado completo\nSmart TV de 32"\nWiFi\nCalefacción y ventilador de techo\nPlacar amplio\nRopa blanca, toallas y toallones\nArtículos de tocador\nLuz de emergencia',
        { ...largo, ayuda: 'Una por renglón' },
      ),
    ],
  },
  habitacion('1', 'Doble', '2', 'Cama matrimonial.', ESCALERA),
  habitacion('2/3', 'Familiar en dos niveles', '5', '', ESCALERA),
  habitacion('4', 'Dos ambientes', '4', 'Uno con matrimonial y otro con dos camas simples.', ESCALERA),
  habitacion('5', 'Triple', '3', 'Matrimonial y simple, o tres simples.', ESCALERA),
  habitacion('6', 'Individual', '1', 'Para quien viaja por su cuenta.', PLANTA_BAJA),
  habitacion('7', 'Dos ambientes', '3', '', PLANTA_BAJA),
  habitacion('8', 'Dos ambientes', '3', '', PLANTA_BAJA),
  habitacion('9', 'Familiar grande', '7', 'Matrimonial con sillón cama y otro ambiente con tres simples.', PLANTA_BAJA),
  {
    id: 'servicios',
    titulo: 'Servicios',
    campos: [
      ...servicio(1, 'Living y biblioteca', 'Libros para llevarte a la reposera.', 'imagenes/s-living.webp', [
        ...['200033473', '200033469', '200033471', '200033475', '200033477'],
        ...['200047853', '200047854', '200047856', '200047857'],
      ]),
      ...servicio(2, 'Galería con asador', 'Con anafe, ollas y vajilla para usar.', 'imagenes/s-asador.webp', [
        ...['200035530', '200035527', '200035528', '200035529', '200035531'],
        ...['200072976', '200072977', '200076949', '200076950', '200076959', '200076960'],
      ]),
      ...servicio(3, 'Parque', 'Con juegos para chicos y vista a las sierras.', 'imagenes/s-parque.webp', [
        ...['200035489', '200035490', '200035492', '200052257', '200052258', '200052273'],
        ...['200035516', '200035517', '200035518', '200035519', '200035525', '200035526'],
      ]),
      ...servicio(4, 'Cochera cubierta', 'Con media sombra y tejido antigranizo.', 'imagenes/s-frente.webp', [
        ...['200052933', '200052935', '200052936', '200052937', '200052938', '200052939'],
      ]),
      t(
        'servicios_nota',
        'También hay',
        'También hay heladeras compartidas, lavandería y agua caliente. Las mascotas pueden estar en el parque, pero no dentro del edificio.',
        largo,
      ),
    ],
  },
  {
    id: 'comidas',
    titulo: 'Lugares para comer o pedir comida',
    ayuda: 'Se ven en «Almuerzos y cenas», con botones para llamar o escribir.',
    campos: [
      {
        clave: 'comidas',
        texto: 'Listado',
        ...largo,
        filas: 14,
        ayuda: 'Uno por renglón: nombre | dirección | teléfono. Si tiene dos teléfonos, separalos con una barra: /',
        original: `Gloria (Pizzas y Empanadas) | Cortes 1864 (frente Posada) | +54 9 11 3410-3888
Comidas "La Caserita" | Av. Mitre 1767 | +54 9 3544 627346
Don Jorge | Mitre 1930 (frente Terminal) | +54 9 3544 437023
Manjar Serrano (Delivery) | Mitre esq. Urquiza | +54 9 3544 662920
Sazón (Marcela Benayas) | Av. Mitre 1767 | +54 9 3544 300297
La cocina de Don Vittorio | Los Pinos esq. Libertad | +54 9 3544 466657
Pizza Matías (Delivery) | San Martín 946 | +54 9 3544 442277
Delivery Todo Casero | Delivery | +54 9 3544 437604
La Mamita (Rest. y p/llevar) | San Martín y Recalde | +54 3544 444405 / +54 3544 471063
Los Duttos (Pizzería p/llevar) | P. Lugones 150 m San Martín | +54 3544 471010 / +54 9 3544 612624`,
      },
    ],
  },
  {
    id: 'asadores',
    titulo: 'Asadores: fotos nuevas',
    campos: [
      {
        clave: 'asadores_fotos',
        texto: 'Alguien en la parrilla, a la estaca y con el asador nuevo',
        original: '',
        tipo: 'fotos',
        ancho: 'completo',
        ayuda: 'Aparecen en la página de Asadores apenas las subas.',
      },
    ],
  },
  {
    id: 'ambiente',
    titulo: 'Posada amiga del medio ambiente',
    ayuda: 'El bloque de la página de inicio. El texto completo se cambia más abajo, en Guía: La posada.',
    campos: [
      t('ambiente_titulo', 'Título', 'Posada amiga del medio ambiente', entero),
      t(
        'ambiente_texto',
        'Texto',
        'Generamos parte de la energía con paneles solares, calentamos casi toda el agua con el sol y reutilizamos las aguas grises para regar el parque.',
        largo,
      ),
    ],
  },
  {
    id: 'galeria',
    titulo: 'Fotos recientes',
    ayuda: 'La tira de fotos de la página de inicio.',
    campos: [
      {
        clave: 'galeria_fotos',
        texto: 'Fotos',
        tipo: 'fotos',
        ancho: 'completo',
        original: ['pileta-1', 'terraza', 'pileta-2', 'frente-1', 'parque', 'atardecer', 'galeria', 'frente-2']
          .map((x) => `imagenes/nueva-${x}.webp`)
          .join('\n'),
      },
    ],
  },
  {
    id: 'nieve',
    titulo: 'A veces nieva',
    campos: [
      t('nieve_titulo', 'Título', 'A veces nieva', entero),
      t(
        'nieve_texto',
        'Texto',
        'Entre mediados de mayo y mediados de octubre puede nevar en cualquier momento. En las Altas Cumbres pasa cinco o seis veces por año; acá, una o dos. Las fotos son del 14 de septiembre de 2013.',
        largo,
      ),
      foto('nieve_foto', 'Foto', 'imagenes/nieve.webp'),
    ],
  },
  {
    id: 'preguntas',
    titulo: 'Preguntas frecuentes y reglas',
    campos: [
      {
        clave: 'preguntas',
        texto: 'Preguntas',
        ...largo,
        filas: 18,
        ayuda: 'La pregunta en un renglón y la respuesta en el siguiente. Dejá un renglón vacío entre una y otra.',
        original: `¿A qué hora se entra y se sale?
La habitación está lista desde las {hora_ingreso} y se entrega hasta las {hora_salida}. Si llegás antes o te vas más tarde, podés quedarte en el parque ({parque} m²) sin costo.

¿En qué época abren?
De octubre a abril, y también en algunos fines de semana largos y fechas especiales. Si querés venir en otro momento, consultanos.

¿Puedo llevar a mi mascota?
Puede estar en el parque, pero no dentro del edificio. Avisanos al consultar.

¿Puedo desayunar más temprano?
Sí. Avisanos el día anterior y lo preparamos desde las {desayuno_temprano}.

¿Se puede almorzar o cenar?
No tenemos restaurante, pero podés cocinar en los asadores o pedir comida. Te prestamos la vajilla y te pasamos una lista de lugares.

¿Cómo reservo?
Consultanos primero por mail o WhatsApp la disponibilidad y la tarifa. Si hay lugar, acordamos un pago a cuenta por transferencia. No transfieras nada antes de esa confirmación.

¿Qué formas de pago aceptan?
Efectivo, transferencia, débito y crédito. Los pagos que no son en efectivo se coordinan con 72 horas hábiles de anticipación.`,
      },
    ],
  },
  {
    id: 'llegar',
    titulo: 'Cómo llegar y consultas',
    campos: [
      t(
        'llegar_texto',
        'Cómo llegar',
        '{direccion} (ex 1249), Mina Clavero, Córdoba. En algunos GPS figura como “Hernán Cortez 1249”.',
        largo,
      ),
      t('consulta_titulo', 'Título de la consulta', '¿Cuándo venís?', entero),
      t(
        'consulta_texto',
        'Texto de la consulta',
        'Su consulta no nos molesta. En lo posible, completar todos los campos.',
        largo,
      ),
    ],
  },
];
export const ORIGINALES = Object.fromEntries(GRUPOS.flatMap((g) => g.campos).map((c) => [c.clave, c.original]));
export const valorDe = (ajustes, clave) => ajustes[clave] || ORIGINALES[clave] || '';
export const completar = (ajustes, texto) =>
  String(texto).replace(/\{([a-z0-9_]+)\}/g, (m, k) => (k in ORIGINALES ? valorDe(ajustes, k) : m));
export const textoDe = (ajustes, clave) => completar(ajustes, valorDe(ajustes, clave));
export const renglones = (texto) =>
  String(texto)
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
export const leerPreguntas = (texto) =>
  String(texto)
    .split(/\n\s*\n/)
    .map(renglones)
    .filter((x) => x.length > 1)
    .map(([pregunta, ...r]) => ({ pregunta, respuesta: r.join(' ') }));
// Lugares para comer: nombre | dirección | teléfono / teléfono. Un celular (+54 9) lleva botón de WhatsApp.
export const leerComidas = (texto) =>
  renglones(texto)
    .map((x) => x.split('|').map((y) => y.trim()))
    .filter((x) => x[0])
    .map(([nombre, direccion = '', telefonos = '']) => ({
      nombre,
      direccion,
      telefonos: telefonos
        .split('/')
        .map((x) => x.trim())
        .filter((x) => x.replace(/\D/g, '').length > 6)
        .map((x) => ({ texto: x, numero: x.replace(/\D/g, ''), celular: /^\+?54 ?9/.test(x) })),
    }));
// Las habitaciones como están numeradas en las puertas. La 3 es parte de la 2.
export const PUERTAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => {
  const h = n === '2' || n === '3' ? '2/3' : n;
  return { n, clave: 'hab' + h.replace('/', ''), archivo: h.replace('/', '-') + '.html' };
});
export const personas = (n) => `${n} ${String(n) === '1' ? 'persona' : 'personas'}`;
// 5493424449203 se muestra como +54 9 342 444-9203; otros países, tal cual.
export const mostrarTelefono = (n) => {
  const m = String(n)
    .replace(/\D/g, '')
    .match(/^549(11|[23]\d{2})(\d{3,4})(\d{4})$/);
  return m ? `+54 9 ${m[1]} ${m[2]}-${m[3]}` : '+' + String(n).replace(/\D/g, '');
};
export const urlFoto = (v) =>
  /^(https:\/\/[a-z0-9.-]+\.supabase\.co\/storage\/v1\/object\/public\/web\/|imagenes\/)[\w./-]+$/.test(v);

// Páginas de la guía: formato simple de texto. ## título, ### subtítulo, - lista, | tabla |, ![descripción](foto), **negrita**, [enlace](dirección).
export function leerBloques(texto) {
  const b = [];
  for (const l of String(texto)
    .split('\n')
    .map((x) => x.trim())) {
    const u = b.at(-1);
    if (!l) {
      b.push({ tipo: 'corte' });
      continue;
    }
    const im = l.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (im) {
      b.push({ tipo: 'fotos', fotos: [[im[2], im[1]]] });
      continue;
    }
    const t2 = l.match(/^(#{2,3}) +(.*)$/),
      it = l.match(/^- +(.*)$/);
    if (t2) b.push({ tipo: t2[1].length === 2 ? 'h2' : 'h3', texto: t2[2] });
    else if (it) {
      if (u?.tipo === 'ul') u.items.push(it[1]);
      else b.push({ tipo: 'ul', items: [it[1]] });
    } else if (/^\|.*\|$/.test(l)) {
      const c = l
        .slice(1, -1)
        .split('|')
        .map((x) => x.trim());
      if (u?.tipo === 'tabla') u.filas.push(c);
      else b.push({ tipo: 'tabla', filas: [c] });
    } else if (u?.tipo === 'p') u.lineas.push(l);
    else b.push({ tipo: 'p', lineas: [l] });
  }
  return b
    .filter((x) => x.tipo !== 'corte')
    .reduce((r, x) => {
      const u = r.at(-1);
      if (x.fotos && u?.fotos) u.fotos.push(...x.fotos);
      else r.push(x);
      return r;
    }, []);
}
