// Cuentas y textos de una propuesta. Funciones puras: se prueban en pruebas/propuesta.prueba.js
import { fecha, noches, sumarDias } from '../nucleo/formato.js?v=bc03ecee';
import { pesos } from '../numeros/calculos.js?v=bc03ecee';

export const ESCALERA = 'No puedo utilizar escalera';
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const redondear = (n) => Math.round(n);

// La tarifa de una noche. Si dos períodos se superponen (Semana Santa y marzo), gana el más corto.
export function tarifaDe(dia, tarifas) {
  const largo = (t) => Date.parse(t.hasta) - Date.parse(t.desde);
  return (
    tarifas
      .filter((t) => !t.archivado_en && t.desde && t.desde <= dia && t.hasta >= dia)
      .sort((a, b) => largo(a) - largo(b))[0] || null
  );
}

// d: ingreso, egreso, completos (6 años o más), medios (1 a 5 años), gratis (menos de 1, en la cama de los padres),
//    precio (a mano, vacío = según la fecha), bonificacion %, sena %. Devuelve null si faltan datos.
export function calcular(d, tarifas) {
  const n = noches(d.ingreso, d.egreso);
  if (!(n > 0) || n > 200) return null;
  const tramos = [],
    sinTarifa = [];
  for (let i = 0; i < n; i++) {
    const dia = sumarDias(d.ingreso, i),
      t = d.precio ? { nombre: 'Tarifa acordada', precio: d.precio } : tarifaDe(dia, tarifas);
    if (!t) {
      sinTarifa.push(dia);
      continue;
    }
    const u = tramos.at(-1);
    if (u && u.nombre === t.nombre && u.precio === Number(t.precio)) u.noches++;
    else tramos.push({ nombre: t.nombre, precio: Number(t.precio), noches: 1 });
  }
  const pagan = d.completos + d.medios,
    solo = pagan === 1 && d.completos === 1,
    unidades = solo ? 1.5 : d.completos + d.medios * 0.5;
  const lista = redondear(tramos.reduce((t, x) => t + x.precio * x.noches, 0) * unidades),
    total = redondear(lista * (1 - (d.bonificacion || 0) / 100)),
    sena = redondear((total * (d.sena || 0)) / 100),
    saldo = total - sena,
    saldoEfectivo = redondear(saldo * 0.9);
  return {
    noches: n,
    tramos,
    sinTarifa,
    solo,
    huespedes: pagan + d.gratis,
    lista,
    total,
    sena,
    saldo,
    saldoEfectivo,
    totalEfectivo: sena + saldoEfectivo,
  };
}

// Qué ofrecer: habitaciones libres donde entran todos y, si no hay, pares que alcancen. Sin escalera: solo planta baja.
export function sugerir({ personas, sinEscalera }, habitaciones, ocupadas) {
  const libres = habitaciones
    .filter((h) => h.activa && !ocupadas.has(h.id) && (!sinEscalera || h.planta_baja))
    .sort((a, b) => a.capacidad - b.capacidad || a.orden - b.orden);
  const solas = libres.filter((h) => h.capacidad >= personas).map((h) => [h]);
  if (solas.length) return solas;
  const pares = [];
  libres.forEach((a, i) =>
    libres.slice(i + 1).forEach((b) => {
      if (a.capacidad + b.capacidad >= personas) pares.push([a, b]);
    }),
  );
  return pares.sort((x, y) => x[0].capacidad + x[1].capacidad - y[0].capacidad - y[1].capacidad).slice(0, 4);
}

const CAMAS = {
  1: 'una habitación doble con cama matrimonial y baño privado',
  '2/3':
    'un módulo de dos habitaciones que comparten un baño privado para ustedes solos: abajo, dos camas simples; arriba, cama matrimonial y una simple opcional. Esto da cierta intimidad a la pareja',
  4: 'un módulo de dos habitaciones que comparten un baño privado para ustedes solos: una con cama matrimonial y la otra con dos camas simples. Esto da cierta intimidad a la pareja',
  5: 'una habitación con baño privado, que se arma con cama matrimonial y una simple o con tres camas simples',
  6: 'una habitación individual con baño privado',
  7: 'un módulo de dos habitaciones que comparten un baño privado para ustedes solos: una con cama matrimonial y la otra con una simple, o tres camas simples. Esto da cierta intimidad a la pareja',
  8: 'un módulo de dos habitaciones que comparten un baño privado para ustedes solos: una con cama matrimonial y la otra con una simple. Esto da cierta intimidad a la pareja',
  9: 'un módulo de dos habitaciones que comparten un baño privado para ustedes solos: una con cama matrimonial y sillón cama, y la otra con tres camas simples. Esto da cierta intimidad a la pareja',
};

