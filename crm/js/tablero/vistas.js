// Tablero principal: cómo está la posada hoy y cómo viene la temporada.
import { ejecutar, leer } from '../nucleo/api.js?v=bc03ecee';
import { fecha, hoy, nombreCompleto, sumarDias } from '../nucleo/formato.js?v=bc03ecee';
import { barras, columnas } from '../nucleo/graficos.js?v=bc03ecee';
import { icono } from '../nucleo/iconos.js?v=bc03ecee';
import { el, poner, turno } from '../nucleo/interfaz.js?v=bc03ecee';
import { leerAlertas } from '../alertas/vistas.js?v=bc03ecee';
import { TIPOS, cuando, fechasFuertes } from '../alertas/textos.js?v=bc03ecee';
import { inicioTemporada, otraTemporada, senal, temporada } from '../estadias/estados.js?v=bc03ecee';
import { cambiarHuesped, editarEstadia, leerHabitaciones } from '../estadias/formulario.js?v=bc03ecee';
import { CAMPOS, etiqueta, nuevaReserva } from '../estadias/vistas.js?v=bc03ecee';
import { filtrarPorTemporada } from '../huespedes/lista.js?v=bc03ecee';
import { abrirSemana, leerSemanas } from '../fechas/vistas.js?v=bc03ecee';
import { esFloja, tramo } from '../fechas/calculos.js?v=bc03ecee';
import { cargarContacto, SIN_NOMBRE } from '../huespedes/contacto.js?v=bc03ecee';
import { resumenViaje } from '../viaje/vistas.js?v=bc03ecee';
import { contarNuevas, contarSugerencias } from '../consultas/vistas.js?v=bc03ecee';
import { fachada } from './fachada.js?v=bc03ecee';
import { pesos } from '../numeros/calculos.js?v=bc03ecee';

const MES = ['jul', 'ago', 'sep', 'oct', 'nov', 'dic', 'ene', 'feb', 'mar', 'abr', 'may', 'jun'];
// Pasa las filas por mes a 12 valores, de julio a junio.
export const porTemporada = (filas, t, campo) =>
  MES.map((_, i) => {
    const mes = ((i + 6) % 12) + 1,
      anio = +t.slice(0, 4) + (i > 5 ? 1 : 0);
    return Number(filas.find((f) => f.anio === anio && f.mes === mes)?.[campo] || 0);
  });
const sumar = (l) => l.reduce((t, x) => t + x, 0);

