// La posada dibujada como está ahora: el cielo sigue la hora real y cada arco es una habitación, con luz si hay alguien.
import { el } from '../nucleo/interfaz.js?v=edcc94a6';
import { SIERRAS } from './sierras.js?v=edcc94a6';
import { alturaSol, cielo, horaArgentina, horasDeSol } from './sol.js?v=edcc94a6';

const SVG = 'http://www.w3.org/2000/svg';
function sierras() {
  const s = document.createElementNS(SVG, 'svg');
  s.setAttribute('viewBox', '0 0 1200 220');
  s.setAttribute('preserveAspectRatio', 'none');
  s.setAttribute('aria-hidden', 'true');
  s.classList.add('fachada-sierras');
  SIERRAS.forEach((d, i) => {
    const p = document.createElementNS(SVG, 'path');
    p.setAttribute('d', d);
    p.style.setProperty('--n', i);
    s.append(p);
  });
  return s;
}

export function fachada({ encabezado, habitaciones, ahora = Date.now() }) {
  const altura = alturaSol(ahora),
    { sale, seEsconde } = horasDeSol(ahora),
    [arriba, abajo] = cielo(altura),
    noche = altura < -4;
  const avance = Math.min(1, Math.max(0, (ahora - sale) / (seEsconde - sale)));
  const frase =
    ahora < sale
      ? `El sol sale a las ${horaArgentina(sale)}`
      : ahora < seEsconde
        ? `El sol se esconde a las ${horaArgentina(seEsconde)}`
        : `El sol se escondió a las ${horaArgentina(seEsconde)}`;
  return el(
    'section',
    {
      clase: `fachada${noche ? ' de-noche' : ''}`,
      style: `--arriba:${arriba};--abajo:${abajo};--sol-x:${8 + avance * 84}%;--sol-y:${Math.max(6, 62 - Math.max(0, altura) * 0.75)}%`,
    },
    noche ? el('i', { clase: 'fachada-estrellas' }) : el('i', { clase: 'fachada-sol' }),
    sierras(),
    el('div', { clase: 'fachada-cabeza' }, encabezado, el('p', { clase: 'fachada-hora' }, frase)),
    el('div', { clase: 'piezas' }, habitaciones),
  );
}
