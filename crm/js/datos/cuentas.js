// Lee cobros (hojas F26, F27…) y gastos (hoja Res) del Excel y los compara con lo cargado. X es la biblioteca xlsx y w el libro.
const MES = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ],
  COLUMNAS = [...'BCDEFGHIJKLM'];
const iso = (n) => new Date(Math.round((n - 25569) * 864e5)).toISOString().slice(0, 10),
  num = (c) => (c?.t === 'n' ? c.v : null),
  txt = (c) => String(c?.w ?? c?.v ?? '').trim(),
  red = (n) => Math.round(n * 100) / 100;
const fin = (X, s) => X.utils.decode_range(s['!ref'] || 'A1').e.r + 1;

export function leerCobros(X, w) {
  const l = [];
  for (const hoja of w.SheetNames.filter((n) => /^F\d\d$/.test(n) && w.Sheets[n])) {
    const s = w.Sheets[hoja],
      anio = 2000 + +hoja.slice(1),
      ultima = fin(X, s);
    let mes = 0;
    for (let r = 1; r <= ultima; r++) {
      const a = txt(s['A' + r]),
        m = MES.findIndex((x) =>
          a
            .toLowerCase()
            .replace(/^facturaci[oó]n /, '')
            .replace('setiembre', 'septiembre')
            .startsWith(x),
        ),
        F = num(s['F' + r]),
        C = num(s['C' + r]);
      if (m >= 0 && !F && !C) {
        mes = m + 1;
        continue;
      }
      if (/^(total|factura$|facturas |acumul|facturado|% fact|m2|kw|recateg)/i.test(a) || !mes || (!F && !C)) continue;
      if (!a && !s['B' + r] && !txt(s['H' + r]) && s['F' + r]?.f) continue;
      const fecha = num(s['B' + r]) > 30000 ? iso(s['B' + r].v) : null,
        comprobante = /^(fct|fc|s\/)/i.test(a) ? a : null,
        nota = [txt(s['I' + r])].filter((x) => x && !/^[\d.,%$ ]+$/.test(x));
      if (fecha && (+fecha.slice(0, 4) !== anio || +fecha.slice(5, 7) !== mes))
        nota.push(`En la planilla figura con fecha ${fecha.split('-').reverse().join('/')}`);
      l.push({
        anio,
        mes,
        fecha,
        comprobante,
        concepto: [comprobante ? '' : a, txt(s['H' + r])].filter(Boolean).join(' · ') || null,
        cobrado: red(F ?? 0),
        facturado: red(C ?? 0),
        nota: nota.join(' · ') || null,
        origen: `${hoja}!${r}`,
      });
    }
  }
  return l;
}

export function leerGastos(X, w) {
  const s = w.Sheets.Res;
  if (!s) return [];
  const l = [],
    ultima = fin(X, s);
  let anio = 0,
    kwh = null;
  for (let r = 1; r <= ultima; r++) {
    const a = txt(s['A' + r]),
      y = a.match(/^AÑO (\d{4})/);
    if (y) {
      anio = +y[1];
      continue;
    }
    if (!anio || !a) continue;
    const v = COLUMNAS.map((c) => num(s[c + r])),
      N = num(s['N' + r]);
    if (/Clemic/.test(a) && /kW\/h$/.test(a)) {
      kwh = v;
      continue;
    }
    if (
      /^(ingresos reales|ingresos del|total de gastos|consumo promedio|precio p|ganancia|aumento|temporada|consumibles)/i.test(a)
    )
      continue;
    const luz = /Clemic Pagado/.test(a),
      concepto = a.replace(/\s+/g, ' ');
    let hubo = 0;
    v.forEach((x, i) => {
      if (!x && !(luz && kwh?.[i])) return;
      hubo += x || 0;
      l.push({
        anio,
        mes: i + 1,
        concepto,
        importe: red(x || 0),
        kwh: luz ? (kwh?.[i] ?? null) : null,
        nota: null,
        origen: `Res!${COLUMNAS[i]}${r}`,
      });
    });
    if (N && !hubo && !COLUMNAS.some((c) => s[c + r]?.t === 'e'))
      l.push({
        anio,
        mes: null,
        concepto,
        importe: red(N),
        kwh: null,
        nota: 'La planilla solo tiene el total del año',
        origen: `Res!N${r}`,
      });
  }
  return l;
}