export const TEXTO_FIJO = `El horario de ingreso es a las 13 hs y el de egreso a las 10 hs.
Si llegan antes pueden esperar en nuestro parque, sin ningún problema ni costo adicional, hasta que la habitación esté lista para el ingreso.
Lo mismo si por temas de horario de viaje deben permanecer más tiempo en la posada el día que se retiran, incluso por la tarde.
Lo importante para nosotros es que la habitación se ocupe y/o libere en los horarios indicados para poder prepararla.
El resto de la posada está a vuestra disposición durante ambos días y en el horario que lo necesiten.

RESERVA
Hoy hay disponibilidad, pero mi posada es pequeña: esta oferta no garantiza que al momento de su decisión tenga lugar en la fecha indicada. Si la propuesta es de su agrado, le recomiendo que no se demore en hacer la reserva.
Para eso debe responder este mail aceptando la misma. Luego les mando otro correo con la información para concretarla mediante una transferencia bancaria.
No transferir ningún importe hasta no tener la confirmación de nuestra parte y el respectivo mail con la información para ello.

SERVICIOS Y COMODIDADES
Todas nuestras habitaciones cuentan con:
- Baño privado completo de cómodas dimensiones
- Amoblamiento completo y camas con muy buenos colchones
- Amplio placar con sector de colgar y estantes
- SmartTV de 32 pulgadas para que, si usted tiene cuenta de Netflix, Amazon Prime Video, Disney+, etc., pueda utilizarla
- WiFi, ventilador de techo y calefacción
- Iluminación de emergencia ante cortes de energía eléctrica
- Servicio de blancos (recambio de sábanas, toallas y toallones)
- Amenities (papel higiénico, jabón, champú, acondicionador de cabello)
- Vajilla por si solicitan comida por delivery

Beneficios que le brinda nuestra hostería:
- WiFi tanto dentro de la posada como en nuestro parque y sector de piscina
- Biblioteca con libros para lectura de los huéspedes
- Amplio y frondoso parque con vistas a las sierras grandes
- Piscina y solárium equipado con reposeras y sombrillas
- Asadores con parrilla, fogón a la estaca y al disco, y anafe de 4 hornallas
- Préstamo, solo para uso en la posada, de vajilla y de algunos elementos para cocinar (ollas, sartén, etc.)
- Heladeras para uso compartido por los huéspedes
- Venta de bebidas y hielo a precios similares o más bajos que los de las despensas del barrio
- Acceso directo al río Mina Clavero por sendero interno (a unos 210 metros; Nido del Águila, a unos 450 metros)
- Servicio de bar y cafetería de 10 a 22 hs, para nuestros huéspedes o algún invitado de ellos
- Se permite recibir, previa autorización nuestra, visitas de familiares y/o amigos en el parque. No dentro de las instalaciones
- Estacionamiento cubierto

DESAYUNO
La tarifa incluye nuestro exquisito desayuno serrano libre tipo buffet, que se sirve desde las 9 hasta las 12 hs: pan de campo casero, criollitos, tostadas, facturas, jugos, mermeladas caseras de elaboración propia, dulce de leche, café, té, leche, etc.
Como excepción, por viaje o excursión, se puede servir a partir de las 8 hs (no antes de este horario).

ALMUERZO Y CENA
Pueden hacer pedidos por delivery o buscar comida en alguna rotisería, y utilizar nuestra galería, terraza, pérgolas o parque.
También contamos con una galería abierta con asadores, fogón a la estaca y disco de arado, y un anafe de 4 hornallas si desean cocinarse algo sencillo.
Les facilitamos platos, cubiertos y vasos, que tendrán en su habitación y devolverán al retirarse. Todo esto beneficia considerablemente el costo de vuestra estadía.

ACLARACIONES ESPECIALES
1) En el caso de traer bicicletas, sin excepción, no pueden guardarse dentro de las habitaciones ni ingresarse al edificio. Sí pueden permanecer en nuestro parque, para lo que deberían traer alguna cadena para su seguridad.
2) No aceptamos mascotas de ningún tamaño.

UBICACIÓN
Estamos en el Bv. alto, a unas 6 cuadras del corazón del centro comercial y nocturno, a 5 cuadras del Casino, a 10 cuadras de la terminal de micros, a 150 metros del río Mina Clavero (balneario “de la Residencia Serrana”) y a unos 450 metros del balneario “Nido del Águila”.

IMPORTANTE
Pueden conocer nuestra posada, con fotos de todas las habitaciones, en http://www.posadadonangel.com.ar
Las opiniones que dejaron nuestros huéspedes en Google están en https://search.google.com/local/reviews?placeid=ChIJm5W3Z9clLZQRed3QqUysnjE
Ya sea que contraten con nosotros o con alguien más, les sugiero verificar con la Oficina de Turismo la existencia y veracidad de la propuesta que vayan a elegir.
Oficina de Turismo de Mina Clavero: fijos (03544) 470171 / 470241, celular/WhatsApp +54 9 3544 559410.
Esto es muy importante para evitar estafas y/o pasar malos momentos al arribar al destino de sus vacaciones.

Quedo a vuestra disposición para cualquier otra consulta que deseen realizar. Las mismas no nos molestan y las responderemos a la mayor brevedad posible.
Por favor, tener la amabilidad de confirmar la recepción del presente mensaje.

Saludos cordiales.

Oscar G. Bianchi
Posada Don Angel (Hostería 2 estrellas)
WhatsApp: +54 9 342 444-9203
Mina Clavero - Provincia de Córdoba - Argentina`;

