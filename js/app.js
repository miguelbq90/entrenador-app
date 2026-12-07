// =============================================================
//  LA APP
//  Decide qué pantalla se ve, rellena "Hoy" y conecta los botones.
//  Las piezas que usa están en otros archivos:
//    js/version.js  → número de versión y novedades
//    js/avisos.js   → todo lo de los avisos
// =============================================================

const FECHA_CARRERA = new Date(2027, 1, 28); // 28 de febrero de 2027 (los meses empiezan en 0)

// Dibujos pequeños (iconos) que usan las novedades
const ICONOS = {
  diseno: '<path d="M12 3a9 9 0 1 0 9 9"/><path d="M12 7a5 5 0 1 0 5 5"/>',
  barra: '<rect x="3" y="15" width="18" height="6" rx="3"/><path d="M7 4h10M7 9h10"/>',
  ajustes: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  novedades: '<path d="M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z"/>'
};
function svgIcono(nombre) {
  return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONOS[nombre] || '') + '</svg>';
}
const $ = (id) => document.getElementById(id);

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
}
document.querySelectorAll('.barra button').forEach((b) => b.addEventListener('click', () => irA(b.dataset.ir)));

// ------------------------------------------------------------
// 3. PANTALLA HOY
// ------------------------------------------------------------
function diasParaCarrera() {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((FECHA_CARRERA - hoy) / 86400000));
}

function saludo() {
  const h = new Date().getHours();
  const base = h >= 6 && h < 13 ? 'Buenos días' : (h >= 13 && h < 21 ? 'Buenas tardes' : 'Buenas noches');
  const nombre = libreta.leer('nombre');
  return nombre ? base + ', ' + nombre : base;
}

function fechaLarga() {
  return new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
}

// Un anillo de progreso (proporcion entre 0 y 1)
function anillo(valor, proporcion, color) {
  const r = 25, circ = 2 * Math.PI * r;
  const arco = (circ * Math.min(1, Math.max(0, proporcion))).toFixed(1);
  return '<div class="anillo"><svg width="60" height="60" viewBox="0 0 60 60" aria-hidden="true">' +
    '<circle cx="30" cy="30" r="' + r + '" fill="none" stroke="#232838" stroke-width="6"/>' +
    '<circle cx="30" cy="30" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="6" stroke-linecap="round" ' +
    'stroke-dasharray="' + arco + ' ' + circ.toFixed(1) + '" transform="rotate(-90 30 30)"/></svg>' +
    '<div class="valor">' + valor + '</div></div>';
}

function pintarHoy() {
  $('hoy-fecha').textContent = fechaLarga();
  $('hoy-saludo').textContent = saludo();
  const dias = diasParaCarrera();
  // Hasta la fase 2.4 la app no habla con el robot: sesiones y racha aún sin datos
  $('marcadores').innerHTML =
    '<div class="marcador">' + anillo('–', 0, 'var(--acento)') + '<div class="etiqueta">Sesiones semana</div></div>' +
    '<div class="marcador">' + anillo('–', 0, 'var(--libre)') + '<div class="etiqueta">Días de racha</div></div>' +
    '<div class="marcador">' + anillo(dias, 1 - dias / 112, 'var(--noche)') + '<div class="etiqueta">Días al 10K</div></div>';
}

// ------------------------------------------------------------
// 4. PANTALLA AJUSTES
// ------------------------------------------------------------
function pintarAjustes() {
  $('campo-nombre').value = libreta.leer('nombre') || '';
  $('texto-version').textContent = 'Versión ' + VERSION;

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

function mostrarError(texto) {
  $('error-avisos').textContent = texto;
  $('error-avisos').classList.toggle('oculto', !texto);
}

$('boton-preparar').addEventListener('click', async () => {
  mostrarError('');
  try { await prepararAvisos(); } catch (e) { mostrarError(e.message || String(e)); }
  pintarAjustes();
});

$('boton-rehacer').addEventListener('click', async () => {
  mostrarError('');
  try {
    await rehacerDireccion();
    // La dirección nueva hay que copiarla otra vez a la caja fuerte
    $('bloque-llaves').classList.remove('oculto');
    $('bloque-privada').classList.add('oculto');
    $('boton-borrar').classList.add('oculto');
    $('texto-suscripcion').value = libreta.leer('suscripcion') || '';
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
  $('velo-novedades').classList.add('visible');
}
$('boton-entendido').addEventListener('click', () => {
  libreta.escribir('versionVista', VERSION);
  $('velo-novedades').classList.remove('visible');
});
$('boton-ver-novedades').addEventListener('click', abrirNovedades);

// ------------------------------------------------------------
// 6. ARRANQUE
// ------------------------------------------------------------
if (!instalada || !admiteAvisos) {
  irA('instalar');
  document.querySelector('.barra').classList.add('oculto');
} else {
  pintarHoy();
  irA('hoy');
  if (libreta.leer('versionVista') !== VERSION) abrirNovedades();
}
