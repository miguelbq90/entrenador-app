// =============================================================
//  LA APP
//  Decide qué pantalla se ve, rellena "Hoy" y conecta los botones.
//  Las piezas que usa están en otros archivos:
//    js/version.js  → número de versión y novedades
//    js/avisos.js   → todo lo de los avisos
// =============================================================

// Dibujos pequeños (iconos) que usan las novedades
const ICONOS = {
  actualizar: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  diseno: '<path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 7a5 5 0 1 0 5 5"/>',
  barra: '<rect x="3" y="15" width="18" height="6" rx="3"/><path d="M7 4h10M7 9h10"/>',
  ajustes: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  novedades: '<path d="M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z"/>',
  conexion: '<path d="M9 15l6-6"/><path d="M11 6l1-1a4 4 0 0 1 6 6l-1 1M13 18l-1 1a4 4 0 0 1-6-6l1-1"/>',
  botones: '<path d="M20 6 9 17l-5-5"/>',
  anillos: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 8 8"/>',
  semana: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/>',
  porque: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"/>',
  reloj: '<rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 6 10 2h4l1 4M9 18l1 4h4l1-4M12 9.5V12l1.5 1.5"/>',
  avisos: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  charla: '<path d="M20.5 11.5a8 8 0 0 1-11.7 7.1L3.5 20l1.4-4.9A8 8 0 1 1 20.5 11.5z"/><path d="M8.5 11.5h.01M12.5 11.5h.01M16.5 11.5h.01"/>'
};
function svgIcono(nombre) {
  return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONOS[nombre] || '') + '</svg>';
}
const $ = (id) => document.getElementById(id);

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
  tostada.temporizador = setTimeout(() => el.classList.remove('visible'), 3200);
}

// ------------------------------------------------------------
// 1. ¿ESTÁ INSTALADA EN LA PANTALLA DE INICIO?
// ------------------------------------------------------------
const instalada = window.navigator.standalone === true ||
                  window.matchMedia('(display-mode: standalone)').matches;
const admiteAvisos = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js'); // el cartero de los avisos
}

// ------------------------------------------------------------
// 2. NAVEGACIÓN ENTRE PANTALLAS
// ------------------------------------------------------------
function irA(nombre) {
  document.querySelectorAll('.pantalla').forEach((p) => p.classList.toggle('activa', p.id === 'pantalla-' + nombre));
  document.querySelectorAll('.barra button').forEach((b) => b.classList.toggle('activa', b.dataset.ir === nombre));
  window.scrollTo(0, 0);
  if (nombre === 'ajustes') pintarAjustes();
  if (nombre === 'semana') { semanaVista = null; pintarSemana(); } // al entrar, siempre la semana de hoy
  if (nombre === 'progreso') pintarProgreso();
  if (nombre === 'plan') pintarPlan();
  if (nombre === 'amigos') pintarAmigos();
  if (nombre === 'entrenador') abrirCharla();
  marcarPestanaCharla();
  marcarPestanaAmigos(false);
}
document.querySelectorAll('.barra button').forEach((b) => b.addEventListener('click', () => irA(b.dataset.ir)));

// ------------------------------------------------------------
// 3. ANILLOS (los usa la pantalla Hoy, en js/hoy.js)
// ------------------------------------------------------------
// Un anillo de progreso (proporcion entre 0 y 1)
function anillo(valor, proporcion, color) {
  const r = 25, circ = 2 * Math.PI * r;
  const arco = (circ * Math.min(1, Math.max(0, proporcion))).toFixed(1);
  return '<div class="anillo"><svg width="60" height="60" viewBox="0 0 60 60" aria-hidden="true">' +
    '<circle cx="30" cy="30" r="' + r + '" fill="none" style="stroke:var(--pista)" stroke-width="6"/>' +
    '<circle cx="30" cy="30" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="6" stroke-linecap="round" ' +
    'stroke-dasharray="' + arco + ' ' + circ.toFixed(1) + '" transform="rotate(-90 30 30)"/></svg>' +
    '<div class="valor">' + valor + '</div></div>';
}

