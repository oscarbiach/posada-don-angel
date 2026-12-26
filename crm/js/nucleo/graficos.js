// Gráficos en HTML: cada barra lleva su valor en texto para lectores de pantalla.
import { el } from './interfaz.js?v=edcc94a6';

// series: [{ nombre, clase, valores }]. Columnas agrupadas por etiqueta.
export function columnas({ etiquetas, series, formato = String, alTocar, titulo }) {
  const max = Math.max(1, ...series.flatMap((s) => s.valores)),
    varias = series.length > 1;
  const una = (e, i) => {
    const texto = `${e}: ${series.map((s) => `${varias ? s.nombre + ' ' : ''}${formato(s.valores[i])}`).join(', ')}`;
    const dentro = [
      el(
        'span',
        { clase: 'grupo-barras' },
        series.map((s) =>
          el(
            'span',
            { clase: 'columna ' + s.clase, style: `--alto:${(Math.max(0, s.valores[i]) / max) * 100}%` },
            !varias && s.valores[i] > 0 && el('b', {}, formato(s.valores[i])),
          ),
        ),
      ),
      el('span', { clase: 'etiqueta' }, e),
    ];
    return el(
      'div',
      { role: 'listitem' },
      alTocar
        ? el('button', { title: texto, 'aria-label': texto, onclick: () => alTocar(i) }, dentro)
        : el('div', { title: texto, 'aria-label': texto, role: 'img' }, dentro),
    );
  };
  return el(
    'figure',
    { clase: 'grafico' },
    varias &&
      el(
        'figcaption',
        { clase: 'referencias' },
        series.map((s) => el('span', {}, el('i', { clase: 'muestra ' + s.clase }), s.nombre)),
      ),
    el(
      'div',
      { clase: 'columnas-grafico', role: 'list', 'aria-label': titulo, style: `--n:${etiquetas.length}` },
      etiquetas.map(una),
    ),
  );
}

export function barras(filas, formato = String) {
  const max = Math.max(1, ...filas.map((f) => f.valor));
  return el(
    'ul',
    { clase: 'barras-grafico' },
    filas.map((f) =>
      el(
        'li',
        {},
        el('span', {}, f.nombre),
        el('span', { clase: 'riel' }, el('i', { clase: f.clase || '', style: `--parte:${(f.valor / max) * 100}%` })),
        el('b', {}, formato(f.valor)),
      ),
    ),
  );
}
