import { leer } from '../nucleo/api.js?v=a2f2d372';
import { filtroBusqueda, nombreCompleto } from '../nucleo/formato.js?v=a2f2d372';
import { el } from '../nucleo/interfaz.js?v=a2f2d372';

const alcanza = (texto) => texto.trim().length >= 2 && Boolean(filtroBusqueda(texto));
const buscarFichas = (texto, cuantas, excluir = 0) =>
  leer(
    `huespedes?select=id,apellido,nombre,ciudad,celular,estadias(count)&estadias.archivado_en=is.null&archivado_en=is.null&id=neq.${excluir}${filtroBusqueda(texto)}&order=apellido,nombre,id&limit=${cuantas}`,
  );
const vecesQueVino = (h) => h.estadias?.[0]?.count ?? 0;
const resumenFicha = (h) => [h.ciudad, h.celular, `Estadías: ${vecesQueVino(h)}`].filter(Boolean).join(' · ');

// Casilla del formulario de reserva: busca mientras se escribe y deja elegir una ficha o anotar a alguien nuevo.
// Su valor es el id de la ficha, «nuevo» o vacío. alElegir recibe la ficha, o null y el texto escrito si es alguien nuevo.
// inicial: texto con el que arranca la búsqueda, por ejemplo el nombre que vino en una consulta.
export function campoHuesped(comunes, alElegir, inicial = '') {
  let turno = 0,
    espera;
  const valor = el('input', { type: 'hidden', name: comunes.name }),
    lista = el('ul', { clase: 'lista' }),
    estado = el('small', { role: 'status' }),
    elegido = el('div', { clase: 'huesped-elegido', hidden: true });
  const buscador = el('input', {
    id: comunes.id,
    type: 'search',
    autocomplete: 'off',
    'aria-required': 'true',
    placeholder: 'Nombre, documento o celular',
  });
  const nuevo = el('button', { clase: 'boton chico', type: 'button', onclick: () => elegir(null) }, 'Es alguien nuevo');
  const busqueda = el('div', { clase: 'huesped-busqueda' }, buscador, estado, lista, nuevo);
  const avisarCambio = () => valor.dispatchEvent(new Event('input', { bubbles: true }));
  function elegir(h) {
    clearTimeout(espera);
    turno++;
    valor.value = h ? h.id : 'nuevo';
    busqueda.hidden = true;
    elegido.hidden = false;
    elegido.replaceChildren(
      el(
        'span',
        {},
        el('strong', {}, h ? nombreCompleto(h) : 'Alguien nuevo'),
        el('small', {}, h ? resumenFicha(h) : 'La ficha se crea al guardar la reserva'),
      ),
      el(
        'button',
        {
          clase: 'boton chico',
          type: 'button',
          onclick: () => {
            valor.value = '';
            elegido.hidden = true;
            busqueda.hidden = false;
            avisarCambio();
            buscador.focus();
          },
        },
        'Cambiar',
      ),
    );
    alElegir(h, buscador.value.trim());
    avisarCambio();
  }
  async function buscar() {
    const mio = ++turno;
    if (!alcanza(buscador.value)) {
      lista.replaceChildren();
      estado.textContent = '';
      return;
    }
    try {
      const filas = await buscarFichas(buscador.value, 6);
      if (mio !== turno) return;
      lista.replaceChildren(
        ...filas.map((h) =>
          el(
            'li',
            {},
            el(
              'button',
              { clase: 'fila', type: 'button', onclick: () => elegir(h) },
              el('strong', {}, nombreCompleto(h)),
              el('span', { clase: 'suave' }, resumenFicha(h)),
            ),
          ),
        ),
      );
      estado.textContent = !filas.length
        ? 'No está en el libro.'
        : filas.length === 6
          ? 'Hay más: seguí escribiendo para acotar.'
          : 'Tocá la ficha si es esa persona.';
    } catch (e) {
      if (mio === turno) estado.textContent = e.message;
    }
  }
  buscador.addEventListener('input', () => {
    clearTimeout(espera);
    espera = setTimeout(buscar, 250);
  });
  // Enter busca; no intenta guardar una reserva a medio cargar.
  buscador.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') e.preventDefault();
  });
  if (inicial) {
    buscador.value = inicial;
    buscar();
  }
  return el('div', { clase: 'elegir-huesped' }, valor, busqueda, elegido);
}

// Abre un buscador y devuelve la ficha elegida, o null si se cancela.
export function elegirHuesped({ titulo, texto, excluir, permitirNuevo }) {
  return new Promise((listo) => {
    let elegido = null,
      turno = 0,
      espera;
    const lista = el('ul', { clase: 'lista' });
    const estado = el('p', { clase: 'suave', role: 'status' }, 'Escribí al menos 2 letras.');
    const buscador = el('input', {
      type: 'search',
      'aria-label': 'Buscar la ficha',
      placeholder: 'Nombre, documento, celular o ciudad',
    });
    const d = el(
      'dialog',
      { clase: 'panel', 'aria-label': titulo },
      el('header', {}, el('h2', {}, titulo)),
      el(
        'form',
        { onsubmit: (e) => e.preventDefault() },
        el('div', { clase: 'selector' }, el('p', { clase: 'suave' }, texto), buscador, estado, lista),
        el(
          'footer',
          {},
          el('button', { clase: 'boton', type: 'button', onclick: () => d.close() }, 'Cancelar'),
          permitirNuevo &&
            el(
              'button',
              {
                clase: 'boton principal',
                type: 'button',
                onclick: () => {
                  elegido = 'nuevo';
                  d.close();
                },
              },
              'Crear ficha nueva',
            ),
        ),
      ),
    );
    async function buscar() {
      const mio = ++turno;
      if (!alcanza(buscador.value)) {
        lista.replaceChildren();
        estado.textContent = 'Escribí al menos 2 letras.';
        return;
      }
      try {
        const filas = await buscarFichas(buscador.value, 30, excluir);
        if (mio !== turno) return;
        lista.replaceChildren(
          ...filas.map((h) =>
            el(
              'li',
              {},
              el(
                'button',
                {
                  clase: 'fila',
                  type: 'button',
                  onclick: () => {
                    elegido = h;
                    d.close();
                  },
                },
                el('strong', {}, nombreCompleto(h)),
                el('span', { clase: 'suave' }, resumenFicha(h)),
              ),
            ),
          ),
        );
        estado.textContent = !filas.length
          ? 'No hay fichas que coincidan.'
          : filas.length === 30
            ? 'Se muestran las primeras 30. Escribí más para acotar.'
            : 'Tocá la ficha correcta.';
      } catch (e) {
        if (mio === turno) estado.textContent = e.message;
      }
    }
    buscador.addEventListener('input', () => {
      clearTimeout(espera);
      espera = setTimeout(buscar, 250);
    });
    d.addEventListener('close', () => {
      d.remove();
      listo(elegido);
    });
    document.body.append(d);
    d.showModal();
    buscador.focus();
  });
}
