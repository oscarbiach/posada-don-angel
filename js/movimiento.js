// Decide si la web se anima. Corre antes de dibujar la página y deja la clase «con-movimiento» en <html>, que miran las hojas de estilo y los módulos.
// Lo que elige la persona manda. Si no eligió, se respeta su dispositivo. No se mira memoria ni procesador: algunos navegadores (Brave) informan valores falsos.
(() => {
  const CLAVE = 'posada.movimiento',
    raiz = document.documentElement,
    red = navigator.connection;
  let elegido = null;
  try {
    elegido = localStorage.getItem(CLAVE);
  } catch {
    // Sin permiso para guardar: vale lo que diga el dispositivo.
  }
  const pideQuieto =
    matchMedia('(prefers-reduced-motion: reduce)').matches || red?.saveData || /2g/.test(red?.effectiveType || '');
  const conMovimiento = elegido ? elegido === 'si' : !pideQuieto;
  raiz.classList.add(conMovimiento ? 'con-movimiento' : 'sin-movimiento');

  const boton = (clase, texto) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = clase;
    b.textContent = texto;
    b.addEventListener('click', () => {
      try {
        localStorage.setItem(CLAVE, conMovimiento ? 'no' : 'si');
      } catch {
        return;
      }
      location.reload();
    });
    return b;
  };
  addEventListener('DOMContentLoaded', () => {
    // Si el dispositivo las apagó, se avisa a la vista. Quien las apagó a propósito solo tiene el botón del pie.
    if (!conMovimiento && !elegido) document.body.append(boton('ver-movimiento', 'Ver con animaciones'));
    document
      .querySelector('.pie > div')
      ?.append(boton('pie-movimiento', conMovimiento ? 'Apagar animaciones' : 'Activar animaciones'));
  });
})();
