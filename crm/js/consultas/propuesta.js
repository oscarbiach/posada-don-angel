// Generador de propuestas: hace las cuentas y escribe el mail tipo. No manda nada: se copia, se revisa y lo mandan los dueños.
import { crear, leer, modificar } from '../nucleo/api.js?v=edcc94a6';
import { enlaceWhatsApp, noches } from '../nucleo/formato.js?v=edcc94a6';
import { abrirFormulario, avisar, el } from '../nucleo/interfaz.js?v=edcc94a6';
import { leerHabitaciones } from '../estadias/formulario.js?v=edcc94a6';
import { leerMonto, pesos } from '../numeros/calculos.js?v=edcc94a6';
import { ESCALERA, TEXTO_FIJO, calcular, redactar, sugerir } from './calculos.js?v=edcc94a6';
import { leerTarifas } from './tarifas.js?v=edcc94a6';

export async function ocupadasEntre(ingreso, egreso) {
  if (!ingreso || !egreso || egreso <= ingreso) return new Set();
  const l = await leer(
    `estadias?select=id,habitacion_id&estado=in.(reservada,alojada)&archivado_en=is.null&ingreso=lt.${egreso}&egreso=gt.${ingreso}`,
  );
  return new Set(l.map((e) => e.habitacion_id));
}
const leerFijo = async () => (await leer('ajustes_crm?select=*&clave=eq.propuesta_fijo'))[0];

export async function editarTextoFijo() {
  const g = await leerFijo();
  return abrirFormulario({
    titulo: 'Texto fijo de las propuestas',
    valores: { texto: g?.valor || TEXTO_FIJO },
    grupos: [
      {
        campos: [
          {
            clave: 'texto',
            texto: 'Va después de los importes',
            tipo: 'largo',
            filas: 24,
            ancho: 'completo',
            ayuda: 'Horarios, servicios, desayuno, aclaraciones y firma. Si lo dejás vacío, vuelve el original.',
          },
        ],
      },
    ],
    alGuardar: ({ texto }) => {
      const valor = !texto || texto === TEXTO_FIJO ? '' : texto;
      return g ? modificar('ajustes_crm', g, { valor }) : crear('ajustes_crm', { clave: 'propuesta_fijo', valor });
    },
  });
}

const entero = (v) => Math.max(0, Math.trunc(+v || 0));

