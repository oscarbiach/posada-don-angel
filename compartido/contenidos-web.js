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
const habitacion = (n, titulo, personas, detalle) => {
  const k = 'hab' + n.replace('/', '');
  return {
    id: k,
    titulo: `Habitación ${n}`,
    campos: [
      t(k + '_visible', 'Mostrar en la web', 'si', { opciones: SI_NO }),
      t(k + '_personas', 'Personas', personas),
      t(k + '_titulo', 'Tipo', titulo, entero),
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
const servicio = (n, titulo, texto, img) => [
  t(`servicio${n}_titulo`, `Servicio ${n}`, titulo),
  t(`servicio${n}_texto`, 'Detalle', texto),
  foto(`servicio${n}_foto`, 'Foto', img),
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
  habitacion('1', 'Doble', '2', 'Cama matrimonial.'),
  habitacion(
    '2/3',
    'Familiar en dos niveles',
    '5',
    'Abajo, dos camas simples y el baño. Arriba, matrimonial y una simple opcional.',
  ),
  habitacion('4', 'Dos ambientes', '4', 'Uno con matrimonial y otro con dos camas simples.'),
  habitacion('5', 'Triple', '3', 'Matrimonial y simple, o tres simples.'),
  habitacion('6', 'Individual', '1', 'Para quien viaja por su cuenta.'),
  habitacion('7', 'Dos ambientes', '3', 'Matrimonial y simple, o tres simples.'),
  habitacion('8', 'Dos ambientes', '4', 'Matrimonial y simple. La simple puede ser cucheta.'),
  habitacion('9', 'Familiar grande', '7', 'Matrimonial con sillón cama y otro ambiente con tres simples.'),
  {
    id: 'servicios',
    titulo: 'Servicios',
    campos: [
      ...servicio(1, 'Living y biblioteca', 'Libros para llevarte a la reposera.', 'imagenes/s-living.webp'),
      ...servicio(2, 'Galería con asador', 'Con anafe, ollas y vajilla para usar.', 'imagenes/s-asador.webp'),
      ...servicio(3, 'Parque', 'Con juegos para chicos y vista a las sierras.', 'imagenes/s-parque.webp'),
      ...servicio(4, 'Cochera cubierta', 'Con media sombra y tejido antigranizo.', 'imagenes/s-frente.webp'),
      t(
        'servicios_nota',
        'También hay',
        'También hay heladeras compartidas, lavandería y agua caliente. Dentro del edificio no se aceptan mascotas.',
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
La habitación está lista desde las {hora_ingreso} y se entrega hasta las {hora_salida}. Si llegás antes o te vas más tarde, podés quedarte en el parque sin costo.

¿Puedo desayunar más temprano?
Sí. Avisanos el día anterior y lo preparamos desde las {desayuno_temprano}.

¿Se puede almorzar o cenar?
No tenemos restaurante, pero podés cocinar en los asadores o pedir comida. Te prestamos la vajilla y te pasamos una lista de lugares.

¿Cómo reservo?
Escribinos por WhatsApp con las fechas y la cantidad de personas. Te confirmamos si hay lugar y cómo señar.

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
        'Contanos las fechas y cuántos son. Se abre WhatsApp con el mensaje escrito para que lo revises y lo mandes.',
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
