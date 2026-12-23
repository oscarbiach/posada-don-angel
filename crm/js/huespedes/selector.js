import { leer } from '../nucleo/api.js';
import { filtroBusqueda, nombreCompleto } from '../nucleo/formato.js';
import { el } from '../nucleo/interfaz.js';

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
      const filtro = buscador.value.trim().length >= 2 && filtroBusqueda(buscador.value);
      if (!filtro) {
        lista.replaceChildren();
        estado.textContent = 'Escribí al menos 2 letras.';
        return;
      }
      try {
        const filas = await leer(
          `huespedes?select=id,apellido,nombre,ciudad,celular,estadias(count)&archivado_en=is.null&id=neq.${excluir}${filtro}&order=apellido,nombre,id&limit=30`,
        );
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
                el(
                  'span',
                  { clase: 'suave' },
                  [h.ciudad, h.celular, `Estadías: ${h.estadias?.[0]?.count ?? 0}`].filter(Boolean).join(' · '),
                ),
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