let elegida;
export async function vistaTablero(raiz) {
  const d = hoy(),
    actual = temporada(d);
  const vigente = turno(raiz);
  const [hab, est, mensual, todasLasAlertas, mesActual, semanas, consultas, sugerencias] = await Promise.all([
    leerHabitaciones(),
    leer(`estadias?${CAMPOS}&estado=in.(reservada,alojada)&egreso=gte.${d}&order=ingreso&limit=500`),
    ejecutar('ocupacion_mensual', {}),
    leerAlertas(),
    leer(`ingresos?select=cobrado&archivado_en=is.null&anio=eq.${+d.slice(0, 4)}&mes=eq.${+d.slice(5, 7)}&limit=1000`),
    leerSemanas(),
    contarNuevas().catch(() => 0),
    contarSugerencias().catch(() => 0),
  ]);
  const temporadas = [...new Set([actual, ...mensual.map((f) => temporada(`${f.anio}-${String(f.mes).padStart(2, '0')}-01`))])]
    .sort()
    .reverse();
  const conDatos = (t) => sumar(porTemporada(mensual, t, 'noches')) > 0;
  elegida ??= conDatos(actual) ? actual : temporadas.find(conDatos) || actual;
  const previa = otraTemporada(elegida, -1);
  const porHab = await ejecutar('ocupacion_habitacion', {
    desde: inicioTemporada(elegida),
    hasta: inicioTemporada(otraTemporada(elegida, 1)),
  });
  const activas = hab.filter((h) => h.activa),
    adentro = est.filter((e) => e.ingreso <= d && e.egreso > d),
    llegan = est.filter((e) => e.ingreso === d),
    salen = est.filter((e) => e.egreso === d),
    proximas = est.filter((e) => e.ingreso > d && !e.uso_interno),
    repintar = () => vistaTablero(raiz);
  const y = (f) => async () => {
    if (await f()) repintar();
  };
  const ocupadas = new Set(adentro.map((e) => e.habitacion_id)).size;
  const semana = sumar(
    Array.from(
      { length: 7 },
      (_, i) =>
        new Set(est.filter((e) => e.ingreso <= sumarDias(d, i) && e.egreso > sumarDias(d, i)).map((e) => e.habitacion_id)).size,
    ),
  );
  // Igual que el globo de la barra: los datos por completar se ven en Alertas, pero no se cuentan como pendientes.
  const alertas = todasLasAlertas.filter((a) => a.tipo !== 'completar'),
    urgentes = alertas.filter((a) => TIPOS[a.tipo][2] === 'urgente').length;
  const dato = (ico, titulo, valor, detalle, href, urge) =>
    el(
      href ? 'a' : 'div',
      { href },
      el('span', {}, icono(ico), titulo),
      el('strong', {}, String(valor)),
      el('small', { clase: urge ? 'urge' : '' }, detalle),
    );
  const cuarto = (h) => {
    const e = adentro.find((x) => x.habitacion_id === h.id),
      sig = est.find((x) => x.habitacion_id === h.id && x.ingreso > d),
      sale = !e && salen.find((x) => x.habitacion_id === h.id),
      s = e ? senal(e) : 'libre';
    return el(
      'button',
      {
        clase: 'pieza ' + s,
        onclick: y(() =>
          e
            ? editarEstadia(e, e.huespedes)
            : nuevaReserva({ habitacion_id: h.id, ingreso: d, egreso: sumarDias(d, 1), estado: 'reservada' }),
        ),
      },
      el('span', { clase: 'arco' }, el('span', { clase: 'pieza-numero' }, h.nombre)),
      el('strong', {}, e ? nombreCompleto(e.huespedes) : sale ? 'Sale hoy' : 'Libre'),
      el(
        'small',
        {},
        e
          ? `hasta el ${fecha(e.egreso).slice(0, 5)}`
          : sale
            ? nombreCompleto(sale.huespedes)
            : sig
              ? `se ocupa el ${fecha(sig.ingreso).slice(0, 5)}`
              : `para ${h.capacidad}`,
      ),
    );
  };
  const falta = (e) =>
    !e.uso_interno &&
    (e.huespedes.apellido === SIN_NOMBRE
      ? el('button', { clase: 'boton chico', onclick: y(() => cambiarHuesped(e, e.huespedes)) }, 'Poner nombre')
      : !e.huespedes.celular &&
        el(
          'button',
          {
            clase: 'boton chico',
            'aria-label': `Cargar contacto de ${nombreCompleto(e.huespedes)}`,
            onclick: y(() => cargarContacto(e.huespedes.id, e)),
          },
          'Cargar contacto',
        ));
  const movimiento = (titulo, l, vacio, texto, tope = 8) =>
    el(
      'section',
      { clase: 'panel-blanco' },
      el('h2', {}, titulo),
      l.length
        ? el(
            'ul',
            { clase: 'movimientos' },
            l
              .slice(0, tope)
              .map((e) =>
                el(
                  'li',
                  {},
                  el(
                    'a',
                    { href: `#/huesped/${e.huespedes.id}` },
                    el('strong', {}, nombreCompleto(e.huespedes)),
                    el(
                      'span',
                      { clase: 'suave' },
                      [
                        e.habitaciones && `Habitación ${e.habitaciones.nombre}`,
                        e.cantidad_personas && `${e.cantidad_personas} pers.`,
                        texto(e),
                      ]
                        .filter(Boolean)
                        .join(' · '),
                    ),
                  ),
                  el('div', { clase: 'lado' }, etiqueta(e), falta(e)),
                ),
              ),
          )
        : el('p', { clase: 'suave' }, vacio),
    );
  const ta = porTemporada(mensual, elegida, 'noches'),
    tb = porTemporada(mensual, previa, 'noches'),
    dif = sumar(tb) ? Math.round((sumar(ta) / sumar(tb) - 1) * 100) : null;
  const historia = temporadas.filter(conDatos).slice(0, 9).reverse(),
    estadias = historia.map((t) => sumar(porTemporada(mensual, t, 'estadias')));
  const fuertes = est.length
    ? fechasFuertes(d)
        .map((f) => ({
          ...f,
          libres:
            activas.length -
            new Set(est.filter((e) => e.ingreso < f.hasta && e.egreso > f.desde).map((e) => e.habitacion_id)).size,
        }))
        .filter((f) => f.libres > 0)
    : [];
  const flojas = est.length ? semanas.filter(esFloja).slice(0, 5) : [];
  if (!vigente()) return;
  poner(
    raiz,
    fachada({
      habitaciones: activas.map(cuarto),
      encabezado: el(
        'div',
        { clase: 'encabezado' },
        el(
          'div',
          {},
          el('h1', {}, 'La posada hoy'),
          el(
            'p',
            { clase: 'periodo' },
            new Date().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }),
          ),
        ),
        el(
          'button',
          { clase: 'boton principal', onclick: y(() => nuevaReserva({ ingreso: d, estado: 'reservada' })) },
          icono('mas'),
          'Nueva reserva',
        ),
      ),
    }),
    consultas > 0 &&
      el(
        'a',
        { clase: 'aviso-consultas', href: '#/consultas' },
        icono('mensaje'),
        el(
          'strong',
          {},
          consultas === 1 ? 'Hay una consulta de la web sin responder' : `Hay ${consultas} consultas de la web sin responder`,
        ),
        el('span', {}, 'Ver'),
      ),
    sugerencias > 0 &&
      el(
        'a',
        { clase: 'aviso-consultas', href: '#/consultas' },
        icono('mensaje'),
        el('strong', {}, sugerencias === 1 ? 'Hay una sugerencia nueva' : `Hay ${sugerencias} sugerencias nuevas`),
        el('span', {}, 'Ver'),
      ),
    !est.length &&
      el(
        'p',
        { clase: 'nota' },
        'Todavía no hay reservas cargadas de hoy en adelante. Apenas las carguen, acá van a ver ocupación, llegadas y salidas.',
      ),
    el(
      'div',
      { clase: 'resumen' },
      el(
        'div',
        {},
        el('span', {}, icono('cama'), 'Habitaciones ocupadas'),
        el('strong', {}, `${ocupadas} de ${activas.length}`),
        el(
          'div',
          { clase: 'tramos', role: 'img', 'aria-label': `${ocupadas} de ${activas.length} habitaciones ocupadas` },
          activas.map((_, i) => el('i', { clase: i < ocupadas ? 'lleno' : '' })),
        ),
        el('small', {}, `${Math.round((semana / (activas.length * 7)) * 100)} % en los próximos 7 días`),
      ),
      dato(
        'entra',
        'Llegan hoy',
        llegan.length,
        llegan.length ? `${sumar(llegan.map((e) => e.cantidad_personas || 0))} personas` : 'Sin ingresos',
      ),
      dato('sale', 'Se van hoy', salen.length, salen.length ? 'Preparar habitaciones' : 'Sin salidas'),
      dato('dinero', 'Cobrado este mes', pesos(sumar(mesActual.map((i) => Number(i.cobrado)))), 'Ver los números', '#/numeros'),
      dato(
        'alertas',
        'Alertas',
        alertas.length,
        urgentes ? `${urgentes} para hoy` : 'Ninguna urgente',
        '#/alertas',
        urgentes > 0,
      ),
    ),
    el(
      'div',
      { clase: 'columnas' },
      movimiento('Próximas llegadas', proximas, 'No hay reservas próximas.', (e) =>
        [cuando(e.ingreso, d), resumenViaje(e.huespedes)].filter(Boolean).join(' · '),
      ),
      movimiento(
        'Alojados',
        [...salen, ...adentro],
        'No hay nadie alojado.',
        (e) => (e.egreso === d ? 'se va hoy' : `hasta el ${fecha(e.egreso).slice(0, 5)}`),
        30,
      ),
    ),
    (flojas.length > 0 || fuertes.length > 0) &&
      el(
        'div',
        { clase: 'columnas' + (flojas.length && fuertes.length ? '' : ' una') },
        flojas.length > 0 &&
          el(
            'section',
            { clase: 'panel-blanco' },
            el('h2', {}, 'Semanas flojas'),
            el(
              'ul',
              { clase: 'movimientos' },
              flojas.map((s) =>
                el(
                  'li',
                  {},
                  el(
                    'span',
                    {},
                    el('strong', {}, tramo(s.desde, s.hasta)),
                    el(
                      'span',
                      { clase: 'suave' },
                      `${s.reservadas} ${s.reservadas === 1 ? 'noche reservada' : 'noches reservadas'}, suelen ser ${Math.round(s.habitual)}`,
                    ),
                  ),
                  el(
                    'button',
                    {
                      clase: 'boton chico',
                      'aria-label': `A quién invitar del ${tramo(s.desde, s.hasta)}`,
                      onclick: () => abrirSemana(s.desde),
                    },
                    'A quién invitar',
                  ),
                ),
              ),
            ),
          ),
        fuertes.length > 0 &&
          el(
            'section',
            { clase: 'panel-blanco' },
            el('h2', {}, 'Fechas fuertes con lugar'),
            el(
              'ul',
              { clase: 'movimientos' },
              fuertes.map((f) =>
                el(
                  'li',
                  {},
                  el(
                    'span',
                    {},
                    el('strong', {}, f.nombre),
                    el('span', { clase: 'suave' }, `${fecha(f.desde)} al ${fecha(f.hasta)}`),
                  ),
                  el('b', {}, `${f.libres} ${f.libres === 1 ? 'libre' : 'libres'}`),
                ),
              ),
            ),
          ),
      ),
    el(
      'div',
      { clase: 'encabezado' },
      el('h2', {}, `Temporada ${elegida}`),
      el(
        'select',
        {
          'aria-label': 'Temporada',
          onchange: (e) => {
            elegida = e.target.value;
            repintar();
          },
        },
        temporadas.map((t) => el('option', { value: t, selected: t === elegida }, t)),
      ),
    ),
    el(
      'div',
      { clase: 'columnas' },
      el(
        'section',
        { clase: 'panel-blanco ancho-doble' },
        el('h3', {}, 'Noches de huéspedes por mes'),
        el(
          'p',
          { clase: 'suave' },
          `${sumar(ta)} noches${dif == null ? '' : `, ${Math.abs(dif)} % ${dif < 0 ? 'menos' : 'más'} que en ${previa}`}`,
        ),
        columnas({
          titulo: 'Noches por mes',
          etiquetas: MES,
          series: [
            { nombre: elegida, clase: 'c-vino', valores: ta },
            { nombre: previa, clase: 'c-piedra', valores: tb },
          ],
        }),
      ),
      el(
        'section',
        { clase: 'panel-blanco' },
        el('h3', {}, 'Noches por habitación'),
        barras(porHab.map((x) => ({ nombre: `N.º ${x.habitacion}`, valor: x.noches, clase: 'c-rio' }))),
      ),
      el(
        'section',
        { clase: 'panel-blanco' },
        el('h3', {}, 'Estadías por temporada'),
        el('p', { clase: 'suave' }, 'Tocá una para ver quiénes vinieron.'),
        columnas({
          titulo: 'Estadías por temporada',
          etiquetas: historia.map((t) => t.slice(2)),
          series: [{ nombre: 'Estadías', clase: 'c-pino', valores: estadias }],
          alTocar: (i) => filtrarPorTemporada(historia[i]),
        }),
      ),
    ),
  );
}
