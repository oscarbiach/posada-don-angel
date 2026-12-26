// «Cómo se usa»: lo que se hace todos los días, en pasos cortos. Cada tema lleva a su sección.
import { el, poner } from './interfaz.js?v=edcc94a6';

const TEMAS = [
  [
    'Atender un llamado',
    [
      'Tocá «Buscar» (o Ctrl + K) y escribí el nombre, el documento o el celular. También encuentra por el nombre de la esposa, el esposo o los hijos.',
      'Arriba de la ficha ves con quién viene, cuántas veces vino, qué le gusta y si quedó algo por cobrar.',
      'Si va a venir, tocá «Agregar estadía» y poné las fechas.',
    ],
    ['#/huespedes', 'Ir a Huéspedes'],
  ],
  [
    'Responder una consulta de la web',
    [
      'Lo que completan en la página web aparece en «Consultas», con las habitaciones que hay libres en esas fechas. Si no pueden usar escalera, solo ofrece la 6, 7, 8 y 9.',
      'Tocá «Armar propuesta»: hace las cuentas con la tarifa de cada noche y escribe tu mail tipo. Revisalo, cambiá lo que quieras y copialo.',
      'Nada se manda solo. Cuando acepten, tocá «Pasar a reserva» y se completa con los datos de la consulta.',
      'Las tarifas se cambian en la solapa «Tarifas». No se ven en la página web.',
    ],
    ['#/consultas', 'Ir a Consultas'],
  ],
  [
    'Cargar, cambiar o eliminar una reserva',
    [
      'En «Nueva reserva» escribí quién viene. Si ya vino, tocá su nombre; si no, tocá «Es alguien nuevo» y se crea la ficha en la misma ventana.',
      'Alcanza con el apellido y las fechas. Lo demás está en «Más datos» y se puede completar cualquier otro día.',
      'La casilla en rojo te dice qué corregir. Lo que aparece en naranja es solo un aviso: podés guardar igual.',
      'Para eliminarla, abrila y tocá «Eliminar reserva». Si fue sin querer, está en Ocupación, en «Reservas eliminadas».',
    ],
    ['#/ocupacion', 'Ir a Ocupación'],
  ],
  [
    'Anotar la familia',
    [
      'En la ficha, en «Familia y con quién viaja», tocá «Agregar» y elegí el vínculo: esposa, hijo, hermano.',
      'Si esa persona ya tiene su propia ficha, usá «Relacionar con otra ficha del libro» y quedan enlazadas.',
      'El cuadro «En las anotaciones dice» muestra lo que ya estaba escrito en el Excel. Si aparece un nombre con documento, se agrega de un toque.',
    ],
  ],
  [
    'Anotar gustos',
    [
      'En la ficha, en «Gustos y costumbres», tocá «Anotar»: qué desayuna, si usa el asador, si come en la posada.',
      'El día que llega, el aviso de Inicio te lo recuerda.',
    ],
  ],
  [
    'Vender una bebida',
    [
      'En Despensa tocá «Anotar venta», sumá con el + y guardá. Las ofertas se calculan solas.',
      'Si elegís para quién es, después la ficha dice qué suele comprar.',
    ],
    ['#/despensa', 'Ir a Despensa'],
  ],
  [
    'Cuando un proveedor cambia los precios',
    [
      'En Despensa, solapa «Proveedores», tocá «Llegó lista nueva» y escribí el precio de cada pack.',
      'El sistema divide por unidad, suma el recargo y la ganancia, y propone el precio de venta redondeado. Lo podés cambiar.',
      'Al guardar, cambia también en la página web y en la lista para imprimir.',
    ],
    ['#/despensa', 'Ir a Despensa'],
  ],
  [
    'Pedir mercadería y saber cuánto queda',
    [
      '«Armar pedido» escribe el mensaje para el proveedor y abre WhatsApp. Lo mandás vos.',
      'Cuando llega, guardalo como compra y suma a lo que hay.',
      'Una vez por semana usá «Contar lo que hay»: corrige cualquier diferencia.',
      'Al final de la temporada, «Lo más vendido» muestra qué salió y qué dejó.',
    ],
    ['#/despensa', 'Ir a Despensa'],
  ],
  [
    'Entender los colores de Ocupación',
    [
      'Cada color es el estado de la reserva. Tocá «Qué significa cada color» para verlos.',
      'Tocá un lugar vacío para cargar una reserva ahí, o una barra para verla y cambiarla.',
      'Con «Cambiar colores», abajo del calendario, elegís los tuyos. Para una sola reserva, abrila y buscá el color en «Más datos de la reserva».',
    ],
    ['#/ocupacion', 'Ir a Ocupación'],
  ],
  [
    'Resolver una alerta',
    [
      '«Ya me ocupé» la cierra. «Recordar en 7 días» la esconde una semana. «No hace falta» la descarta. Las tres se pueden deshacer.',
      'Ningún mensaje se manda solo: WhatsApp se abre con el texto escrito para que lo revises.',
    ],
    ['#/alertas', 'Ir a Alertas'],
  ],
  [
    'Cambiar una foto de la página web',
    [
      'En Web, buscá «Fotos de los lugares» y tocá el lugar. Con «Quitar» sacás la que no corresponde y con el botón de archivo subís otra.',
      'Usá solo fotos tuyas o con permiso del autor. El cambio se ve enseguida.',
    ],
    ['#/web', 'Ir a Web'],
  ],
  [
    'Traer lo que cargaste en el Excel',
    [
      'En «Excel y copias» elegí la planilla. Compara con lo que ya está y te muestra las diferencias antes de guardar.',
      'Si algo salió mal, esa carga se deshace entera.',
    ],
    ['#/datos', 'Ir a Excel y copias'],
  ],
  [
    'Guardar una copia y cambiar la contraseña',
    [
      'En «Excel y copias», «Descargar copia de seguridad» baja un archivo con todo. Hacelo una vez por mes y guardalo fuera de esta computadora.',
      'Ahí mismo, abajo, está «Cambiar mi contraseña». Cada uno cambia la suya.',
      'Si la olvidaste, tocá «Olvidé mi contraseña» en la pantalla de ingreso.',
    ],
    ['#/datos', 'Ir a Excel y copias'],
  ],
];

export function vistaAyuda(raiz) {
  poner(
    raiz,
    el('div', {}, el('h1', {}, 'Cómo se usa'), el('p', { clase: 'suave' }, 'Tocá un tema para ver los pasos.')),
    el(
      'div',
      { clase: 'ayuda' },
      TEMAS.map(([titulo, pasos, destino], i) =>
        el(
          'details',
          { open: i === 0 },
          el('summary', {}, titulo),
          el(
            'ol',
            {},
            pasos.map((p) => el('li', {}, p)),
          ),
          destino && el('a', { clase: 'boton', href: destino[0] }, destino[1]),
        ),
      ),
    ),
  );
}