export async function armarPropuesta(consulta) {
  const q = consulta || {};
  const [tarifas, habitaciones, fijo, primeras] = await Promise.all([
    leerTarifas(),
    leerHabitaciones(),
    leerFijo(),
    ocupadasEntre(q.ingreso, q.egreso),
  ]);
  let ocupadas = primeras,
    fechasVistas = `${q.ingreso} ${q.egreso}`;
  const activas = habitaciones.filter((h) => h.activa),
    porId = (id) => activas.find((h) => h.id === +id),
    sinEscalera = (q.opciones || []).includes(ESCALERA);
  const pedida = activas.find((h) => h.nombre === q.habitacion && !ocupadas.has(h.id) && (!sinEscalera || h.planta_baja)),
    [ideal = []] = q.total ? sugerir({ personas: q.total, sinEscalera }, activas, ocupadas) : [],
    elegidas = pedida && pedida.capacidad >= q.total ? [pedida] : ideal;
  const especiales = tarifas.filter((t) => !t.desde);
  const nombreHab = (h, conFechas) =>
    [
      `N.º ${h.nombre}`,
      conFechas && (ocupadas.has(h.id) ? 'ocupada' : 'libre'),
      `hasta ${h.capacidad}`,
      h.planta_baja && 'planta baja',
    ]
      .filter(Boolean)
      .join(' · ');
  const opcionesHab = [['', 'Sin elegir'], ...activas.map((h) => [h.id, nombreHab(h, q.ingreso && q.egreso)])];
  // Al cambiar las fechas, vuelve a mirar qué está libre.
  async function mirarFechas(v, ayudas) {
    const clave = `${v.ingreso} ${v.egreso}`;
    if (clave === fechasVistas) return;
    fechasVistas = clave;
    const o = await ocupadasEntre(v.ingreso, v.egreso).catch(() => null);
    if (!o || clave !== fechasVistas) return;
    ocupadas = o;
    for (const k of ['habitacion_1', 'habitacion_2'])
      for (const x of ayudas.casilla(k).options) {
        const h = porId(x.value);
        if (h) x.textContent = nombreHab(h, noches(v.ingreso, v.egreso) > 0);
      }
    ayudas.revisar();
  }
  const texto = el('textarea', { rows: 18, id: 'texto-propuesta', 'aria-label': 'Texto de la propuesta' }),
    cuentas = el('div', { clase: 'cuentas', role: 'status' }),
    rehacer = el('button', { clase: 'boton chico', type: 'button', hidden: true }, 'Volver a escribir con los datos'),
    botones = el('div', { clase: 'acciones' });
  let tocado = false,
    ultimo = null;
  const pasar = (v) => ({
    saludo: v.saludo,
    nombre: v.nombre || '',
    ingreso: v.ingreso,
    egreso: v.egreso,
    completos: entero(v.completos),
    medios: entero(v.medios),
    gratis: entero(v.gratis),
    precio: leerMonto(v.precio) || Number(especiales.find((t) => t.id === +v.especial)?.precio) || null,
    bonificacion: Math.min(100, Math.max(0, +v.bonificacion || 0)),
    sena: Math.min(100, Math.max(0, +v.sena || 0)),
  });
  function escribir(v) {
    const d = pasar(v),
      r = calcular(d, tarifas),
      hab = [porId(v.habitacion_1), porId(v.habitacion_2)].filter(Boolean);
    ultimo = { d, r, hab };
    const listo = r && r.huespedes > 0 && !r.sinTarifa.length;
    cuentas.replaceChildren(
      ...(listo
        ? [
            ['Total', r.total],
            [`Seña ${d.sena} %`, r.sena],
            ['Saldo', r.saldo],
            ['Saldo en efectivo', r.saldoEfectivo],
          ].map(([t, x]) => el('div', {}, el('span', {}, t), el('strong', {}, pesos(x))))
        : [
            el(
              'p',
              {},
              !r
                ? 'Completá las fechas para ver los importes.'
                : !r.huespedes
                  ? 'Falta decir cuántos son.'
                  : `No hay tarifa cargada para ${r.sinTarifa.length === r.noches ? 'esas fechas' : `${r.sinTarifa.length} de las ${r.noches} noches`}. Escribila en «Tarifa a mano».`,
            ),
          ]),
    );
    if (!tocado) texto.value = listo ? redactar(d, r, hab, fijo?.valor || TEXTO_FIJO) : '';
    rehacer.hidden = !tocado;
    for (const b of botones.children) if (b !== rehacer) b.disabled = !texto.value.trim();
  }
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto.value);
      avisar('Propuesta copiada');
      return true;
    } catch {
      texto.select();
      avisar('No se pudo copiar sola: quedó marcada, copiala con Ctrl + C.', true);
      return false;
    }
  };
  const boton = (t, hacer, clase = '') => el('button', { clase: `boton chico ${clase}`, type: 'button', onclick: hacer }, t);
  botones.append(
    boton('Copiar', copiar),
    boton('Copiar y abrir el correo', async () => {
      await copiar();
      open(
        `mailto:${encodeURIComponent(q.correo || '').replace('%40', '@')}?subject=${encodeURIComponent('Propuesta de Hostería Posada Don Angel')}`,
        '_self',
      );
    }),
    boton('WhatsApp, versión corta', () => {
      const { d, r, hab } = ultimo;
      if (!r || r.sinTarifa.length) return avisar('Faltan datos para la versión corta.', true);
      const m = encodeURIComponent(redactar(d, r, hab, '', true)),
        base = (q.celular && enlaceWhatsApp('+54', q.celular)) || 'https://wa.me/';
      open(`${base}?text=${m}`, '_blank', 'noopener');
    }),
    rehacer,
  );
  const mayores = q.mayores ?? 2;
  return abrirFormulario({
    titulo: q.nombre ? `Propuesta para ${q.nombre}` : 'Nueva propuesta',
    textoGuardar: consulta ? 'Guardar y marcar respondida' : 'Listo',
    sinGuardar: () => tocado,
    listo: consulta ? 'Propuesta guardada en la consulta' : '',
    valores: {
      saludo: 'Hola',
      nombre: q.nombre || '',
      ingreso: q.ingreso,
      egreso: q.egreso,
      habitacion_1: elegidas[0]?.id ?? '',
      habitacion_2: elegidas[1]?.id ?? '',
      completos: mayores + (q.menores_6 || 0),
      medios: (q.menores_2 || 0) + (q.menores_5 || 0),
      gratis: 0,
      bonificacion: 0,
      sena: 25,
    },
    grupos: [
      {
        campos: [
          { clave: 'saludo', texto: 'Saludo', opciones: ['Hola', 'Estimada', 'Estimado', 'Estimados'] },
          { clave: 'nombre', texto: 'Nombre' },
          { clave: 'ingreso', texto: 'Ingreso', tipo: 'date' },
          { clave: 'egreso', texto: 'Egreso', tipo: 'date' },
          { clave: 'completos', texto: 'De 6 años o más', tipo: 'number', min: 0, max: 40, ayuda: 'Tarifa completa' },
          { clave: 'medios', texto: 'De 1 a 5 años', tipo: 'number', min: 0, max: 20, ayuda: 'Pagan el 50 %' },
          {
            clave: 'gratis',
            texto: 'Menores de 1 año',
            tipo: 'number',
            min: 0,
            max: 10,
            ayuda: 'Sin cargo si comparten cama. Con cuna, contalos en el 50 %.',
            aviso: (v) =>
              q.menores_2 > 0 && !+v && 'En la consulta hay menores de hasta 2 años: preguntá si alguno tiene menos de 1.',
          },
          { clave: 'habitacion_1', texto: 'Habitación', opciones: opcionesHab, aviso: avisoHabitacion },
        ],
      },
      {
        titulo: 'Segunda habitación, tarifa y descuentos',
        plegado: true,
        campos: [
          { clave: 'habitacion_2', texto: 'Segunda habitación', opciones: opcionesHab, aviso: avisoHabitacion },
          {
            clave: 'especial',
            texto: 'Tarifa',
            opciones: [['', 'Según la fecha'], ...especiales.map((t) => [t.id, `${t.nombre}: ${pesos(t.precio)}`])],
          },
          { clave: 'precio', texto: 'Tarifa a mano', tipo: 'monto', ayuda: 'Por huésped y por noche. Reemplaza a las demás.' },
          {
            clave: 'bonificacion',
            texto: 'Bonificación %',
            tipo: 'number',
            min: 0,
            max: 100,
            ayuda: 'Familias o 7 noches o más: hasta 10 %',
            aviso: (v, d) =>
              +v > 10
                ? 'Es más que el 10 % habitual.'
                : noches(d.ingreso, d.egreso) >= 7 && !+v
                  ? 'Son 7 noches o más: podés ofrecer hasta 10 %.'
                  : null,
          },
          { clave: 'sena', texto: 'Seña %', tipo: 'number', min: 0, max: 100, ancho: 'completo' },
        ],
      },
    ],
    validar: (v) => (v.ingreso && v.egreso && v.egreso <= v.ingreso ? { egreso: 'Tiene que ser posterior al ingreso.' } : {}),
    alCambiar: (_, v, ayudas) => {
      escribir(v);
      mirarFechas(v, ayudas);
    },
    extra: (_, ayudas) => {
      queueMicrotask(() => escribir(leerFormulario(ayudas.form)));
      texto.addEventListener('input', () => {
        tocado = true;
        rehacer.hidden = false;
      });
      rehacer.addEventListener('click', () => {
        tocado = false;
        escribir(leerFormulario(ayudas.form));
      });
      return el(
        'div',
        { clase: 'extra propuesta' },
        cuentas,
        el('h3', {}, 'Texto para mandar'),
        el('p', { clase: 'suave' }, 'Podés cambiar lo que quieras acá mismo antes de copiarlo. No se manda solo.'),
        texto,
        botones,
      );
    },
    alGuardar: async () => {
      if (!consulta) return true;
      if (!texto.value.trim()) throw new Error('Todavía no hay propuesta: faltan datos.');
      return modificar('consultas', consulta, { propuesta: texto.value, estado: 'respondida' });
    },
  });
  function avisoHabitacion(v) {
    const h = porId(v);
    if (!h) return null;
    if (ocupadas.has(h.id)) return 'Ocupada en esas fechas.';
    return sinEscalera && !h.planta_baja ? 'Pidieron sin escalera, y a esta se sube por escalera.' : null;
  }
}
const leerFormulario = (f) =>
  Object.fromEntries([...f.elements].filter((x) => x.name).map((x) => [x.name, x.value.trim() || null]));
