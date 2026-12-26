// Excel y copias: traer del Excel lo que falta en todo el CRM, llevarlo todo a Excel y guardar copias.
import { ejecutar, leer } from '../nucleo/api.js?v=edcc94a6';
import { fecha, hoy, nombreCompleto } from '../nucleo/formato.js?v=edcc94a6';
import { abrirCambioDeClave } from '../nucleo/clave.js?v=edcc94a6';
import { icono } from '../nucleo/iconos.js?v=edcc94a6';
import { avisar, el, poner } from '../nucleo/interfaz.js?v=edcc94a6';
import { etiqueta } from '../estadias/vistas.js?v=edcc94a6';
import { leerHabitaciones } from '../estadias/formulario.js?v=edcc94a6';
import { MESES, pesos } from '../numeros/calculos.js?v=edcc94a6';
import { comparar, paraGuardar } from './comparar.js?v=edcc94a6';
import { compararCobros, compararGastos, copiarHojas, leerCobros, leerGastos } from './cuentas.js?v=edcc94a6';
import { bajarCopia } from './copia.js?v=edcc94a6';
import { exportarExcel } from './exportar.js?v=edcc94a6';
import { leerCalendarios } from './planilla.js?v=edcc94a6';

const pausa = () => new Promise((r) => setTimeout(r, 30)),
  cant = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
async function todas(ruta) {
  const l = [];
  for (;;) {
    const f = await leer(`${ruta}&order=id&limit=1000&offset=${l.length}`);
    l.push(...f);
    if (f.length < 1000) return l;
  }
}

async function abrirExcel(archivo) {
  const X = await import('../../recursos/xlsx.js?v=edcc94a6');
  let w;
  try {
    w = X.read(new Uint8Array(await archivo.arrayBuffer()), { cellStyles: true });
  } catch {
    throw new Error('No se pudo abrir el archivo. Tiene que ser un Excel (.xlsx o .xls) sin contraseña.');
  }
  const reservas = w.SheetNames.filter((n) => /^R\d\d$/.test(n)),
    cuentas = w.SheetNames.filter((n) => /^F\d\d$/.test(n) || n === 'Res');
  if (!reservas.length && !cuentas.length)
    throw new Error('No encontré las hojas de siempre: R26 para reservas, F26 para cobros y Res para gastos.');
  const { estadias, bloques } = leerCalendarios(X, w);
  return {
    celdas: estadias,
    reservas,
    cobros: leerCobros(X, w),
    gastos: leerGastos(X, w),
    copia: copiarHojas(X, w),
    dudosos: bloques.filter((b) => b.error || /sin explicar [1-9]/.test(b.malos || '')),
  };
}

const RESUMEN = [
  ['nuevas', 'reserva', 'reservas'],
  ['ingresos', 'cobro', 'cobros'],
  ['gastos', 'gasto', 'gastos'],
  ['cambios', 'corrección', 'correcciones'],
  ['fichas', 'ficha nueva', 'fichas nuevas'],
  ['vinculados', 'cobro unido a su reserva', 'cobros unidos a su reserva'],
];
const contar = (r) =>
  RESUMEN.filter(([k]) => r[k])
    .map(([k, u, v]) => cant(r[k], u, v))
    .join(' · ') || 'Sin cambios';