// ------------------------------------------------------------
// 4. PANTALLA AJUSTES
// ------------------------------------------------------------
function pintarAjustes() {
  $('campo-nombre').value = libreta.leer('nombre') || '';
  // Lo que hayas guardado tú; si no, vacío (nunca la carpeta o la caja de otra persona)
  $('campo-usuario').value = libreta.leer('usuarioRobot') || '';
  $('campo-caja').value = libreta.leer('cajaRobot') || (libreta.leer('usuarioRobot') ? ROBOT : '');
  // Sin conectar, la conexión se enseña abierta: es lo primero que hay que hacer
  if (!conectado()) $('detalles-conexion').open = true;
  pintarCompartir();
  pintarAjusteBascula();
  pintarGasto();
  // Desde la bienvenida (aún sin plan) no hay barra de abajo: este botón te devuelve
  $('boton-volver-bienvenida').classList.toggle('oculto', !(datosRobot && !datosRobot.plan));
  $('estado-robot-texto').textContent = conectado() ? 'Conectada a tu robot' : 'Sin conectar';
  $('estado-robot-punto').className = 'punto ' + (conectado() ? 'ok' : '');
  $('bloque-conectar').classList.toggle('oculto', conectado());
  $('boton-desconectar').classList.toggle('oculto', !conectado());
  $('texto-version').textContent = 'Versión ' + VERSION;
  pintarRecolocadas();

  const estado = estadoAvisos();
  const textos = {
    'sin-preparar': ['Avisos sin preparar', ''],
    'llaves-pendientes': ['Falta guardar las llaves en la caja fuerte', 'mal'],
    'sin-permiso': ['Sin permiso para avisar', 'mal'],
    'activos': ['Avisos activos', 'ok']
  };
  $('estado-avisos-texto').textContent = textos[estado][0];
  $('estado-avisos-punto').className = 'punto ' + textos[estado][1];
  $('boton-preparar').classList.toggle('oculto', estado !== 'sin-preparar');
  $('boton-rehacer').classList.toggle('oculto', estado === 'sin-preparar' || estado === 'llaves-pendientes');
  $('bloque-llaves').classList.toggle('oculto', estado !== 'llaves-pendientes');
  if (estado === 'llaves-pendientes') {
    $('texto-privada').value = libreta.leer('llavePrivada') || '';
    $('texto-suscripcion').value = libreta.leer('suscripcion') || '';
  }
}

$('campo-nombre').addEventListener('change', (e) => {
  const valor = e.target.value.trim();
  if (valor) libreta.escribir('nombre', valor); else libreta.borrar('nombre');
  pintarHoy();
});

$('boton-conectar').addEventListener('click', async () => {
  const llave = $('campo-llave').value.trim();
  const usuario = $('campo-usuario').value.trim().toLowerCase();
  const caja = $('campo-caja').value.trim();
  $('error-robot').classList.add('oculto');
  if (!llave || !usuario || !caja) {
    $('error-robot').textContent = 'Faltan datos: pega tu llave y escribe tu carpeta y tu caja. Te los da quien te invitó a Impulso.';
    $('error-robot').classList.remove('oculto');
    return;
  }
  if (!/^[a-z0-9-]{1,30}$/.test(usuario)) {
    $('error-robot').textContent = 'El nombre de la carpeta solo puede tener letras minúsculas, números y guiones.';
    $('error-robot').classList.remove('oculto');
    return;
  }
  if (!/^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/.test(caja)) {
    $('error-robot').textContent = 'La caja se escribe así: dueño/nombre (por ejemplo, miguelbq90/impulso-ana).';
    $('error-robot').classList.remove('oculto');
    return;
  }
  libreta.escribir('llaveRobot', llave);
  libreta.escribir('usuarioRobot', usuario);
  if (caja === ROBOT) libreta.borrar('cajaRobot'); else libreta.escribir('cajaRobot', caja);
  try {
    await probarConexion();
    $('campo-llave').value = '';
    pintarAjustes();
    recargarRobot();
  } catch (e) {
    libreta.borrar('llaveRobot');
    $('error-robot').textContent = e.message;
    $('error-robot').classList.remove('oculto');
  }
});