// Copia fiel de cada hoja, para consultarla en Números.
export function copiarHojas(X, w) {
  return w.SheetNames.filter((h) => w.Sheets[h])
    .map((hoja) => {
      const s = w.Sheets[hoja],
        f = {},
        uniones = new Map((s['!merges'] || []).map((m) => [X.utils.encode_cell(m.s), X.utils.encode_range(m)])),
        esReserva = /^R\d\d$/.test(hoja);
      for (const [k, c] of Object.entries(s)) {
        if (k[0] === '!') continue;
        const crudo = String(c.w ?? c.v ?? ''),
          t = esReserva ? crudo : crudo.trim(),
          n = (c.c || []).map((x) => x.t).join('\n');
        if (!t && !n && (esReserva || !c.f)) continue;
        const o = { texto: t };
        if (n) o.nota = n;
        if (esReserva) {
          if (uniones.has(k)) o.rango = uniones.get(k);
          if (c.s?.fgColor?.rgb) o.color = c.s.fgColor.rgb;
        } else {
          if (c.t === 'n' && String(c.v) !== t) o.valor = c.v;
          if (c.f) o.formula = c.f;
        }
        (f[X.utils.decode_cell(k).r + 1] ??= {})[k.replace(/\d+/, '')] = o;
      }
      return { hoja, filas: Object.entries(f).map(([n, datos]) => ({ fila: +n, datos })) };
    })
    .filter((h) => h.filas.length);
}

const llano = (t) =>
    String(t ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim(),
  plata = (n) => Number(n || 0).toFixed(2),
  origenDe = (o) => String(o ?? '').replace(/ \(.*\)$/, '');
// Empareja en varias pasadas, de la coincidencia más segura a la menos segura. Cada fila cargada se usa una sola vez.
function emparejar(filas, existentes, pasadas) {
  const libres = new Set(existentes),
    r = { iguales: [], nuevas: [], cambiadas: [] };
  let quedan = filas;
  for (const [clave, destino] of pasadas) {
    const m = new Map();
    for (const e of libres) {
      const k = clave(e);
      if (k) (m.get(k) || m.set(k, []).get(k)).push(e);
    }
    quedan = quedan.filter((f) => {
      const e = m.get(clave(f))?.shift();
      if (!e) return true;
      libres.delete(e);
      r[destino].push({ ...f, ya: e });
      return false;
    });
  }
  r.nuevas = quedan;
  return r;
}
const deCobro = (x) => [x.anio, x.mes, llano(x.concepto), llano(x.comprobante), plata(x.cobrado), plata(x.facturado)].join('|');
const factura = (x) => (/\d/.test(x.comprobante || '') ? `${x.anio}|${llano(x.comprobante).replace(/\W/g, '')}` : null);
export const compararCobros = (filas, existentes) =>
  emparejar(filas, existentes, [
    [(x) => `${deCobro(x)}|${x.fecha}`, 'iguales'],
    [deCobro, 'iguales'],
    [factura, 'cambiadas'],
    [(x) => (x.concepto ? [x.anio, x.mes, x.fecha, llano(x.concepto)].join('|') : null), 'cambiadas'],
    [
      (x) => (x.origen || x.origen_planilla ? `${origenDe(x.origen ?? x.origen_planilla)}|${x.mes}|${plata(x.cobrado)}` : null),
      'cambiadas',
    ],
  ]);
const deGasto = (x) => [x.anio, x.mes ?? '', llano(x.concepto)].join('|');
export const compararGastos = (filas, existentes) =>
  emparejar(filas, existentes, [
    [(x) => `${deGasto(x)}|${plata(x.importe)}|${plata(x.kwh)}`, 'iguales'],
    [(x) => `${deGasto(x)}|${plata(x.importe)}`, 'iguales'],
    [deGasto, 'cambiadas'],
  ]);