// Lo que cambia en cada propuesta. corto: para WhatsApp, sin el texto fijo.
export function redactar(d, r, habitaciones, fijo = TEXTO_FIJO, corto = false) {
  const quienes = [
    plural(d.completos, 'huésped con tarifa completa', 'huéspedes con tarifa completa'),
    d.medios && `${plural(d.medios, 'menor', 'menores')} de 1 a 5 años (50 %)`,
    d.gratis && `${plural(d.gratis, 'menor', 'menores')} de 1 año (sin cargo, compartiendo cama)`,
  ].filter(Boolean);
  const l = [
    `${d.saludo || 'Hola'} ${d.nombre}:`.replace(/ +/g, ' '),
    '',
    'Muchas gracias por vuestra consulta. Le envío una propuesta acorde con su solicitud.',
    '',
    `Ingreso: ${fecha(d.ingreso)}, a partir de las 13 hs`,
    `Egreso: ${fecha(d.egreso)}, a las 10 hs`,
    `Estadía: ${plural(r.noches, 'noche', 'noches')} para ${plural(r.huespedes, 'huésped', 'huéspedes')}`,
  ];
  if (!corto && (d.medios || d.gratis)) l.push(`(${quienes.join(', ')}. Las edades se consideran al momento de la estadía)`);
  l.push('');
  for (const h of habitaciones)
    l.push(
      corto
        ? `Habitación N.º ${h.nombre}${h.planta_baja ? ', en planta baja' : ', con acceso por escalera'}`
        : `Le ofrezco ${CAMAS[h.nombre] || 'una habitación con baño privado'}. Es la N.º ${h.nombre}, ${h.planta_baja ? 'en planta baja' : 'con acceso por escalera'}, y puede ver sus fotos en nuestra web.`,
    );
  if (habitaciones.length) l.push('');
  if (!corto) {
    l.push(
      'TARIFA (por huésped y por noche, sobre base de dos huéspedes, con desayuno incluido)',
      ...r.tramos.map((t) => `- ${plural(t.noches, 'noche', 'noches')} a ${pesos(t.precio)} (${t.nombre})`),
    );
    if (r.solo) l.push('- Para un solo huésped la tarifa se incrementa un 50 %');
    if (d.bonificacion) l.push(`- Bonificación especial del ${d.bonificacion} %: de ${pesos(r.lista)} a ${pesos(r.total)}`);
    l.push('');
  }
  l.push(
    `Costo total de la estadía: ${pesos(r.total)}`,
    `Pago a cuenta: ${pesos(r.sena)} (únicamente por transferencia bancaria)`,
    `Saldo: ${pesos(r.saldo)}`,
    `Abonando el saldo en efectivo al arribar tiene una bonificación del 10 %: queda en ${pesos(r.saldoEfectivo)}, y la estadía completa en ${pesos(r.totalEfectivo)}.`,
  );
  if (corto) l.push('', 'No transferir ningún importe hasta tener nuestra confirmación.', 'Posada Don Angel');
  else l.push('', fijo);
  return l.join('\n');
}
