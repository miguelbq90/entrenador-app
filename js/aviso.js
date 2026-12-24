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

// ------------------------------------------------------------
// ¿TE LLEGÓ EL AVISO DE HOY?
// El robot deja en tu caja cuándo lo mandó (aviso-enviado.json) y el cartero guarda aquí
// el que llega. Si salió y no está, tu dirección de avisos puede haber dejado de funcionar
// (Apple la sigue aceptando y no avisa): se renueva con un toque.
// ------------------------------------------------------------
const MARGEN_AVISO = 10 * 60 * 1000;   // lo que se espera antes de darlo por perdido

function avisoPerdido() {
  const e = datosRobot && datosRobot.avisoEnviado;
  if (!e || e.fecha !== hoyEnTexto()) return false;
  if (ultimoAviso && ultimoAviso.fecha === e.fecha) return false;           // te llegó
  if (libreta.leer('avisoPerdidoVisto') === e.fecha) return false;          // ya lo has cerrado hoy
  const salio = Date.parse(e.cuando);
  if (!(Date.now() - salio > MARGEN_AVISO)) return false;                    // aún puede llegar
  if (Date.parse(libreta.leer('direccionHecha') || 0) > salio) return false; // ya renovaste después
  return ['activos', 'sin-permiso'].includes(estadoAvisos());               // este iPhone los tenía puestos
}

function pintarAvisoPerdido() {
  const caja = $('hoy-aviso-perdido');
  if (!avisoPerdido()) { caja.innerHTML = ''; return; }
  const sinPermiso = estadoAvisos() === 'sin-permiso';
  const hora = new Date(datosRobot.avisoEnviado.cuando).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  caja.innerHTML = '<div class="tarjeta tarjeta-propuestas"><div class="propuestas-titulo">Hoy no te ha llegado el aviso</div>' +
    '<div class="propuesta-texto">Salió a las ' + hora + ', pero este iPhone no lo ha recibido. ' + (sinPermiso
      ? 'Tienes apagadas las notificaciones: enciéndelas en Ajustes del iPhone → Notificaciones → Impulso.'
      : 'Suele arreglarse renovando tu dirección de avisos. Si solo estabas sin conexión, no pasa nada por renovarla.') + '</div>' +
    '<div class="botones-propuesta">' +
      (sinPermiso ? '' : '<button id="aviso-arreglar">Arreglarlo</button>') +
      '<button class="secundario" id="aviso-ahora-no">' + (sinPermiso ? 'Entendido' : 'Ahora no') + '</button></div></div>';
  $('aviso-ahora-no').addEventListener('click', () => {
    libreta.escribir('avisoPerdidoVisto', hoyEnTexto());
    pintarAvisoPerdido();
  });
  if (!sinPermiso) $('aviso-arreglar').addEventListener('click', arreglarAvisos);
}

async function arreglarAvisos() {
  const boton = $('aviso-arreglar');
  boton.disabled = true;
  boton.textContent = 'Renovando…';
  try {
    await rehacerDireccion();
    await vigilarDireccion();   // se la pasa al robot
    if (libreta.leer('direccionEnRobot') !== libreta.leer('suscripcion')) throw new Error('la dirección nueva no se ha guardado');
    pintarAvisoPerdido();
    tostada('Listo: el próximo aviso irá a tu dirección nueva.');
  } catch (e) {
    // Sin cobertura, por ejemplo: se queda el botón para volver a intentarlo
    libreta.borrar('direccionHecha');
    pintarAvisoPerdido();
    alert('No se ha podido renovar: ' + (e.message || e) + '. Prueba otra vez con conexión.');
  }
}

// La tarjeta de Hoy: solo si el aviso es de hoy
async function pintarAvisoHoy() {
  ultimoAviso = await leerUltimoAviso();
  pintarAvisoPerdido();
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
