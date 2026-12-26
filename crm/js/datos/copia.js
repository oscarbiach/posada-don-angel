// Copia de seguridad: todas las tablas y las fotos subidas, en un archivo. Se vuelve a cargar con herramientas/restaurar-copia.mjs.
import { leerTodo } from '../nucleo/api.js?v=a2f2d372';
import { hoy } from '../nucleo/formato.js?v=a2f2d372';
import { el } from '../nucleo/interfaz.js?v=a2f2d372';
import { TABLAS } from './tablas.js?v=a2f2d372';

const enTexto = (b) =>
  new Promise((listo, mal) => {
    const l = new FileReader();
    l.onload = () => listo(l.result);
    l.onerror = mal;
    l.readAsDataURL(b);
  });

export async function bajarCopia(avance) {
  const copia = { _copia: { version: 2, fecha: new Date().toISOString(), filas: {} } };
  for (const [i, t] of TABLAS.entries()) {
    avance(`Reuniendo los datos… ${i + 1} de ${TABLAS.length}`);
    copia[t] = await leerTodo(t);
    copia._copia.filas[t] = copia[t].length;
  }
  // Las fotos subidas desde «Web» están aparte de los datos.
  const fotos = [
    ...new Set(JSON.stringify(copia.web_ajustes).match(/https:\/\/[^"\\\s]+\/storage\/v1\/object\/public\/web\/[\w.-]+/g)),
  ];
  let sinFoto = 0;
  copia._fotos = {};
  for (const [i, f] of fotos.entries()) {
    avance(`Guardando las fotos… ${i + 1} de ${fotos.length}`);
    try {
      const r = await fetch(f);
      if (!r.ok) throw new Error('sin foto');
      copia._fotos[f.split('/').pop()] = await enTexto(await r.blob());
    } catch {
      sinFoto++;
    }
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(copia, null, 1)], { type: 'application/json' }));
  el('a', { href: url, download: `posada-copia-${hoy()}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return { sinFoto };
}
