// Lee los calendarios de reservas (hojas R14 a R26) y devuelve estadías y textos sueltos, validando fechas con el día de la semana.
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  ING = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'],
  DIA = 'DLMMJVS';
const mes = (t) => {
  const s = String(t).trim().toLowerCase().slice(0, 3);
  return Math.max(MES.indexOf(s), ING.indexOf(s));
};
export const iso = (d) => d.toISOString().slice(0, 10);
// X es la biblioteca xlsx y w el libro ya abierto con { cellStyles: true }.
export function leerCalendarios(X, w) {
  const estadias = [],
    sueltos = [],
    bloques = [];
  for (const hoja of w.SheetNames.filter((n) => /^R\d\d$/.test(n))) {
    if (!w.Sheets[hoja]?.['!ref']) continue; // hoja creada pero vacía
    const s = w.Sheets[hoja],
      rg = X.utils.decode_range(s['!ref']),
      usadas = new Set(),
      anio = 2000 + +hoja.slice(1);
    const cel = (f, c) => s[X.utils.encode_cell({ r: f, c })],
      txt = (f, c) => String(cel(f, c)?.w ?? cel(f, c)?.v ?? '').trim();
    const comb = new Map((s['!merges'] || []).map((m) => [X.utils.encode_cell(m.s), m]));
    const nota = (c) =>
      (c?.c || [])
        .map((x) => x.t)
        .join('\n')
        .trim();
    const filas = [];
    for (let f = 0; f <= rg.e.r; f++) if (/^hab/i.test(txt(f, 0))) filas.push(f);
    const grupos = [];
    for (const f of filas) {
      const g = grupos.at(-1);
      if (g && f - g.at(-1) === 1) g.push(f);
      else grupos.push([f]);
    }
    let ultimo = -1;
    for (const g of grupos) {
      const fm = g[0] - 3,
        fd = g[0] - 2,
        fn = g[0] - 1;
      const meses = [];
      for (let c = 2; c <= rg.e.c; c++) {
        const m = mes(txt(fm, c));
        if (m >= 0 && txt(fm, c)) meses.push([c, m]);
      }
      // Los días son corridos: se elige el arranque que mejor coincide con números, letras del día y meses escritos.
      const col = [];
      for (let c = 2; c <= rg.e.c; c++) {
        const d = parseInt(txt(fn, c), 10),
          l = txt(fd, c)[0]?.toUpperCase();
        if (!(d >= 1 && d <= 31) && !(txt(fd, c).length === 1 && DIA.includes(l))) break;
        col.push({ c, d, l });
      }
      let mejor = null;
      for (let k = 0; k < 800; k++) {
        const ini = Date.UTC(anio - 1, 9, 1) + k * 864e5;
        let num = 0,
          dia = 0;
        col.forEach(({ d, l }, i) => {
          const x = new Date(ini + i * 864e5);
          if (d === x.getUTCDate()) num++;
          if (l === DIA[x.getUTCDay()]) dia++;
        });
        let mm = 0;
        for (const [c, v] of meses) {
          const i = col.findIndex((q) => q.c === c);
          if (i >= 0 && new Date(ini + (i + 1) * 864e5).getUTCMonth() === v) mm++;
        }
        const p = num * 2 + dia + mm * 45 - (ultimo > ini ? 200 : 0);
        if (!mejor || p > mejor.p) mejor = { p, ini, num, dia, mm };
      }
      const fechas = {},
        n = col.length;
      let malos = '';
      if (n) {
        let x = mejor.ini - 864e5,
          saltos = 0;
        for (const { c, d, l } of col) {
          x += 864e5;
          for (const k of [1, -1]) {
            const y = new Date(x + k * 864e5),
              a = new Date(x);
            if (d !== a.getUTCDate() && l !== DIA[a.getUTCDay()] && d === y.getUTCDate() && l === DIA[y.getUTCDay()]) {
              x = +y;
              saltos++;
              break;
            }
          }
          fechas[c] = new Date(x);
        }
        ultimo = x;
        const mal = col.filter(({ c, d, l }) => d !== fechas[c].getUTCDate() && l !== DIA[fechas[c].getUTCDay()]).length;
        if (mejor.num < n || mejor.dia < n || mejor.mm < meses.length)
          malos = `números ${mejor.num}/${n}, días ${mejor.dia}/${n}, meses ${mejor.mm}/${meses.length}, saltos ${saltos}, sin explicar ${mal}`;
      }
      const cols = Object.keys(fechas).map(Number);
      if (!cols.length) {
        bloques.push({ hoja, fila: g[0] + 1, error: 'sin fechas' });
        continue;
      }
      bloques.push({
        hoja,
        fila: g[0] + 1,
        desde: iso(fechas[cols[0]]),
        hasta: iso(fechas[cols.at(-1)]),
        dias: n,
        malos,
        habs: g.length,
      });
      for (const f of [fm, fd, fn]) for (let c = 0; c <= cols.at(-1); c++) usadas.add(f + ',' + c);
      for (const f of g) {
        usadas.add(f + ',0');
        usadas.add(f + ',1');
        for (const c of cols) {
          const x = cel(f, c),
            t = txt(f, c),
            k = nota(x);
          if (!t && !k) continue;
          usadas.add(f + ',' + c);
          const mm = comb.get(X.utils.encode_cell({ r: f, c }));
          const fin = Math.min(mm ? mm.e.c : c, cols.at(-1));
          estadias.push({
            hoja,
            celda: X.utils.encode_cell({ r: f, c }),
            habitacion: txt(f, 0).replace(/^hab\S*\s*/i, ''),
            texto: t,
            nota: k,
            color: x.s?.fgColor?.rgb || '',
            ingreso: iso(fechas[c]),
            egreso: iso(new Date(+fechas[fin] + 864e5)),
            noches: fin - c + 1,
            tocaInicio: c === cols[0],
            tocaFin: fin === cols.at(-1),
          });
        }
      }
    }
    for (const [k, c] of Object.entries(s)) {
      if (k[0] === '!') continue;
      const p = X.utils.decode_cell(k),
        t = String(c.w ?? c.v ?? '').trim();
      if ((t || nota(c)) && !usadas.has(p.r + ',' + p.c)) sueltos.push({ hoja, celda: k, texto: t, nota: nota(c) });
    }
  }
  return { estadias, sueltos, bloques, libro: w };
}