$('boton-desconectar').addEventListener('click', () => {
  if (confirm('¿Quitar la llave de este iPhone? La app dejará de ver tu libreta hasta que pegues otra.')) {
    libreta.borrar('llaveRobot');
    borrarCopia();   // tus datos tampoco se quedan en este iPhone
    pintarAjustes();
    recargarRobot();
  }
});

// Amigos: con quién compartes tus carreras y tu gym (lo copia el robot a su caja).
// Aquí puedes dejar de compartir, y volver a hacerlo, cuando quieras.
function pintarCompartir() {
  const tarjeta = $('tarjeta-compartir');
  const p = datosRobot && datosRobot.perfil;
  const conf = (p && p.amigos) || null;
  if (!conf) { tarjeta.classList.add('oculto'); return; }
  tarjeta.classList.remove('oculto');
  const amigos = (datosRobot.amigos && datosRobot.amigos.amigos) || {};
  const nombres = (lista) => lista.map((c) => (amigos[c] && amigos[c].nombre) || c).join(', ');
  const con = conf.comparto_con || [];
  if (con.length) {
    $('texto-compartir').textContent = 'Compartes tus carreras y tu gym (fecha, km, minutos y ritmo) con: ' + nombres(con) + '. Nada de tu dieta ni de tu calendario.';
    $('boton-compartir').textContent = 'Dejar de compartir';
  } else {
    $('texto-compartir').textContent = 'Ahora no compartes tus entrenos con nadie.';
    $('boton-compartir').textContent = (conf.antes || []).length ? 'Volver a compartir con ' + nombres(conf.antes) : '';
  }
  $('boton-compartir').classList.toggle('oculto', !$('boton-compartir').textContent);
}

$('boton-compartir').addEventListener('click', async () => {
  const boton = $('boton-compartir');
  boton.disabled = true;
  try {
    const ruta = 'usuarios/' + usuarioRobot() + '/perfil.json';
    const { datos, sha } = await leerArchivo(ruta);
    const conf = datos.amigos || {};
    if ((conf.comparto_con || []).length) { conf.antes = conf.comparto_con; conf.comparto_con = []; }
    else { conf.comparto_con = conf.antes || []; delete conf.antes; }
    datos.amigos = conf;
    await guardarArchivo(ruta, datos, sha, 'Amigos: ' + (conf.comparto_con.length ? 'vuelve a compartir' : 'deja de compartir'));
    datosRobot.perfil = datos;
    pintarCompartir();
    tostada(conf.comparto_con.length ? 'Listo: vuelves a compartir tus entrenos.' : 'Listo: ya no compartes tus entrenos. Tus amigos dejarán de verlos en un rato.');
  } catch (e) {
    alert('No se pudo cambiar: ' + e.message);
  } finally {
    boton.disabled = false;
  }
});

// Sugerencias: se guardan en tu caja (sugerencias.json) para quien hace la app
$('boton-sugerencia').addEventListener('click', async () => {
  const texto = $('campo-sugerencia').value.trim();
  if (!texto) return;
  if (!conectado()) { alert('Conecta antes la app con tu robot.'); return; }
  const boton = $('boton-sugerencia');
  boton.disabled = true;
  try {
    const ruta = 'usuarios/' + usuarioRobot() + '/sugerencias.json';
    const previo = await leerSiHay(ruta);
    const lista = (previo && Array.isArray(previo.datos.sugerencias)) ? previo.datos.sugerencias : [];
    lista.push({ fecha: new Date().toISOString(), version: VERSION, texto });
    await guardarArchivo(ruta, { _que_es: 'Las sugerencias que se envían desde Ajustes de la app.', sugerencias: lista },
      previo ? previo.sha : undefined, 'Sugerencia desde la app');
    $('campo-sugerencia').value = '';
    tostada('¡Gracias! Tu sugerencia ha llegado.');
  } catch (e) {
    alert('No se pudo enviar: ' + e.message);
  } finally {
    boton.disabled = false;
  }
});

