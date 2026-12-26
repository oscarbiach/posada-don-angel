// De dónde viene cada huésped y cuánto tarda en llegar. Funciones puras: se prueban en pruebas/viaje.prueba.js
import { enlaceWhatsApp, normalizar } from '../nucleo/formato.js?v=bc03ecee';
import { LOCALIDADES } from './localidades.js?v=bc03ecee';

const limpio = (t) =>
  normalizar(String(t ?? ''))
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const NOMBRES = LOCALIDADES.map((l) => ({ l, nombres: [l.ciudad, ...l.otros].map(limpio), provincia: limpio(l.provincia) }));
const PREFIJOS = LOCALIDADES.flatMap((l) => l.prefijos.map((p) => [p, l])).sort((a, b) => b[0].length - a[0].length);

function porCiudad(h) {
  const ciudad = limpio(h.ciudad);
  if (!ciudad) return null;
  const provincia = limpio(h.provincia) || limpio(h.pais).replace(/^argentina$/, '');
  const iguales = NOMBRES.filter((n) => n.nombres.includes(ciudad));
  if (!provincia) return iguales[0]?.l ?? null;
  return iguales.find((n) => n.provincia.includes(provincia) || provincia.includes(n.provincia))?.l ?? null;
}

function porCelular(h) {
  const numero = enlaceWhatsApp(h.celular_pais || '+54', h.celular)?.match(/549(\d{10})$/)?.[1];
  const hallado = numero && PREFIJOS.find(([p]) => numero.startsWith(p));
  return hallado ? { localidad: hallado[1], prefijo: hallado[0] } : null;
}

// Si la ciudad está cargada, manda la ciudad. Si no, el prefijo del celular da una pista que alguien tiene que confirmar.
export function origen(h) {
  if (h.ciudad) {
    const localidad = porCiudad(h);
    return localidad && { localidad, seguro: true };
  }
  const pista = porCelular(h);
  return pista && { ...pista, seguro: false };
}

export const duracion = (minutos) => {
  const m = Math.round(minutos / 5) * 5;
  return [m >= 60 && `${Math.floor(m / 60)} h`, m % 60 && `${m % 60} min`].filter(Boolean).join(' ') || '0 min';
};

// Suma 20 minutos de parada cada 3 horas de ruta.
export const conParadas = (minutos) => minutos + Math.floor(minutos / 180) * 20;

// A qué hora conviene salir para llegar cuando abre la habitación. Devuelve { hora, vispera }.
export function salida(minutos, llegada = 13) {
  const total = llegada * 60 - Math.ceil(conParadas(minutos) / 15) * 15;
  const enDia = ((total % 1440) + 1440) % 1440;
  return { hora: `${Math.floor(enDia / 60)}:${String(enDia % 60).padStart(2, '0')}`, vispera: total < 0 };
}

// Junta huéspedes por ciudad, de la que más noches trae a la que menos.
export function agrupar(huespedes) {
  const grupos = new Map();
  let sinDatos = 0;
  for (const h of huespedes) {
    const o = origen(h);
    if (!o) {
      sinDatos += 1;
      continue;
    }
    const g = grupos.get(o.localidad) ?? { localidad: o.localidad, huespedes: [], noches: 0, porConfirmar: 0 };
    g.huespedes.push(h);
    g.noches += Number(h.noches) || 0;
    if (!o.seguro) g.porConfirmar += 1;
    grupos.set(o.localidad, g);
  }
  return {
    grupos: [...grupos.values()].sort((a, b) => b.huespedes.length - a.huespedes.length || b.noches - a.noches),
    sinDatos,
  };
}
