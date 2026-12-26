// Qué se pide de cada persona. Lo de todos los días a la vista; el resto, plegado.
import { PAISES } from '../nucleo/interfaz.js?v=edcc94a6';
import { errorCelular, errorCorreo, errorDocumento, errorNacimientoCompleto } from '../nucleo/validaciones.js?v=edcc94a6';
import { VINCULOS } from './parentesco.js?v=edcc94a6';
const documentos = ['DNI', 'Pasaporte', 'Cédula', 'LE', 'LC', 'CUIT/CUIL', 'Otro'];
const paises = PAISES.map(([c, n]) => [c, `${n} (${c})`]);

export const celular = {
  clave: 'celular',
  texto: 'Celular',
  tipo: 'tel',
  ayuda: 'Área y número, sin 0 ni 15',
  validar: (v, d) => errorCelular(v, d.celular_pais || '+54'),
};
export const celularPais = { clave: 'celular_pais', texto: 'País del celular', opciones: paises };
export const correo = { clave: 'correo', texto: 'Correo', tipo: 'email', ancho: 'completo', validar: errorCorreo };
export const cumple = {
  clave: 'cumple',
  texto: 'Cumpleaños',
  tipo: 'nacimiento',
  ayuda: 'Escribí solo los números. El año es opcional.',
};
export const documento = [
  { clave: 'tipo_documento', texto: 'Documento', opciones: documentos },
  {
    clave: 'numero_documento',
    texto: 'Número',
    teclado: 'numeric',
    validar: (v, d) => errorDocumento(v, d.tipo_documento),
  },
];
const telefono = [
  { clave: 'telefono_pais', texto: 'País del teléfono', opciones: paises },
  { clave: 'telefono', texto: 'Teléfono fijo', tipo: 'tel' },
];

export const camposGustos = [
  {
    clave: 'desayuno',
    texto: 'Qué desayuna',
    tipo: 'largo',
    filas: 2,
    ancho: 'completo',
    ayuda: 'Café con leche, mate, sin gluten, a qué hora baja',
  },
  {
    clave: 'asador',
    texto: 'Usa el asador',
    opciones: [['', 'Sin anotar'], 'Siempre', 'A veces', 'No'],
  },
  {
    clave: 'comidas',
    texto: 'Dónde come',
    opciones: [['', 'Sin anotar'], 'Come en la posada', 'A veces come en la posada', 'Sale a comer', 'Pide comida'],
  },
  {
    clave: 'preferencias',
    texto: 'Qué más prefiere',
    tipo: 'largo',
    filas: 2,
    ancho: 'completo',
    ayuda: 'Habitación, camas, horarios',
  },
  { clave: 'observaciones', texto: 'Para tener en cuenta', tipo: 'largo', ancho: 'completo' },
];

export const gruposHuesped = [
  {
    campos: [
      { clave: 'apellido', texto: 'Apellido', requerido: true, vacio: '', falta: 'Falta el apellido.' },
      { clave: 'nombre', texto: 'Nombre', vacio: '' },
      celular,
      celularPais,
      cumple,
      { clave: 'ciudad', texto: 'Ciudad' },
    ],
  },
  {
    titulo: 'Documento y datos personales',
    plegado: true,
    campos: [
      ...documento,
      { clave: 'nacionalidad', texto: 'Nacionalidad' },
      { clave: 'estado_civil', texto: 'Estado civil' },
      { clave: 'profesion', texto: 'Profesión' },
    ],
  },
  {
    titulo: 'Correo y domicilio',
    plegado: true,
    campos: [
      correo,
      { clave: 'domicilio', texto: 'Dirección', ancho: 'completo' },
      { clave: 'codigo_postal', texto: 'Código postal' },
      { clave: 'provincia', texto: 'Provincia' },
      { clave: 'pais', texto: 'País', habitual: 'Argentina', ancho: 'completo' },
      ...telefono,
    ],
  },
  {
    titulo: 'Vehículo',
    plegado: true,
    campos: [
      { clave: 'vehiculo', texto: 'Marca y modelo' },
      { clave: 'patente', texto: 'Patente', ordenar: (v) => v.toUpperCase() },
    ],
  },
  {
    titulo: 'Gustos y costumbres',
    plegado: true,
    campos: [
      ...camposGustos,
      {
        clave: 'etiquetas',
        texto: 'Etiquetas',
        ancho: 'completo',
        ayuda: 'Separadas por coma: amigos, ciclistas, viene por trabajo',
      },
      { clave: 'conocio', texto: 'Cómo nos conoció' },
      {
        clave: 'no_ofrecer',
        texto: 'Ofertas',
        opciones: [
          ['false', 'Le interesan'],
          ['true', 'No ofrecerle'],
        ],
      },
    ],
  },
];

export const gruposAcompanante = [
  {
    campos: [
      { clave: 'nombre', texto: 'Nombre', requerido: true, vacio: '', falta: 'Falta el nombre.' },
      { clave: 'apellido', texto: 'Apellido', vacio: '' },
      { clave: 'vinculo', texto: 'Vínculo', opciones: [['', 'Sin especificar'], ...VINCULOS], ancho: 'completo' },
      {
        clave: 'nacimiento',
        texto: 'Nacimiento',
        tipo: 'nacimiento',
        marca: '15/3/1980',
        ayuda: 'Escribí solo los números',
        validar: errorNacimientoCompleto,
      },
      { clave: 'edad', texto: 'Edad', tipo: 'number', teclado: 'numeric', min: 0, max: 120, ayuda: 'Si no sabés la fecha' },
    ],
  },
  { titulo: 'Documento y datos personales', plegado: true, campos: gruposHuesped[1].campos },
  {
    titulo: 'Contacto y domicilio',
    plegado: true,
    campos: [
      celular,
      celularPais,
      ...telefono,
      correo,
      { clave: 'domicilio', texto: 'Dirección', ancho: 'completo' },
      { clave: 'ciudad', texto: 'Ciudad' },
      { clave: 'codigo_postal', texto: 'Código postal' },
      { clave: 'provincia', texto: 'Provincia', ancho: 'completo' },
    ],
  },
  {
    titulo: 'Para tener en cuenta',
    plegado: true,
    campos: [{ clave: 'observaciones', texto: 'Observaciones', tipo: 'largo', ancho: 'completo' }],
  },
];