function mostrarError(texto) {
  $('error-avisos').textContent = texto;
  $('error-avisos').classList.toggle('oculto', !texto);
}

$('boton-preparar').addEventListener('click', async () => {
  mostrarError('');
  try {
    const como = await prepararAvisos();
    if (como === 'con-robot') tostada('Avisos activos: tu robot ya tiene la dirección de este iPhone.');
  } catch (e) { mostrarError(e.message || String(e)); }
  pintarAjustes();
});

$('boton-rehacer').addEventListener('click', async () => {
  mostrarError('');
  try {
    await rehacerDireccion();
    try {
      // La app se la pasa sola al robot
      await vigilarDireccion();
      tostada('Dirección nueva hecha y pasada a tu robot: los avisos volverán a llegar.');
    } catch (e) {
      // Si no ha podido, como antes: copiarla a la caja fuerte de GitHub
      $('bloque-llaves').classList.remove('oculto');
      $('bloque-privada').classList.add('oculto');
      $('boton-borrar').classList.add('oculto');
      $('texto-suscripcion').value = libreta.leer('suscripcion') || '';
    }
  } catch (e) { mostrarError(e.message || String(e)); }
});

document.querySelectorAll('[data-copiar]').forEach((boton) => {
  boton.addEventListener('click', async () => {
    const caja = $(boton.dataset.copiar);
    const original = boton.textContent;
    try { await navigator.clipboard.writeText(caja.value); } catch (e) { caja.select(); }
    boton.textContent = 'Copiado ✓';
    setTimeout(() => { boton.textContent = original; }, 1800);
  });
});

$('boton-borrar').addEventListener('click', () => {
  if (confirm('¿Seguro que ya guardaste los dos textos en la caja fuerte de GitHub?')) {
    libreta.borrar('llavePrivada');
    pintarAjustes();
  }
});

// ------------------------------------------------------------
// 5. VENTANA DE NOVEDADES (una vez por versión)
// ------------------------------------------------------------
function abrirNovedades() {
  const ultima = NOVEDADES[0];
  $('novedades-version').textContent = 'Versión ' + ultima.version;
  $('novedades-lista').innerHTML = ultima.cambios.map((c) =>
    '<div class="novedad"><div class="icono">' + svgIcono(c.icono) + '</div><div>' +
    '<div class="titulo">' + c.titulo + '</div><div class="texto">' + c.texto + '</div></div></div>'
  ).join('');
  $('velo-alerta').classList.remove('visible');   // la alerta espera a que cierres las novedades
  alertasAvisadas.clear();
  $('velo-novedades').classList.add('visible');
}
$('boton-entendido').addEventListener('click', () => {
  libreta.escribir('versionVista', VERSION);
  $('velo-novedades').classList.remove('visible');
  abrirCuadroAlerta();
});
$('boton-ver-novedades').addEventListener('click', abrirNovedades);
$('posponer-luego').addEventListener('click', () => $('velo-posponer').classList.remove('visible'));
$('elegir-cancelar').addEventListener('click', () => $('velo-elegir').classList.remove('visible'));
$('elegir-poner').addEventListener('click', ponerlaDondeElijo);
$('elegir-hablar').addEventListener('click', () => eligiendo && hablarloConEntrenador(eligiendo.id));
$('alerta-luego').addEventListener('click', () => $('velo-alerta').classList.remove('visible'));

