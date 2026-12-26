import { URL_BASE, CLAVE_PUBLICABLE } from './configuracion.js?v=a2f2d372';

const LLAVE = 'posada.sesion';
const guardada = () => {
  try {
    return JSON.parse(localStorage.getItem(LLAVE) || 'null');
  } catch {
    return null;
  }
};
let sesion = guardada();
let renovando = null;

// Corta un pedido que tarda demasiado. AbortSignal.timeout no existe en iPhone con iOS 15.
const plazo = (ms) => {
  const c = new AbortController();
  setTimeout(() => c.abort(), ms);
  return c.signal;
};

export const haySesion = () => Boolean(sesion);

function guardarSesion(datos) {
  sesion = datos && { acceso: datos.access_token, renovacion: datos.refresh_token, vence: Date.now() + datos.expires_in * 1000 };
  if (sesion) localStorage.setItem(LLAVE, JSON.stringify(sesion));
  else localStorage.removeItem(LLAVE);
}

async function llamar(ruta, opciones) {
  try {
    return await fetch(URL_BASE + ruta, { signal: plazo(20000), ...opciones });
  } catch {
    throw new Error('No hay conexión. Lo que escribiste sigue en pantalla: probá de nuevo.');
  }
}

async function autenticar(tipo, cuerpo) {
  const r = await llamar(`/auth/v1/token?grant_type=${tipo}`, {
    method: 'POST',
    headers: { apikey: CLAVE_PUBLICABLE, 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  });
  if (!r.ok) {
    if (tipo === 'refresh_token' && r.status < 500) cerrarSesion();
    throw new Error(tipo === 'password' ? 'El correo o la contraseña no coinciden.' : 'La sesión venció. Volvé a ingresar.');
  }
  guardarSesion(await r.json());
}

export const ingresar = (email, password) => autenticar('password', { email, password });

async function miUsuario(cuerpo) {
  const r = await llamar('/auth/v1/user', {
    method: cuerpo ? 'PUT' : 'GET',
    headers: { apikey: CLAVE_PUBLICABLE, Authorization: 'Bearer ' + (await acceso()), 'Content-Type': 'application/json' },
    body: cuerpo && JSON.stringify(cuerpo),
  });
  if (r.ok) return r.json();
  const e = await r.json().catch(() => ({}));
  if (e.error_code === 'same_password') throw new Error('Es la misma de antes: elegí otra.');
  if (e.error_code === 'weak_password') throw new Error('Es muy fácil de adivinar: probá con una más larga.');
  throw new Error('No se pudo cambiar la contraseña. Salí, volvé a ingresar y probá de nuevo.');
}
export const ponerClave = (password) => miUsuario({ password });
// Pide la actual: si alguien encuentra la compu abierta, no puede cambiarla.
export async function cambiarClave(actual, nueva) {
  const { email } = await miUsuario();
  const r = await llamar('/auth/v1/token?grant_type=password', {
    method: 'POST',
    headers: { apikey: CLAVE_PUBLICABLE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: actual }),
  });
  if (r.status === 400) throw Object.assign(new Error('No es la contraseña actual.'), { claveMal: true });
  if (!r.ok) throw new Error('No se pudo comprobar la contraseña. Esperá un minuto y probá de nuevo.');
  guardarSesion(await r.json());
  await ponerClave(nueva);
}
export async function pedirRecuperacion(email) {
  const r = await llamar('/auth/v1/recover?redirect_to=' + encodeURIComponent(location.origin + location.pathname), {
    method: 'POST',
    headers: { apikey: CLAVE_PUBLICABLE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });
  if (r.status === 429) throw new Error('Ya se pidió hace poco. Esperá unos minutos y revisá también el correo no deseado.');
  if (!r.ok) throw new Error('No se pudo mandar el correo. Probá más tarde.');
}
// El enlace del correo vuelve con la llave en la dirección: se guarda y se borra de la barra. Devuelve 'nueva', 'vencido' o null.
export function tomarRecuperacion() {
  const d = new URLSearchParams(location.hash.slice(1));
  if (!d.has('error_code') && d.get('type') !== 'recovery') return null;
  history.replaceState(null, '', location.pathname + '#/');
  if (!d.get('access_token') || !d.get('refresh_token')) return 'vencido';
  guardarSesion({
    access_token: d.get('access_token'),
    refresh_token: d.get('refresh_token'),
    expires_in: Number(d.get('expires_in')) || 3600,
  });
  return 'nueva';
}

export async function salir() {
  const acceso = sesion?.acceso;
  cerrarSesion();
  // Anula la sesión también en el servidor, para que la llave guardada no sirva más.
  if (acceso)
    await llamar('/auth/v1/logout?scope=local', {
      method: 'POST',
      headers: { apikey: CLAVE_PUBLICABLE, Authorization: `Bearer ${acceso}` },
    }).catch(() => {});
}

export function cerrarSesion() {
  guardarSesion(null);
  dispatchEvent(new Event('sesion-cerrada'));
}

// Si en otra pestaña se salió, entró o se renovó la sesión, esta se entera.
globalThis.addEventListener?.('storage', (e) => {
  if (e.key !== LLAVE) return;
  const habia = Boolean(sesion);
  sesion = guardada();
  if (habia !== Boolean(sesion)) dispatchEvent(new Event('sesion-cerrada'));
});

async function acceso() {
  if (!sesion) throw new Error('Volvé a ingresar para continuar.');
  if (sesion.vence - Date.now() < 60000) sesion = guardada() || sesion; // quizás otra pestaña ya la renovó
  if (sesion.vence - Date.now() < 60000) {
    renovando ??= autenticar('refresh_token', { refresh_token: sesion.renovacion }).finally(() => {
      renovando = null;
    });
    await renovando;
  }
  return sesion.acceso;
}

async function pedir(ruta, { metodo = 'GET', cuerpo, cabeceras = {} } = {}) {
  const r = await llamar('/rest/v1/' + ruta, {
    method: metodo,
    headers: {
      apikey: CLAVE_PUBLICABLE,
      Authorization: 'Bearer ' + (await acceso()),
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...cabeceras,
    },
    body: cuerpo && JSON.stringify(cuerpo),
  });
  if (r.status === 401) {
    cerrarSesion();
    throw new Error('La sesión venció. Volvé a ingresar.');
  }
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    if (e.code === '23514') throw new Error('Revisá los datos: falta el nombre o la salida es anterior al ingreso.');
    if (e.code === '42501') throw new Error('Este usuario todavía no está habilitado como dueño.');
    throw new Error('No se pudo guardar o leer la información. Probá de nuevo.');
  }
  return { filas: await r.json(), total: Number(r.headers.get('content-range')?.split('/')[1]) || 0 };
}

