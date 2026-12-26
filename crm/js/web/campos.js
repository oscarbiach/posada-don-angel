import { subirFoto } from '../nucleo/api.js?v=edcc94a6';
import { el } from '../nucleo/interfaz.js?v=edcc94a6';
import { renglones, urlFoto } from '../../../compartido/contenidos-web.js?v=edcc94a6';

const LADO = 1800;
const ver = (v) => (v.startsWith('https:') ? v : '../' + v);
async function achicar(archivo) {
  let m;
  try {
    m = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(`No se pudo leer «${archivo.name}». Usá JPG, PNG o WebP.`);
  }
  const e = Math.min(1, LADO / Math.max(m.width, m.height)),
    c = document.createElement('canvas');
  c.width = Math.round(m.width * e);
  c.height = Math.round(m.height * e);
  c.getContext('2d').drawImage(m, 0, 0, c.width, c.height);
  m.close();
  return new Promise((ok, mal) =>
    c.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo preparar la foto.'))), 'image/webp', 0.82),
  );
}
// Una foto o una lista ordenada. El valor viaja en un campo oculto: una dirección por renglón.
export function campoFotos(comunes, valor, varias) {
  let fotos = renglones(valor || '').filter(urlFoto);
  const oculto = el('input', { type: 'hidden', name: comunes.name });
  const estado = el('small', { role: 'status' }),
    lista = el('ul', { clase: 'fotos' });
  const mover = (i, d) => () => {
    const j = i + d;
    if (j < 0 || j >= fotos.length) return;
    [fotos[i], fotos[j]] = [fotos[j], fotos[i]];
    pintar();
  };
  function pintar() {
    oculto.value = fotos.join('\n');
    lista.replaceChildren(
      ...fotos.map((f, i) =>
        el(
          'li',
          {},
          el('img', { src: ver(f), alt: `Foto ${i + 1}`, loading: 'lazy' }),
          el(
            'div',
            {},
            varias &&
              el(
                'button',
                {
                  type: 'button',
                  clase: 'enlace',
                  'aria-label': `Mover la foto ${i + 1} antes`,
                  disabled: i === 0,
                  onclick: mover(i, -1),
                },
                '←',
              ),
            el(
              'button',
              {
                type: 'button',
                clase: 'enlace',
                'aria-label': `Quitar la foto ${i + 1}`,
                onclick: () => {
                  fotos.splice(i, 1);
                  pintar();
                },
              },
              'Quitar',
            ),
            varias &&
              el(
                'button',
                {
                  type: 'button',
                  clase: 'enlace',
                  'aria-label': `Mover la foto ${i + 1} después`,
                  disabled: i === fotos.length - 1,
                  onclick: mover(i, 1),
                },
                '→',
              ),
          ),
        ),
      ),
    );
  }
  const elegir = el('input', {
    id: comunes.id,
    type: 'file',
    accept: 'image/*',
    multiple: varias,
    onchange: async () => {
      const a = [...elegir.files];
      elegir.disabled = true;
      try {
        for (const [i, x] of a.entries()) {
          estado.textContent = `Subiendo ${i + 1} de ${a.length}…`;
          const url = await subirFoto(await achicar(x));
          fotos = varias ? [...fotos, url] : [url];
          pintar();
        }
        estado.textContent = 'Lista. Falta guardar.';
      } catch (e) {
        estado.textContent = e.message;
      }
      elegir.disabled = false;
      elegir.value = '';
    },
  });
  pintar();
  return el('div', { clase: 'campo-fotos' }, oculto, lista, elegir, estado);
}