// ------------------------------------------------------------
// 6. ARRANQUE
// ------------------------------------------------------------
if (!instalada || !admiteAvisos) {
  // Aún no está instalada: fuera la pantalla de carga (si no, tapa las instrucciones para instalarla)
  $('carga').classList.add('fuera');
  irA('instalar');
  document.querySelector('.barra').classList.add('oculto');
} else {
  // Tu logo late mientras la app lee a tu robot
  const terminarCarga = empezarCarga();
  setTimeout(terminarCarga, 7000); // por si el robot tarda: la app no se queda esperando
  pintarHoy();
  irA('hoy');
  recargarRobot().finally(() => {
    terminarCarga();
    // Las novedades, a quien ya usaba la app; a quien la estrena no le cuentan nada
    if (!libreta.leer('versionVista')) libreta.escribir('versionVista', VERSION);
    else if (libreta.leer('versionVista') !== VERSION) setTimeout(abrirNovedades, 1700);
    // Si el iPhone ha cambiado la dirección de los avisos, se la pasa al robot (sin que hagas nada)
    vigilarDireccion().catch((e) => console.warn('Avisos:', e.message));
  });
}

// ------------------------------------------------------------
// 7. VERSIÓN NUEVA SIN CERRAR LA APP
// El iPhone deja la app «dormida» en segundo plano, así que al volver a ella
// sigue la versión vieja. Por eso la app mira si en GitHub hay otra versión
// (al abrirla, al volver a ella y cada 30 minutos) y, si la hay, enseña la
// franja «Hay una versión nueva · Actualizar». Al tocarla, se recarga sola
// (el cartero, sw.js, siempre pide a GitHub los archivos nuevos).
// ------------------------------------------------------------
// La copia de la app para abrir sin cobertura: guarda lo que falte y tira lo de versiones viejas
async function guardarApp() {
  if (!('caches' in window) || !navigator.onLine) return;
  const c = await caches.open('app');
  const propios = [location.href.split('#')[0], ...[...document.querySelectorAll('script[src], link[rel="stylesheet"], link[rel="manifest"], link[rel="apple-touch-icon"]')]
    .map((x) => x.src || x.href)].filter((u) => u.startsWith(location.origin));
  for (const u of propios) if (!(await c.match(u))) await c.add(u);
  for (const r of await c.keys()) {
    const v = new URL(r.url).searchParams.get('v');
    if (v && v !== VERSION && $('franja-version').classList.contains('visible') === false) await c.delete(r);
  }
}
setTimeout(() => guardarApp().catch(() => { /* ya se guardará la próxima vez */ }), 6000);

let ultimaComprobacion = 0;
async function versionPublicada() {
  const r = await fetch('js/version.js?comprobar=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) return null;
  const m = (await r.text()).match(/const VERSION = '([^']+)'/);
  return m ? m[1] : null;
}
async function comprobarVersion() {
  if (Date.now() - ultimaComprobacion < 60 * 1000) return;   // como mucho, una vez por minuto
  ultimaComprobacion = Date.now();
  try {
    const publicada = await versionPublicada();
    if (publicada && publicada !== VERSION) $('franja-version').classList.add('visible');
  } catch (e) { /* sin cobertura: ya se mirará la próxima vez */ }
}
$('boton-actualizar-app').addEventListener('click', () => {
  $('boton-actualizar-app').textContent = 'Actualizando…';
  $('boton-actualizar-app').disabled = true;
  location.reload();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') comprobarVersion();
});
setInterval(() => { if (document.visibilityState === 'visible') comprobarVersion(); }, 30 * 60 * 1000);
setTimeout(comprobarVersion, 4000);

// El botón ⟳ de «Tu día» (su lógica está en hoy.js)
$('icono-actualizar').innerHTML = svgIcono('actualizar');
$('boton-actualizar').addEventListener('click', actualizarAhora);

// Las flechas de Semana (su lógica está en semana.js)
prepararSemana();
prepararCocina();