export async function vistaDatos(raiz) {
  const estado = el('p', { clase: 'cuenta', role: 'status' }),
    error = el('p', { clase: 'error', role: 'alert' }),
    resultado = el('div', { clase: 'importar-resultado' }),
    historial = el('section');
  const entrada = el('input', {
    type: 'file',
    id: 'excel',
    accept: '.xlsx,.xls,.xlsm',
    onchange: () => entrada.files[0] && revisar(entrada.files[0]),
  });
  const zona = el(
    'div',
    {
      clase: 'zona-excel',
      ondragover: (e) => {
        e.preventDefault();
        zona.classList.add('encima');
      },
      ondragleave: () => zona.classList.remove('encima'),
      ondrop: (e) => {
        e.preventDefault();
        zona.classList.remove('encima');
        if (e.dataTransfer.files[0]) revisar(e.dataTransfer.files[0]);
      },
    },
    icono('entra'),
    el('label', { for: 'excel' }, 'Elegí el Excel de la posada'),
    entrada,
    el(
      'p',
      { clase: 'suave' },
      'La planilla de siempre: reservas (R26), cobros (F26), gastos (Res) y las demás hojas. También podés arrastrarla acá.',
    ),
  );
  const avanceCopia = el('p', { clase: 'suave', role: 'status' }),
    con = (f) => async (ev) => {
      const b = ev.currentTarget;
      b.disabled = true;
      try {
        await f();
      } catch (e) {
        avanceCopia.textContent = '';
        avisar(e.message, true);
      }
      b.disabled = false;
    };
  const aExcel = con(async () => {
    const r = await exportarExcel((t) => {
      avanceCopia.textContent = t;
    });
    avanceCopia.textContent = `Descargado: ${r.Huéspedes} huéspedes, ${r.Reservas} reservas, ${r.Cobros} cobros y ${r.Gastos} gastos.`;
  });
  const copia = con(async () => {
    const r = await bajarCopia((x) => {
      avanceCopia.textContent = x;
    });
    avanceCopia.textContent = r.sinFoto
      ? `Copia descargada, pero faltó bajar ${cant(r.sinFoto, 'foto', 'fotos')}: probá otra vez.`
      : 'Copia descargada.';
  });
  poner(
    raiz,
    el(
      'div',
      {},
      el('h1', {}, 'Excel y copias'),
      el('p', { clase: 'suave' }, 'Lo que hagas acá vale para todo el sistema: huéspedes, reservas, cobros y gastos.'),
    ),
    el(
      'section',
      {},
      el('h2', {}, 'Traer del Excel'),
      el(
        'p',
        { clase: 'suave' },
        'Compara la planilla con lo que ya está y te muestra lo que falta. Nada se guarda hasta que lo confirmes.',
      ),
      zona,
      estado,
      error,
      resultado,
    ),
    el(
      'section',
      { clase: 'panel-blanco' },
      el('h2', {}, 'Llevar a Excel'),
      el(
        'p',
        { clase: 'suave' },
        'Un archivo con una hoja por tema: huéspedes, acompañantes, reservas, cobros, gastos, resumen por año, seguimientos y textos de la web.',
      ),
      el(
        'div',
        { clase: 'acciones' },
        el('button', { clase: 'boton principal', onclick: aExcel }, icono('sale'), 'Descargar todo en Excel'),
        el('button', { clase: 'boton', onclick: copia }, 'Descargar copia de seguridad'),
      ),
      avanceCopia,
      el(
        'p',
        { clase: 'suave' },
        'La copia de seguridad guarda todos los datos, el historial de cambios y las fotos que subieron, y sirve para volver a armar el sistema. Bajala una vez por mes y guardala en otro lado: tiene datos personales. No incluye las contraseñas. El Excel es para mirar y trabajar.',
      ),
    ),
    historial,
    el(
      'section',
      { clase: 'panel-blanco' },
      el('h2', {}, 'Tu contraseña'),
      el('p', { clase: 'suave' }, 'Cada uno cambia la suya. La del otro usuario no se toca.'),
      el(
        'div',
        { clase: 'acciones' },
        el('button', { clase: 'boton', onclick: () => abrirCambioDeClave() }, 'Cambiar mi contraseña'),
      ),
    ),
  );
  pintarHistorial();

  async function pintarHistorial() {
    try {
      const l = await leer('cargas?select=lote,archivo,resumen,creado_en,deshecha_en&order=id.desc&limit=20');
      historial.replaceChildren(
        ...(l.length
          ? [
              el('h2', {}, 'Cargas anteriores'),
              el(
                'ul',
                { clase: 'lista' },
                l.map((c) =>
                  el(
                    'li',
                    { clase: 'fila' },
                    el(
                      'div',
                      {},
                      el('strong', {}, c.archivo || 'Excel'),
                      el(
                        'span',
                        { clase: 'suave' },
                        ` ${new Date(c.creado_en).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })}`,
                      ),
                      el('span', { clase: 'detalle' }, contar(c.resumen)),
                    ),
                    c.deshecha_en
                      ? el('span', { clase: 'insignia' }, 'Deshecha')
                      : el('button', { clase: 'boton chico', onclick: (ev) => deshacer(c, ev.currentTarget) }, 'Deshacer'),
                  ),
                ),
              ),
            ]
          : []),
      );
    } catch {
      /* el historial es una ayuda: si falla, el resto sigue */
    }
  }
  async function deshacer(c, b) {
    if (
      !confirm(
        `¿Deshacer la carga de «${c.archivo || 'Excel'}»? Se quita lo que entró: ${contar(c.resumen)}. Si después editaste algo de eso, también se quita.`,
      )
    )
      return;
    b.disabled = true;
    try {
      const r = await ejecutar('deshacer_carga', { lote: c.lote });
      avisar('Carga deshecha');
      if (r.cambios < r.cambios_total)
        avisar(
          `Carga deshecha. ${cant(r.cambios_total - r.cambios, 'corrección no volvió atrás porque se editó', 'correcciones no volvieron atrás porque se editaron')} después.`,
        );
      resultado.replaceChildren();
      dispatchEvent(new Event('alertas-cambiaron'));
      pintarHistorial();
    } catch (e) {
      avisar(e.message, true);
      b.disabled = false;
    }
  }

  async function revisar(archivo) {
    error.textContent = '';
    resultado.replaceChildren();
    entrada.disabled = true;
    try {
      estado.textContent = 'Leyendo la planilla…';
      await pausa();
      const x = await abrirExcel(archivo);
      estado.textContent = 'Comparando con lo que ya está…';
      const [cuartos, est, hue, ing, gas] = await Promise.all([
        leerHabitaciones(),
        todas(
          'estadias?select=id,ingreso,egreso,origen_planilla,anotacion_planilla,huesped_id,modificado_en,habitaciones(nombre),huespedes(apellido,nombre)&archivado_en=is.null',
        ),
        todas('huespedes?select=id,apellido,nombre,celular&archivado_en=is.null'),
        todas(
          'ingresos?select=id,anio,mes,fecha,comprobante,concepto,cobrado,facturado,origen_planilla,modificado_en,archivado_en',
        ),
        todas('gastos?select=id,anio,mes,concepto,importe,kwh,origen_planilla,modificado_en,archivado_en'),
      ]);
      // Lo que ustedes archivaron no vuelve a entrar; lo de una carga deshecha, sí.
      const cuentan = (l) => l.filter((i) => !/\(deshecha /.test(i.origen_planilla || ''));
      const existentes = est
        .filter((e) => e.ingreso && e.egreso && e.habitaciones)
        .map((e) => ({
          id: e.id,
          modificado_en: e.modificado_en,
          habitacion: e.habitaciones.nombre,
          ingreso: e.ingreso,
          egreso: e.egreso,
          origen: e.origen_planilla,
          anotacion: e.anotacion_planilla,
          huesped: nombreCompleto(e.huespedes),
          huesped_id: e.huesped_id,
        }));
      const activa = (r) => ({ ...r, cambiadas: r.cambiadas.filter((f) => !f.ya.archivado_en) });
      mostrar(
        {
          r: comparar(
            x.celdas,
            existentes,
            hue.map((h) => ({ id: h.id, nombre: nombreCompleto(h), celular: h.celular })),
            hoy(),
            new Set(x.reservas),
          ),
          i: activa(compararCobros(x.cobros, cuentan(ing))),
          g: activa(compararGastos(x.gastos, cuentan(gas))),
        },
        new Set(cuartos.map((c) => c.nombre)),
        archivo.name,
        x,
      );
      estado.textContent = '';
    } catch (e) {
      estado.textContent = '';
      error.textContent = e.message;
    }
    entrada.disabled = false;
    entrada.value = '';
  }

  function mostrar({ r, i, g }, cuartos, nombre, x) {
    const raras = [...r.nuevas, ...r.superpuestas].filter((e) => !cuartos.has(e.habitacion)),
      nuevas = r.nuevas.filter((e) => cuartos.has(e.habitacion)),
      choques = r.superpuestas.filter((e) => cuartos.has(e.habitacion));
    const si = { reservas: new Set(nuevas), ingresos: new Set(i.nuevas), gastos: new Set(g.nuevas), cambios: new Set() };
    const boton = el('button', { clase: 'boton principal', onclick: guardar }),
      total = () => Object.values(si).reduce((t, s) => t + s.size, 0);
    const pintar = () => {
      const n = total();
      boton.disabled = !n && !copiar.checked;
      boton.textContent = n
        ? `Guardar ${cant(n, 'dato', 'datos')}`
        : copiar.checked
          ? 'Actualizar las hojas para consultar'
          : 'Nada para guardar';
    };
    const tilde = (s, e, texto) =>
      el('input', {
        type: 'checkbox',
        checked: s.has(e),
        'aria-label': texto,
        onchange: (ev) => {
          if (ev.target.checked) s.add(e);
          else s.delete(e);
          pintar();
        },
      });
    const reserva = (e) => {
      const q = e.nombre || 'Sin nombre',
        ficha = el(
          'select',
          {
            'aria-label': `Ficha para ${q}`,
            onchange: () => {
              e.huesped_id = +ficha.value || null;
            },
          },
          el('option', { value: '' }, 'Crear ficha nueva'),
          e.candidatos.map((h) => el('option', { value: h.id, selected: h.id === e.huesped_id }, `Es ${h.nombre}`)),
        );
      return el(
        'li',
        { clase: 'reserva-excel' },
        tilde(si.reservas, e, `Cargar ${q}, ${fecha(e.ingreso)}`),
        el(
          'div',
          {},
          el('strong', {}, q),
          el(
            'span',
            { clase: 'suave' },
            [
              `${fecha(e.ingreso)} al ${fecha(e.egreso)}`,
              `habitación ${e.habitacion}`,
              e.personas && `${e.personas} pers.`,
              e.importe && pesos(e.importe),
            ]
              .filter(Boolean)
              .join(' · '),
          ),
          e.ya && el('span', { clase: 'insignia rojo' }, `En esas fechas está ${e.ya.huesped}`),
          e.nota && el('span', { clase: 'detalle corto suave' }, e.nota),
        ),
        etiqueta({ estado: e.estado, uso_interno: e.familia }),
        ficha,
      );
    };
    const cuando = (m) => (m.mes ? `${MESES[m.mes - 1]} ${m.anio}` : `Todo ${m.anio}`),
      simple = (s, m, titulo, detalle) =>
        el(
          'li',
          { clase: 'reserva-excel simple' },
          tilde(s, m, `Cargar ${titulo}, ${cuando(m)}`),
          el('div', {}, el('strong', {}, titulo), el('span', { clase: 'suave' }, detalle)),
        );
    const cobro = (m) =>
        simple(
          si.ingresos,
          m,
          m.concepto || m.comprobante || 'Sin detalle',
          [
            pesos(m.cobrado),
            m.fecha ? fecha(m.fecha) : cuando(m),
            m.comprobante,
            m.facturado && `facturado ${pesos(m.facturado)}`,
          ]
            .filter(Boolean)
            .join(' · '),
        ),
      gasto = (m) =>
        simple(si.gastos, m, m.concepto, [pesos(m.importe), cuando(m), m.kwh && `${m.kwh} kWh`].filter(Boolean).join(' · '));
    const cambio = (tabla, m, titulo, antes, despues, campos) => {
      const c = { tabla, id: m.ya.id, modificado_en: m.ya.modificado_en, campos };
      return el(
        'li',
        { clase: 'reserva-excel simple' },
        tilde(si.cambios, c, `Corregir ${titulo}`),
        el(
          'div',
          {},
          el('strong', {}, titulo),
          el('span', { clase: 'suave' }, `En el sistema: ${antes}`),
          el('span', {}, `En el Excel: ${despues}`),
        ),
      );
    };
    const cobroTexto = (m) =>
      [
        pesos(m.cobrado),
        m.concepto,
        m.comprobante,
        m.fecha ? fecha(m.fecha) : cuando(m),
        Number(m.facturado) && `facturado ${pesos(m.facturado)}`,
      ]
        .filter(Boolean)
        .join(' · ');
    const cambios = [
      ...r.cambiadas.map((m) =>
        cambio(
          'estadias',
          m,
          `${m.ya.huesped}, habitación ${m.habitacion}`,
          `${fecha(m.ya.ingreso)} al ${fecha(m.ya.egreso)}`,
          `${fecha(m.ingreso)} al ${fecha(m.egreso)}`,
          {
            ingreso: m.ingreso,
            egreso: m.egreso,
            anotacion_planilla:
              [(m.textos || [m.texto]).filter(Boolean).join(' / '), m.nota].filter(Boolean).join('\n') || m.ya.anotacion,
          },
        ),
      ),
      ...i.cambiadas.map((m) =>
        cambio('ingresos', m, m.ya.concepto || m.ya.comprobante || 'Cobro', cobroTexto(m.ya), cobroTexto(m), {
          anio: m.anio,
          mes: m.mes,
          fecha: m.fecha,
          comprobante: m.comprobante,
          concepto: m.concepto,
          cobrado: m.cobrado,
          facturado: m.facturado,
        }),
      ),
      ...g.cambiadas.map((m) =>
        cambio('gastos', m, `${m.concepto}, ${cuando(m)}`, pesos(m.ya.importe), pesos(m.importe), {
          importe: m.importe,
          kwh: m.kwh,
        }),
      ),
    ];
    const grupo = (titulo, texto, l, fila, abierto) => {
      if (!l.length) return null;
      const lista = el('ul', { clase: 'lista' }, l.map(fila));
      const todos = (v) => () =>
        lista.querySelectorAll('input[type=checkbox]').forEach((c) => {
          if (c.checked !== v) c.click();
        });
      return el(
        'details',
        { clase: 'grupo-excel', open: abierto },
        el('summary', {}, `${titulo} (${l.length})`),
        el('p', { clase: 'suave' }, texto),
        l.length > 1 &&
          el(
            'div',
            { clase: 'acciones' },
            el('button', { clase: 'enlace', onclick: todos(true) }, 'Tildar todo'),
            el('button', { clase: 'enlace', onclick: todos(false) }, 'Destildar todo'),
          ),
        lista,
      );
    };
    const cantNuevas = nuevas.length + i.nuevas.length + g.nuevas.length,
      area = (t, n, y) =>
        el(
          'div',
          { clase: 'tarjeta ' + (n ? 'verde' : '') },
          el('span', {}, t),
          el(
            'strong',
            {},
            cant(n, 'nueva', 'nuevas').replace(/nuev./, (z) => (t === 'Reservas' ? z : z.replace('a', 'o'))),
          ),
          el('small', {}, `${y.toLocaleString('es-AR')} ya estaban`),
        );
    const copiar = el('input', { type: 'checkbox', checked: true, id: 'copiar-hojas' });
    resultado.replaceChildren(
      ...[
        el('h3', {}, nombre),
        el(
          'div',
          { clase: 'tarjetas tres' },
          area('Reservas', nuevas.length, r.iguales.length),
          area('Cobros', i.nuevas.length, i.iguales.length),
          area('Gastos', g.nuevas.length, g.iguales.length),
        ),
        !cantNuevas &&
          !choques.length &&
          !cambios.length &&
          el(
            'div',
            { clase: 'vacio' },
            icono('listo'),
            el('h2', {}, 'No hay nada nuevo'),
            el('p', {}, 'Todo lo de este Excel ya está en el sistema.'),
          ),
        x.dudosos.length > 0 &&
          el(
            'p',
            { clase: 'nota' },
            `Revisá las fechas de ${x.dudosos.map((b) => `${b.hoja}, fila ${b.fila}`).join('; ')}: los días escritos no coinciden con el calendario.`,
          ),
        raras.length > 0 &&
          el(
            'p',
            { clase: 'nota' },
            `No se pueden cargar ${raras.length} reservas porque la habitación no existe en el sistema: ${[...new Set(raras.map((e) => e.habitacion || 'vacía'))].join(', ')}.`,
          ),
        grupo('Reservas nuevas', 'Si alguien ya vino, elegí su ficha para que sume a su historial.', nuevas, reserva, true),
        grupo(
          'Reservas que se superponen',
          'Hay otra persona en esa habitación y esas fechas. Vienen sin tildar: cargalas solo si corresponde.',
          choques,
          reserva,
          true,
        ),
        grupo(
          'Cobros nuevos',
          'Se unen solos a su reserva cuando hay un único huésped posible.',
          i.nuevas,
          cobro,
          i.nuevas.length < 30,
        ),
        grupo('Gastos nuevos', 'De la hoja Res, por mes y concepto.', g.nuevas, gasto, g.nuevas.length < 30),
        grupo(
          'Distintas entre el Excel y el sistema',
          'Vienen sin tildar. Tildá las que quieras corregir con lo que dice el Excel; el resto queda como está.',
          cambios,
          (n) => n,
          true,
        ),
        grupo(
          'Reservas que ya no figuran en el Excel',
          'Pueden haberse cancelado o cambiado de habitación. No se tocan.',
          r.ausentes,
          (e) =>
            el(
              'li',
              { clase: 'fila' },
              el('a', { href: `#/huesped/${e.huesped_id}` }, e.huesped),
              el('span', { clase: 'suave' }, `Habitación ${e.habitacion} · ${fecha(e.ingreso)} al ${fecha(e.egreso)}`),
            ),
        ),
        el(
          'label',
          { clase: 'opcion', for: 'copiar-hojas' },
          copiar,
          'Actualizar también las hojas para consultar (insumos, dulces, obras, viajes y las demás)',
        ),
        el('div', { clase: 'barra-guardar' }, boton),
      ].filter(Boolean),
    );
    pintar();
    copiar.addEventListener('change', pintar);

    async function guardar() {
      boton.disabled = true;
      boton.textContent = 'Guardando…';
      error.textContent = '';
      const n = total(),
        sin = (l) => [...l].map(({ ya, ...m }) => m);
      let res = null;
      try {
        if (n)
          res = await ejecutar('importar_excel', {
            lote: `${hoy()}-${crypto.randomUUID().slice(0, 8)}`,
            archivo: nombre,
            reservas: paraGuardar([...si.reservas]),
            ingresos: sin(si.ingresos),
            gastos: sin(si.gastos),
            cambios: [...si.cambios],
          });
      } catch (e) {
        error.textContent = `${e.message} No se guardó nada.`;
        pintar();
        return;
      }
      let filas = 0,
        falla = '';
      if (copiar.checked)
        try {
          for (const [k, h] of x.copia.entries()) {
            boton.textContent = `Actualizando hojas: ${k + 1} de ${x.copia.length}`;
            filas += await ejecutar('actualizar_copia', { nombre: h.hoja, filas: h.filas });
          }
        } catch (e) {
          falla = `Los datos se guardaron, pero las hojas para consultar quedaron a medias: ${e.message}`;
        }
      avisar('Listo');
      dispatchEvent(new Event('alertas-cambiaron'));
      pintarHistorial();
      scrollTo({ top: 0, behavior: 'smooth' });
      resultado.replaceChildren(
        ...[
          el(
            'div',
            { clase: 'vacio' },
            icono('listo'),
            el('h2', {}, 'Carga terminada'),
            el('p', {}, res ? contar(res) : 'No había datos nuevos.'),
            copiar.checked &&
              !falla &&
              el(
                'p',
                { clase: 'suave' },
                filas
                  ? `Hojas para consultar: ${cant(filas, 'fila actualizada', 'filas actualizadas')}.`
                  : 'Las hojas para consultar ya estaban al día.',
              ),
            el(
              'div',
              { clase: 'acciones' },
              el('a', { clase: 'boton', href: '#/ocupacion' }, 'Ver Ocupación'),
              el('a', { clase: 'boton', href: '#/numeros' }, 'Ver Números'),
            ),
          ),
          falla && el('p', { clase: 'error' }, falla),
        ].filter(Boolean),
      );
    }
  }
}
