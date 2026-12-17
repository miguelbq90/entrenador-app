// =============================================================
//  EL AVISO DE LA MAÑANA, ENTERO
//  La notificación del iPhone solo enseña unas pocas líneas. Por eso
//  el cartero (sw.js) guarda en el iPhone el último aviso que llega,
//  y aquí lo enseñamos entero: en Hoy y al tocar la notificación.
//  El aviso no sale del iPhone: no se guarda en GitHub ni en otro sitio.
//  (Se carga después de app.js porque usa sus herramientas: $ e irA.)
// =============================================================

const DIRECCION_AVISO = new URL('ultimo-aviso.json', document.baseURI).href;
let ultimoAviso = null;

async function leerUltimoAviso() {
  if (!('caches' in window)) return null;
  try {
    const caja = await caches.open('avisos');
    const respuesta = await caja.match(DIRECCION_AVISO);
    return respuesta ? await respuesta.json() : null;
  } catch (e) {
    return null;
  }
}

function hoyEnTexto() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// Las líneas que piden atención (choques, cambios, problemas) van resaltadas
function claseDeLinea(texto) {
  if (texto.startsWith('⚠️') || texto.includes('→')) return 'ojo';
  if (texto.startsWith('🔄') || texto.startsWith('Cambio:')) return 'cambio';
  if (texto.startsWith('Faltan')) return 'cuenta';
  return '';
}

// En la notificación los ⚠️ y 🔄 ayudan; dentro de la app ya lo dice el color
function sinMarca(texto) {
  return texto.replace(/^(⚠️|🔄)\s*/u, '');
}

function lineasDelAviso(aviso) {
  if (aviso.resumen && aviso.resumen.length) return aviso.resumen;
  return (aviso.cuerpo || '').split('\n').map((l) => l.trim()).filter(Boolean);
}

// La tarjeta de Hoy: solo si el aviso es de hoy
async function pintarAvisoHoy() {
  ultimoAviso = await leerUltimoAviso();
  const caja = $('hoy-aviso');
  if (!ultimoAviso || ultimoAviso.fecha !== hoyEnTexto()) {
    caja.innerHTML = '';
    return;
  }
  const atencion = lineasDelAviso(ultimoAviso).filter((l) => claseDeLinea(l) === 'ojo' || claseDeLinea(l) === 'cambio').length;
  caja.innerHTML =
    '<button class="tarjeta tarjeta-aviso" id="boton-abrir-aviso">' +
      '<span class="aviso-cabecera"><span class="antetitulo">Aviso de esta mañana</span>' +
        (atencion ? '<span class="chip-ojo">' + atencion + (atencion === 1 ? ' cosa' : ' cosas') + ' a mirar</span>' : '') +
      '</span>' +
      '<span class="aviso-titulo">' + escapar(ultimoAviso.titulo) + '</span>' +
      '<span class="nota">Toca para ver tu resumen: hoy, ayer y la dieta</span>' +
    '</button>';
  $('boton-abrir-aviso').addEventListener('click', abrirAviso);
}

// La ventana con el aviso entero
// Al tocar el aviso: tu resumen de hoy (lo que toca, lo que hiciste ayer y la dieta),
// hecho con lo último del robot. Si la app no puede leer al robot, el texto que trajo el aviso.
async function abrirAviso() {
  ultimoAviso = await leerUltimoAviso();
  // Recién abierta, la app tarda un momento en leer al robot: lo esperamos un poco
  for (let i = 0; i < 20 && conectado() && !datosRobot; i++) await new Promise((listo) => setTimeout(listo, 300));
  // El resumen es del día del aviso (normalmente hoy)
  const dia = (ultimoAviso && ultimoAviso.fecha) || hoyEnTexto();
  if (datosRobot && buscarDia(datosRobot.plan, dia).entrada) {
    abrirDia(dia, { resumen: true });
    return;
  }
  if (!ultimoAviso) {
    $('aviso-titulo').textContent = 'Aún no hay aviso';
    $('aviso-fecha').textContent = '';
    $('aviso-lineas').innerHTML = '<li>Esta versión de la app todavía no ha recibido ningún aviso. El próximo llega a las 9:30.</li>';
  } else {
    $('aviso-titulo').textContent = ultimoAviso.titulo;
    $('aviso-fecha').textContent = ultimoAviso.fecha
      ? new Date(ultimoAviso.fecha + 'T12:00').toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
      : '';
    $('aviso-lineas').innerHTML = lineasDelAviso(ultimoAviso)
      .map((l) => '<li class="' + claseDeLinea(l) + '">' + escapar(sinMarca(l)) + '</li>').join('');
  }
  $('velo-aviso').classList.add('visible');
}

$('boton-cerrar-aviso').addEventListener('click', () => $('velo-aviso').classList.remove('visible'));

// Tocas la notificación con la app ya abierta en segundo plano: el cartero nos lo dice
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (evento) => {
    if (evento.data && evento.data.tipo === 'ver-aviso') {
      irA('hoy');
      pintarAvisoHoy();
      abrirAviso();
    }
    // Un aviso de Amigos (te han reaccionado): a Amigos, con lo último del robot
    if (evento.data && evento.data.tipo === 'ir' && evento.data.a === 'amigos') {
      irA('amigos');
      recargarRobot();
    }
  });
}

// Al volver a la app (puede haber llegado un aviso nuevo mientras estaba cerrada)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') pintarAvisoHoy();
});

// Si la dirección trae #aviso (venimos de tocar la notificación), abrimos la ventana
function mirarDireccion() {
  // #amigos: venimos de tocar un aviso de Amigos (te han reaccionado)
  if (location.hash === '#amigos') {
    history.replaceState(null, '', location.pathname + location.search);
    irA('amigos');
    return;
  }
  if (location.hash !== '#aviso') return;
  history.replaceState(null, '', location.pathname + location.search);
  irA('hoy');
  abrirAviso();
}
window.addEventListener('hashchange', mirarDireccion);

// Arranque
pintarAvisoHoy();
mirarDireccion();
