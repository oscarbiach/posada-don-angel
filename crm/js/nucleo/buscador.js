// Buscar o ir a cualquier parte desde el teclado: Ctrl + K. Encuentra huéspedes, secciones y fechas («15/1»).
import { leer } from './api.js?v=edcc94a6';
import { filtroBusqueda, hoy, normalizar, nombreCompleto } from './formato.js?v=edcc94a6';
import { icono } from './iconos.js?v=edcc94a6';
import { familiaCorta } from '../huespedes/parentesco.js?v=edcc94a6';
import { el } from './interfaz.js?v=edcc94a6';

// «15/1» o «15/1/2027». Sin año, la próxima vez que llegue ese día. Se prueba en pruebas/buscador.prueba.js
export function leerFecha(texto, dia = hoy()) {
  const m = texto.trim().match(/^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2}|\d{4}))?$/);
  if (!m) return null;
  const armar = (anio) => `${anio}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`,
    propio = m[3] && (m[3].length === 2 ? `20${m[3]}` : m[3]);
  const iso = propio ? armar(propio) : armar(dia.slice(0, 4)) >= dia ? armar(dia.slice(0, 4)) : armar(+dia.slice(0, 4) + 1);
  const d = new Date(`${iso}T12:00:00Z`);
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === iso ? iso : null;
}

let abierto = false;
// destinos: [{ texto, detalle, icono, ir }]. alFecha(iso) abre Ocupación en ese día.
export function abrirBuscador(destinos, alFecha) {
  if (abierto || document.querySelector('dialog[open]')) return;
  abierto = true;
  let opciones = [],
    elegida = 0,
    turno = 0,
    espera;
  const lista = el('ul', { clase: 'buscador-lista', role: 'listbox', id: 'buscador-lista', 'aria-label': 'Resultados' });
  const entrada = el('input', {
    type: 'search',
    placeholder: 'Un huésped, una sección o una fecha como 15/1',
    'aria-label': 'Buscar en todo el sistema',
    role: 'combobox',
    'aria-controls': 'buscador-lista',
    'aria-expanded': 'true',
    autocomplete: 'off',
  });
  const d = el(
    'dialog',
    { clase: 'buscador-panel', 'aria-label': 'Buscar' },
    el(
      'div',
      { clase: 'buscador-entrada' },
      icono('lupa'),
      entrada,
      el('button', { clase: 'boton chico', type: 'button', onclick: () => d.close() }, 'Cerrar'),
    ),
    lista,
  );
  const ejecutar = (o) => {
    d.close();
    o.ir();
  };
  const marcar = (n) => {
    elegida = opciones.length ? (n + opciones.length) % opciones.length : 0;
    [...lista.children].forEach((li, i) => {
      li.setAttribute('aria-selected', String(i === elegida));
      if (i === elegida) li.scrollIntoView({ block: 'nearest' });
    });
    entrada.setAttribute('aria-activedescendant', opciones.length ? `b-${elegida}` : '');
  };
  const pintar = (l) => {
    opciones = l;
    lista.replaceChildren(
      ...(l.length
        ? l.map((o, i) =>
            el(
              'li',
              { role: 'option', id: `b-${i}`, onclick: () => ejecutar(o), onpointermove: () => elegida !== i && marcar(i) },
              icono(o.icono),
              el('strong', {}, o.texto),
              el('span', { clase: 'suave' }, o.detalle || ''),
            ),
          )
        : [el('li', { clase: 'suave sin-resultados' }, 'No encontré nada con eso.')]),
    );
    marcar(0);
  };
  async function buscar() {
    const texto = entrada.value.trim(),
      mio = ++turno,
      iso = leerFecha(texto),
      n = normalizar(texto);
    const fijas = [
      ...(iso
        ? [
            {
              texto: `Ver el ${iso.split('-').reverse().join('/')}`,
              detalle: 'Ocupación',
              icono: 'ocupacion',
              ir: () => alFecha(iso),
            },
          ]
        : []),
      ...destinos.filter((x) => !n || normalizar(`${x.texto} ${x.detalle || ''}`).includes(n)),
    ];
    if (texto.length < 2 || iso) {
      pintar(fijas);
      return;
    }
    try {
      const l = await leer(
        `huespedes_resumen?select=id,apellido,nombre,ciudad,estadias,pareja,hijos&archivado_en=is.null${filtroBusqueda(texto)}&order=ultima.desc.nullslast&limit=8`,
      );
      if (mio === turno)
        pintar([
          ...l.map((h) => ({
            texto: nombreCompleto(h),
            detalle: [familiaCorta(h), `${h.estadias} ${h.estadias === 1 ? 'estadía' : 'estadías'}`, h.ciudad]
              .filter(Boolean)
              .join(' · '),
            icono: 'huespedes',
            ir: () => {
              location.hash = `#/huesped/${h.id}`;
            },
          })),
          ...fijas,
        ]);
    } catch {
      if (mio === turno) pintar(fijas);
    }
  }
  entrada.addEventListener('input', () => {
    clearTimeout(espera);
    espera = setTimeout(buscar, 160);
  });
  entrada.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      marcar(elegida + (e.key === 'ArrowDown' ? 1 : -1));
    }
    if (e.key === 'Enter' && opciones[elegida]) {
      e.preventDefault();
      ejecutar(opciones[elegida]);
    }
  });
  d.addEventListener('click', (e) => {
    if (e.target === d) d.close();
  });
  d.addEventListener('close', () => {
    abierto = false;
    clearTimeout(espera);
    turno += 1;
    d.remove();
  });
  document.body.append(d);
  d.showModal();
  buscar();
  entrada.focus();
}
