// =============================================================
//  LA PANTALLA DE CARGA
//  Mientras la app lee a tu robot, tu logo da un empujón hacia
//  delante y un destello doble, como un latido (la animación está
//  en css/estilos.css, en «Pantalla de carga»). Debajo van saliendo
//  frases cortas para que se note que está trabajando.
// =============================================================

const FRASES_CARGA = ['Cargando tu día…', 'Atando cordones…', 'Mirando tus turnos…', 'Leyendo tu reloj…', 'Repasando tu plan…'];

// Enseña la pantalla de carga hasta que la app tenga tus datos (como mucho, unos segundos)
function empezarCarga() {
  const carga = document.getElementById('carga');
  let n = 0;
  const frase = document.getElementById('carga-frase');
  const turno = setInterval(() => { n = (n + 1) % FRASES_CARGA.length; frase.textContent = FRASES_CARGA[n]; }, 900);
  const inicio = Date.now();
  return function terminarCarga() {
    // Al menos un segundo y medio: que dé tiempo a ver el destello
    const espera = Math.max(0, 1500 - (Date.now() - inicio));
    setTimeout(() => { clearInterval(turno); carga.classList.add('fuera'); }, espera);
  };
}
