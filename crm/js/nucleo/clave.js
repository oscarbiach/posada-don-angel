// Contraseña: cambiarla desde adentro, pedir el correo de recuperación y elegir una nueva al volver de ese correo.
import { cambiarClave, haySesion, pedirRecuperacion, ponerClave } from './api.js?v=a2f2d372';
import { abrirFormulario, avisar, el, ErrorDeCampo } from './interfaz.js?v=a2f2d372';

const LARGO = 8;
// Se mira lo escrito tal cual: un espacio de más en una contraseña no se ve y después no deja entrar.
const errorClave = (v) =>
  !v || v.length < LARGO
    ? `Tiene que tener ${LARGO} letras o números, como mínimo.`
    : v !== v.trim()
      ? 'Sacá los espacios del principio o del final.'
      : null;
const casilla = (completar) => (comunes) => el('input', { ...comunes, type: 'password', autocomplete: completar });
const NUEVA = [
  {
    clave: 'nueva',
    texto: 'Contraseña nueva',
    ancho: 'completo',
    requerido: true,
    falta: 'Escribí la contraseña nueva.',
    ayuda: `Mínimo ${LARGO} caracteres. Que no sea la misma de otro sitio.`,
    crear: casilla('new-password'),
  },
  {
    clave: 'repetida',
    texto: 'Repetila',
    ancho: 'completo',
    requerido: true,
    falta: 'Escribila otra vez.',
    crear: casilla('new-password'),
  },
];

function abrir({ titulo, campos, guardar }) {
  let form;
  const tal = (k) => form.elements[k]?.value ?? '';
  return abrirFormulario({
    titulo,
    textoGuardar: 'Guardar contraseña',
    listo: 'Contraseña cambiada',
    grupos: [{ campos }],
    validar: () => {
      if (!form) return {};
      const e = {},
        mal = errorClave(tal('nueva'));
      if (tal('nueva') && mal) e.nueva = mal;
      if (tal('repetida') && tal('repetida') !== tal('nueva')) e.repetida = 'No coincide con la de arriba.';
      return e;
    },
    extra: (_, ayudas) => {
      form = ayudas.form;
      return null;
    },
    alGuardar: async () => {
      await guardar(tal('nueva'), tal('actual'));
      return true;
    },
  });
}

export const abrirCambioDeClave = () =>
  abrir({
    titulo: 'Cambiar mi contraseña',
    campos: [
      {
        clave: 'actual',
        texto: 'Contraseña actual',
        ancho: 'completo',
        requerido: true,
        falta: 'Escribí la que usás ahora.',
        crear: casilla('current-password'),
      },
      ...NUEVA,
    ],
    guardar: async (nueva, actual) => {
      if (nueva === actual) throw new ErrorDeCampo('nueva', 'Es la misma de ahora: elegí otra.');
      await cambiarClave(actual, nueva).catch((e) => {
        throw e.claveMal ? new ErrorDeCampo('actual', 'No es la contraseña actual.') : e;
      });
    },
  });

// Al volver del correo de recuperación ya está adentro: solo falta elegir la nueva.
export const abrirClaveNueva = () =>
  haySesion() && abrir({ titulo: 'Elegí tu contraseña nueva', campos: NUEVA, guardar: (nueva) => ponerClave(nueva) });

export function botonOlvide(correo, error) {
  return el(
    'button',
    {
      type: 'button',
      clase: 'boton chico olvide',
      onclick: async (ev) => {
        const b = ev.currentTarget;
        error.textContent = '';
        if (!correo.value.trim() || !correo.checkValidity()) {
          error.textContent = 'Escribí tu correo arriba y volvé a tocar «Olvidé mi contraseña».';
          correo.focus();
          return;
        }
        b.disabled = true;
        try {
          await pedirRecuperacion(correo.value.trim());
          avisar('Si ese correo está habilitado, en unos minutos llega un mensaje para elegir otra contraseña.');
        } catch (x) {
          error.textContent = x.message;
        }
        b.disabled = false;
      },
    },
    'Olvidé mi contraseña',
  );
}
