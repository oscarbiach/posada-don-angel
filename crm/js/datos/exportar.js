// Lleva todo el CRM a un Excel, con una hoja por tema.
import { ejecutar, leer, leerTodo } from '../nucleo/api.js?v=a2f2d372';
import { hoy, nombreCompleto } from '../nucleo/formato.js?v=a2f2d372';
import { MESES } from '../numeros/calculos.js?v=a2f2d372';
import { SENALES, senal } from '../estadias/estados.js?v=a2f2d372';

const dia = (iso) => (iso ? new Date(iso.slice(0, 10) + 'T00:00:00Z') : null),
  n = (v) => (v == null ? null : Number(v)),
  si = (v) => (v ? 'Sí' : ''),
  tel = (p, t) => (t ? `${p || ''} ${t}`.trim() : null);
async function resumenes() {
  const l = [];
  for (;;) {
    const f = await leer(`huespedes_resumen?select=*&order=id&limit=1000&offset=${l.length}`);
    l.push(...f);
    if (f.length < 1000) return l;
  }
}

// Función pura: arma las hojas a partir de los datos. Se prueba en pruebas/importar.prueba.js
export function hojas(d) {
  const hue = new Map(d.huespedes.map((h) => [h.id, h])),
    cuarto = new Map(d.habitaciones.map((h) => [h.id, h.nombre])),
    res = new Map(d.resumen.map((r) => [r.id, r])),
    est = new Map(d.estadias.map((e) => [e.id, e])),
    activos = (l) => l.filter((x) => !x.archivado_en),
    quien = (id) => (hue.has(id) ? nombreCompleto(hue.get(id)) : null);
  const cobros = new Map();
  for (const i of activos(d.ingresos)) if (i.estadia_id) cobros.set(i.estadia_id, [...(cobros.get(i.estadia_id) || []), i]);
  const total = (id) => (cobros.get(id) || []).reduce((t, i) => t + Number(i.cobrado), 0) || null;
  return {
    Huéspedes: activos(d.huespedes).map((h) => {
      const r = res.get(h.id) || {};
      return {
        'N.º': h.id,
        Apellido: h.apellido,
        Nombre: h.nombre,
        Documento: h.numero_documento && `${h.tipo_documento} ${h.numero_documento}`,
        Nacimiento: dia(h.fecha_nacimiento),
        Cumpleaños: r.cumple_dia && r.cumple_mes ? `${r.cumple_dia}/${r.cumple_mes}` : null,
        Celular: tel(h.celular_pais, h.celular),
        Teléfono: tel(h.telefono_pais, h.telefono),
        Correo: h.correo,
        Domicilio: h.domicilio,
        'Código postal': h.codigo_postal,
        Ciudad: h.ciudad,
        Provincia: h.provincia,
        País: h.pais,
        Nacionalidad: h.nacionalidad,
        'Estado civil': h.estado_civil,
        Profesión: h.profesion,
        Vehículo: h.vehiculo,
        Patente: h.patente,
        Estadías: n(r.estadias),
        Noches: n(r.noches),
        'Primera visita': dia(r.primera),
        'Última visita': dia(r.ultima),
        Cobrado: n(r.cobrado),
        'Habitación más usada': r.habitacion,
        Etiquetas: (h.etiquetas || []).join(', '),
        Desayuno: h.desayuno,
        Asador: h.asador,
        Comidas: h.comidas,
        Preferencias: h.preferencias,
        Observaciones: h.observaciones,
        'Nos conoció por': h.conocio,
        'No ofrecerle': si(h.no_ofrecer),
      };
    }),
    Acompañantes: activos(d.acompanantes).map((a) => ({
      'N.º de huésped': a.huesped_id,
      Huésped: quien(a.huesped_id),
      Apellido: a.apellido,
      Nombre: a.nombre,
      Vínculo: a.vinculo,
      'N.º de su propia ficha': n(a.ficha_id),
      Nacimiento: dia(a.fecha_nacimiento),
      'Edad anotada': n(a.edad),
      'Anotada el': dia(a.edad_anotada_en),
      Documento: a.numero_documento && `${a.tipo_documento} ${a.numero_documento}`,
      Nacionalidad: a.nacionalidad,
      'Estado civil': a.estado_civil,
      Profesión: a.profesion,
      Celular: tel(a.celular_pais, a.celular),
      Teléfono: tel(a.telefono_pais, a.telefono),
      Correo: a.correo,
      Domicilio: a.domicilio,
      Ciudad: a.ciudad,
      Provincia: a.provincia,
      'Código postal': a.codigo_postal,
      Observaciones: a.observaciones,
    })),
    Reservas: activos(d.estadias)
      .sort((a, b) => (a.ingreso || '').localeCompare(b.ingreso || ''))
      .map((e) => ({
        'N.º': e.id,
        'N.º de huésped': e.huesped_id,
        Huésped: quien(e.huesped_id),
        Habitación: cuarto.get(e.habitacion_id),
        Ingreso: dia(e.ingreso),
        Salida: dia(e.egreso),
        Noches: e.ingreso && e.egreso ? Math.round((Date.parse(e.egreso) - Date.parse(e.ingreso)) / 864e5) : null,
        Estado: SENALES[senal({ ...e, ingresos: cobros.get(e.id) })].nombre,
        Personas: n(e.cantidad_personas),
        Adultos: n(e.adultos),
        Menores: n(e.menores),
        'Total acordado': n(e.importe_total),
        'De dónde sale el total': { nota: 'Leído de la nota', cargado: 'Cargado' }[e.importe_origen] ?? null,
        Cobrado: total(e.id),
        'Uso de la familia': si(e.uso_interno),
        'Cómo llegó': e.canal,
        Observaciones: e.observaciones,
        'Anotación de la planilla': e.anotacion_planilla,
      })),
    Cobros: activos(d.ingresos)
      .sort((a, b) => a.anio - b.anio || a.mes - b.mes || a.id - b.id)
      .map((i) => ({
        Año: i.anio,
        Mes: MESES[i.mes - 1],
        Fecha: dia(i.fecha),
        Comprobante: i.comprobante,
        Concepto: i.concepto,
        Cobrado: n(i.cobrado),
        Facturado: n(i.facturado),
        'N.º de reserva': i.estadia_id,
        Huésped: i.estadia_id ? quien(est.get(i.estadia_id)?.huesped_id) : null,
        Nota: i.nota,
      })),
    Gastos: activos(d.gastos)
      .sort((a, b) => a.anio - b.anio || (a.mes ?? 13) - (b.mes ?? 13) || a.id - b.id)
      .map((g) => ({
        Año: g.anio,
        Mes: g.mes ? MESES[g.mes - 1] : 'Todo el año',
        Concepto: g.concepto,
        Importe: n(g.importe),
        kWh: n(g.kwh),
        Nota: g.nota,
      })),
    'Por año': d.anual.map((a) => ({
      Año: a.anio,
      Cobrado: n(a.cobrado),
      Gastos: n(a.gastos),
      Resultado: n(a.cobrado) - n(a.gastos),
      Facturado: n(a.facturado),
      'Noches de huéspedes': n(a.noches),
      'Noches de la familia': n(a.noches_internas),
    })),
    Seguimientos: d.seguimientos.map((s) => ({
      Fecha: dia(s.modificado_en),
      Aviso: s.tipo,
      Huésped: quien(s.huesped_id),
      Estado: s.estado,
      Hasta: dia(s.hasta),
      Nota: s.nota,
    })),
    Despensa: activos(d.productos)
      .sort((a, b) => a.orden - b.orden)
      .map((p) => ({
        Rubro: p.rubro,
        Producto: p.nombre,
        Detalle: p.detalle,
        Proveedor: d.proveedores.find((x) => x.id === p.proveedor_id)?.nombre ?? null,
        'Unidades por pack': n(p.unidades),
        'Costo del pack': n(p.costo_pack),
        'Recargo %': n(p.recargo),
        'Ganancia %': n(p.ganancia),
        'Precio de venta': n(p.precio),
        Oferta: p.oferta_precio ? `${p.oferta_cantidad} x ${p.oferta_precio}` : null,
        'Se vende': si(p.se_vende),
        'En la web': si(p.en_web),
        'Costo actualizado': dia(p.costo_fecha),
        'Precio actualizado': dia(p.precio_fecha),
        Observaciones: p.observaciones,
      })),
    'Compras y ventas': activos(d.movimientos_productos)
      .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id - b.id)
      .map((m) => ({
        Fecha: dia(m.fecha),
        Tipo: { compra: 'Compra', venta: 'Venta', consumo: 'Consumo nuestro', conteo: 'Conteo' }[m.tipo],
        Producto: d.productos.find((p) => p.id === m.producto_id)?.nombre,
        Cantidad: n(m.cantidad),
        Importe: n(m.importe),
        Huésped: quien(m.huesped_id),
        Nota: m.nota,
      })),
    Proveedores: activos(d.proveedores).map((p) => ({
      Proveedor: p.nombre,
      Contacto: p.contacto,
      Celular: tel(p.celular_pais, p.celular),
      Observaciones: p.observaciones,
    })),
    Consultas: activos(d.consultas || []).map((c) => ({
      Fecha: dia(c.creado_en),
      Tipo: c.tipo === 'sugerencia' ? 'Sugerencia' : 'Consulta',
      Estado: { nueva: 'Sin responder', respondida: 'Respondida', cerrada: 'Con reserva' }[c.estado],
      Nombre: c.nombre,
      Correo: c.correo,
      Celular: c.celular,
      Teléfono: c.telefono,
      Procedencia: c.procedencia,
      Ingreso: dia(c.ingreso),
      Egreso: dia(c.egreso),
      Huéspedes: n(c.total),
      Mayores: n(c.mayores),
      'Hasta 2 años': n(c.menores_2),
      'De 2 a 5': n(c.menores_5),
      'Desde 6': n(c.menores_6),
      Opciones: (c.opciones || []).join(', '),
      Aclaraciones: c.aclaraciones,
      Propuesta: c.propuesta,
      'N.º de reserva': c.estadia_id,
    })),
    Tarifas: activos(d.tarifas || []).map((t) => ({
      Tarifa: t.nombre,
      Desde: dia(t.desde),
      Hasta: dia(t.hasta),
      'Por huésped y noche': n(t.precio),
    })),
    'Textos de la web': d.web_ajustes
      .filter((w) => w.valor)
      .map((w) => ({ Sección: w.clave, Contenido: String(w.valor).slice(0, 32000) })),
  };
}

