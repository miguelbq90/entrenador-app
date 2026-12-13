// =============================================================
//  MODO PROPUESTA
//  Esta copia de la app es solo para mirar y tocar: lee tus datos
//  de verdad, pero NO guarda nada en tu robot. Lo que marcas se
//  queda en esta pantalla hasta que la cierras.
//  Cuando valides la propuesta, esta pieza desaparece.
// =============================================================

const MODO_PRUEBA = true;

// Un aviso pequeño abajo, unos segundos
function tostada(texto) {
  let el = document.getElementById('tostada');
  if (!el) {
    el = document.createElement('div');
    el.id = 'tostada';
    el.className = 'tostada';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = texto;
  el.classList.add('visible');
  clearTimeout(tostada.temporizador);
  tostada.temporizador = setTimeout(() => el.classList.remove('visible'), 2800);
}