export const leer = async (ruta) => (await pedir(ruta)).filas;
export const leerConTotal = (ruta) => pedir(ruta, { cabeceras: { Prefer: 'count=exact' } });
export const crear = async (tabla, datos) => (await pedir(tabla, { metodo: 'POST', cuerpo: datos })).filas[0];

export const ejecutar = async (funcion, datos) => (await pedir(`rpc/${funcion}`, { metodo: 'POST', cuerpo: datos })).filas;

export async function subirFoto(foto) {
  const nombre = `${crypto.randomUUID()}.${{ 'image/png': 'png', 'image/jpeg': 'jpg' }[foto.type] || 'webp'}`;
  const r = await llamar('/storage/v1/object/web/' + nombre, {
    method: 'POST',
    headers: { apikey: CLAVE_PUBLICABLE, Authorization: 'Bearer ' + (await acceso()), 'Content-Type': foto.type || 'image/webp' },
    body: foto,
    signal: plazo(60000),
  });
  if (r.status === 401) {
    cerrarSesion();
    throw new Error('La sesión venció. Volvé a ingresar.');
  }
  if (!r.ok) throw new Error('No se pudo subir la foto. Probá de nuevo.');
  return `${URL_BASE}/storage/v1/object/public/web/${nombre}`;
}

// Solo guarda si nadie modificó el registro desde que se abrió.
export async function modificar(tabla, registro, cambios) {
  const { filas } = await pedir(`${tabla}?id=eq.${registro.id}&modificado_en=eq.${encodeURIComponent(registro.modificado_en)}`, {
    metodo: 'PATCH',
    cuerpo: cambios,
  });
  if (!filas.length)
    throw new Error('Alguien modificó este registro mientras lo editabas. Copiá tus cambios, cerrá y volvé a abrirlo.');
  return filas[0];
}

export async function leerTodo(tabla) {
  const todo = [];
  for (;;) {
    const filas = await leer(`${tabla}?select=*&order=id&limit=1000&offset=${todo.length}`);
    todo.push(...filas);
    if (filas.length < 1000) return todo;
  }
}