export async function exportarExcel(avance) {
  avance('Reuniendo los datos…');
  const tablas = [
    'huespedes',
    'acompanantes',
    'estadias',
    'habitaciones',
    'ingresos',
    'gastos',
    'seguimientos',
    'web_ajustes',
    'proveedores',
    'productos',
    'movimientos_productos',
    'consultas',
    'tarifas',
  ];
  const [X, resumen, anual, ...l] = await Promise.all([
    import('../../recursos/xlsx.js?v=a2f2d372'),
    resumenes(),
    ejecutar('resumen_anual', {}),
    ...tablas.map(leerTodo),
  ]);
  avance('Armando el Excel…');
  const h = hojas({ ...Object.fromEntries(tablas.map((t, i) => [t, l[i]])), resumen, anual }),
    w = X.utils.book_new();
  for (const [nombre, filas] of Object.entries(h)) {
    const titulos = Object.keys(filas[0] || { 'Sin datos': '' }),
      s = X.utils.json_to_sheet(filas, { header: titulos, UTC: true, cellDates: true, dateNF: 'dd/mm/yyyy' });
    s['!cols'] = titulos.map((t) => ({
      wch: Math.min(
        45,
        Math.max(
          t.length + 2,
          ...filas.slice(0, 300).map((f) => (f[t] instanceof Date ? 11 : String(f[t] ?? '').split('\n')[0].length + 1)),
        ),
      ),
    }));
    if (filas.length) s['!autofilter'] = { ref: s['!ref'] };
    for (const [c, t] of titulos.entries())
      if (/^(Cobrado|Facturado|Importe|Total acordado|Gastos|Resultado)$/.test(t))
        for (let r = 1; r <= filas.length; r++) {
          const x = s[X.utils.encode_cell({ r, c })];
          if (x?.t === 'n') x.z = '#,##0';
        }
    X.utils.book_append_sheet(w, s, nombre);
  }
  X.writeFile(w, `posada-${hoy()}.xlsx`, { compression: true });
  return Object.fromEntries(Object.entries(h).map(([k, v]) => [k, v.length]));
}
