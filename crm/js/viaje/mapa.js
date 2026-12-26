// Mapa en relieve del centro del país con los caminos hacia la posada. Todo sale de datos propios: no consulta ningún servicio.
import { POSADA } from './localidades.js?v=bc03ecee';
import { RELIEVE } from './relieve.js?v=bc03ecee';

const SVG = 'http://www.w3.org/2000/svg';
const forma = (etiqueta, atributos, texto) => {
  const n = document.createElementNS(SVG, etiqueta);
  for (const [k, v] of Object.entries(atributos)) n.setAttribute(k, v);
  if (texto) n.textContent = texto;
  return n;
};
const dentro = ({ x, y }) => x > 8 && x < 992 && y > 20 && y < 545;

// destinos: [{ localidad, peso (0 a 1), nota }]
export function mapaOrigenes(destinos, { alTocar, titulo }) {
  const svg = forma('svg', { viewBox: '0 0 1000 560', class: 'mapa-origen', role: 'img', 'aria-label': titulo });
  const relieve = forma('g', { class: 'mo-relieve' });
  RELIEVE.forEach((d, i) => relieve.append(forma('path', { d: `${d}V560H0Z`, style: `--n:${i / RELIEVE.length};--i:${i}` })));
  svg.append(relieve);
  const una = destinos.length === 1;
  destinos.forEach(({ localidad: l, peso }, i) =>
    svg.append(
      forma('path', { d: l.ruta, pathLength: 1, class: 'mo-ruta', style: `--i:${i};--grosor:${una ? 5 : 1.5 + peso * 5}` }),
    ),
  );
  destinos
    .filter((d) => dentro(d.localidad))
    .forEach(({ localidad: l, peso, nota }, i) => {
      const g = forma('g', { class: 'mo-ciudad', style: `--i:${i}` });
      const radio = una ? 9 : 5 + Math.sqrt(peso) * 15;
      g.append(forma('title', {}, `${l.ciudad}: ${nota}`), forma('circle', { cx: l.x, cy: l.y, r: radio }));
      if (una || i < 7) g.append(forma('text', { x: Math.min(930, Math.max(70, l.x)), y: l.y - radio - 9 }, l.ciudad));
      if (alTocar) g.addEventListener('click', () => alTocar(l));
      svg.append(g);
    });
  const casa = forma('g', { class: 'mo-posada' });
  casa.append(
    forma('circle', { cx: POSADA[0], cy: POSADA[1], r: 10 }),
    forma('text', { x: POSADA[0], y: POSADA[1] + 34 }, 'Posada'),
  );
  svg.append(casa);
  return svg;
}
