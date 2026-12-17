// =============================================================
//  AMIGOS
//  Los entrenos que tus amigos comparten contigo: solo sus carreras
//  y su gym, con fecha, km, minutos y ritmo (nada de dieta ni de su
//  calendario). Los copia el robot a TU caja (amigos.json), así tu
//  llave nunca abre los datos de nadie. Amigos tiene su pestaña en
//  la barra de abajo; lo que compartes tú se decide en Ajustes.
//  REACCIONES: a cada entreno de un amigo le puedes dar ❤️ 🔥 💪 👏.
//  La tuya se guarda en TU caja (reacciones.json) y el robot se la
//  lleva a tu amigo en su siguiente pasada; las que te dan a ti
//  llegan en tu amigos.json («reacciones»).
// =============================================================

const REACCIONES = [
  { clave: 'me-gusta', emoji: '❤️', texto: 'Me gusta' },
  { clave: 'fuego', emoji: '🔥', texto: '¡Fuego!' },
  { clave: 'fuerte', emoji: '💪', texto: '¡Fuerte!' },
  { clave: 'bravo', emoji: '👏', texto: '¡Bravo!' }
];
function idActividad(a) { return a.id || (a.fecha + '|' + (a.hora || '') + '|' + a.tipo); }
function reaccionesDadas() { return (datosRobot && datosRobot.reacciones && datosRobot.reacciones.dadas) || {}; }
function reaccionesRecibidas() { return (datosRobot && datosRobot.amigos && datosRobot.amigos.reacciones) || []; }
function emojiDe(clave) { const r = REACCIONES.find((x) => x.clave === clave); return r ? r.emoji : ''; }

const ICONO_AMIGOS = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.6c2.6.2 4.4 1.8 5 4.4"/></svg>';

function listaAmigos() {
  const a = datosRobot && datosRobot.amigos && datosRobot.amigos.amigos;
  return a ? Object.entries(a).filter(([, v]) => v && v.nombre) : [];
}

function lineaEntrenoAmigo(a) {
  const partes = [];
  if (a.km) partes.push(String(Math.round(a.km * 10) / 10).replace('.', ',') + ' km');
  if (a.minutos) partes.push(a.minutos + ' min');
  if (a.ritmo && a.tipo === 'carrera') partes.push(a.ritmo + '/km');
  return partes.join(' · ');
}

function pintarAmigos() {
  const caja = $('amigos-contenido');
  const amigos = listaAmigos();
  if (!amigos.length) {
    caja.innerHTML = '<div class="tarjeta tarjeta-vacia"><p>Aún nadie comparte sus entrenos contigo.</p>' +
      '<p class="nota">Cuando alguien lo haga, aquí verás sus carreras y su gym: el día, la hora, los km, el tiempo y el ritmo.</p></div>' +
      htmlReaccionesRecibidas() + htmlLoTuyo();
    activarLoTuyo(caja);
    marcarPestanaAmigos(true);
    return;
  }
  const lunes = new Date(); lunes.setHours(12, 0, 0, 0); lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));
  const desde = fechaISO(lunes);
  caja.innerHTML = htmlReaccionesRecibidas() + amigos.map(([clave, amigo]) => {
    const acts = amigo.actividades || [];
    const semana = acts.filter((a) => a.fecha >= desde);
    const kmSemana = semana.filter((a) => a.tipo === 'carrera').reduce((t, a) => t + (a.km || 0), 0);
    const carreras = semana.filter((a) => a.tipo === 'carrera').length;
    const gym = semana.filter((a) => a.tipo === 'gimnasio').length;
    const resumen = [carreras ? carreras + (carreras === 1 ? ' carrera' : ' carreras') + ' (' + String(Math.round(kmSemana * 10) / 10).replace('.', ',') + ' km)' : '',
      gym ? gym + ' de gym' : ''].filter(Boolean).join(' y ') || 'Nada todavía';
    return '<div class="tarjeta amigo">' +
      '<div class="amigo-cabecera"><span class="amigo-inicial" aria-hidden="true">' + escapar(amigo.nombre.charAt(0).toUpperCase()) + '</span>' +
        '<div><h2>' + escapar(amigo.nombre) + '</h2><div class="nota">Esta semana: ' + escapar(resumen) + '</div></div></div>' +
      (acts.length
        ? '<ul class="amigo-lista">' + acts.slice(0, 12).map((a) =>
            '<li><span class="amigo-tipo ' + (a.tipo === 'carrera' ? 'carrera' : 'gym') + '">' + (a.tipo === 'carrera' ? 'Carrera' : 'Gym') + '</span>' +
            '<div><b>' + escapar(diaCortoAmigo(a.fecha)) + (a.hora ? ' · ' + escapar(a.hora) : '') + '</b><span>' + escapar(lineaEntrenoAmigo(a)) + '</span>' +
            htmlBotonesReaccion(clave, a) + '</div></li>').join('') + '</ul>'
        : '<p class="nota">Cuando entrene, lo verás aquí.</p>') +
      '</div>';
  }).join('') +
  htmlLoTuyo() +
  '<p class="nota amigos-pie">Solo ves lo que cada uno ha elegido compartir.</p>';
  activarLoTuyo(caja);
  caja.querySelectorAll('[data-reaccion]').forEach((b) => b.addEventListener('click', () => reaccionar(b)));
  marcarPestanaAmigos(true);
}

// ------------------------------------------------------------
// REACCIONES
// ------------------------------------------------------------
function htmlBotonesReaccion(amigo, a) {
  const id = idActividad(a);
  const mia = (reaccionesDadas()[amigo] || {})[id];
  const actual = mia && (mia.r || mia);
  return '<div class="reacciones" role="group" aria-label="Reaccionar a este entreno">' + REACCIONES.map((r) =>
    '<button class="reaccion' + (actual === r.clave ? ' elegida' : '') + '" data-reaccion="' + r.clave + '" data-amigo="' + escapar(amigo) +
    '" data-act="' + escapar(id) + '" aria-pressed="' + (actual === r.clave) + '" aria-label="' + escapar(r.texto) + '" title="' + escapar(r.texto) + '">' +
    r.emoji + '</button>').join('') + '</div>';
}

async function reaccionar(boton) {
  const amigo = boton.dataset.amigo, id = boton.dataset.act, clave = boton.dataset.reaccion;
  datosRobot.reacciones = datosRobot.reacciones || { dadas: {} };
  const dadas = datosRobot.reacciones.dadas = datosRobot.reacciones.dadas || {};
  const antes = JSON.parse(JSON.stringify(dadas));
  dadas[amigo] = dadas[amigo] || {};
  const quitar = (dadas[amigo][id] || {}).r === clave;
  if (quitar) delete dadas[amigo][id];
  else dadas[amigo][id] = { r: clave, cuando: new Date().toISOString() };
  pintarAmigos();
  try {
    await guardarReaccion(amigo, id, quitar ? null : dadas[amigo][id]);
    if (!quitar) tostada(emojiDe(clave) + ' Se lo hacemos llegar en la próxima actualización.');
  } catch (e) {
    datosRobot.reacciones.dadas = antes;
    pintarAmigos();
    tostada('No se ha guardado la reacción: ' + e.message);
  }
}

// En tu caja; si a la vez se guardaba otra cosa, se vuelve a leer y se intenta otra vez
async function guardarReaccion(amigo, id, valor) {
  const ruta = 'usuarios/' + usuarioRobot() + '/reacciones.json';
  for (let intento = 0; intento < 3; intento++) {
    const leido = (await leerSiHay(ruta)) || { datos: { _que_es: 'Las reacciones que das a los entrenos de tus amigos. El robot se las lleva a ellos (robot/amigos.py).', dadas: {} }, sha: undefined };
    const datos = leido.datos;
    datos.dadas = datos.dadas || {};
    datos.dadas[amigo] = datos.dadas[amigo] || {};
    if (valor) datos.dadas[amigo][id] = valor; else delete datos.dadas[amigo][id];
    // Solo se guardan las de los últimos 60 días
    const corte = fechaISO(new Date(Date.now() - 60 * 864e5));
    Object.values(datos.dadas).forEach((m) => Object.keys(m).forEach((k) => { if (k.slice(0, 10) < corte) delete m[k]; }));
    try {
      await guardarArchivo(ruta, datos, leido.sha, 'Amigos: reacción');
      return;
    } catch (e) {
      if (intento === 2 || (e.estado && ![409, 422].includes(e.estado))) throw e;
      await new Promise((listo) => setTimeout(listo, 700));
    }
  }
}

// Las que te dan a ti
function htmlReaccionesRecibidas() {
  const lista = reaccionesRecibidas();
  if (!lista.length) return '';
  return '<div class="tarjeta reacciones-recibidas"><h2>Reacciones a tus entrenos</h2><ul class="amigo-lista">' +
    lista.slice(0, 8).map((a) =>
      '<li><span class="amigo-tipo ' + (a.tipo === 'carrera' ? 'carrera' : 'gym') + '">' + (a.tipo === 'carrera' ? 'Carrera' : 'Gym') + '</span>' +
      '<div><b>' + escapar(diaCortoAmigo(a.fecha)) + (a.hora ? ' · ' + escapar(a.hora) : '') + '</b><span>' + escapar(lineaEntrenoAmigo(a)) + '</span>' +
      '<span class="quien-reacciona">' + (a.de || []).map((d) => emojiDe(d.r) + ' ' + escapar(d.nombre)).join(' · ') + '</span></div></li>').join('') +
    '</ul></div>';
}

// Punto en la pestaña si te han llegado reacciones nuevas
function marcarPestanaAmigos(visto) {
  const boton = document.querySelector('.barra button[data-ir="amigos"]');
  if (!boton) return;
  const total = reaccionesRecibidas().reduce((t, a) => t + (a.de || []).length, 0);
  const firma = reaccionesRecibidas().map((a) => a.id + ':' + (a.de || []).map((d) => d.quien + d.r).join(',')).join('|');
  if (visto) libreta.escribir('reacciones-vistas', firma);
  boton.classList.toggle('con-aviso', total > 0 && libreta.leer('reacciones-vistas') !== firma &&
    !$('pantalla-amigos').classList.contains('activa'));
}

// «Lo que compartes tú»: el resumen aquí; el interruptor está en Ajustes → Amigos
function htmlLoTuyo() {
  const conf = datosRobot && datosRobot.perfil && datosRobot.perfil.amigos;
  const amigos = (datosRobot && datosRobot.amigos && datosRobot.amigos.amigos) || {};
  const con = (conf && conf.comparto_con) || [];
  const nombres = con.map((c) => (amigos[c] && amigos[c].nombre) || (c.charAt(0).toUpperCase() + c.slice(1))).join(', ');
  const texto = con.length
    ? 'Compartes tus carreras y tu gym con ' + nombres + '. Nada de tu dieta ni de tu calendario.'
    : 'Ahora no compartes tus entrenos con nadie.';
  return '<div class="tarjeta lo-tuyo"><h2>Lo que compartes tú</h2><p class="nota">' + escapar(texto) + '</p>' +
    (conf ? '<button class="secundario" data-ir-ajustes>Cambiarlo en Ajustes</button>' : '') + '</div>';
}

function activarLoTuyo(caja) {
  const b = caja.querySelector('[data-ir-ajustes]');
  if (b) b.addEventListener('click', () => irA('ajustes'));
}

function diaCortoAmigo(iso) {
  const d = new Date(iso + 'T12:00:00');
  const hoy = fechaISO(new Date());
  const ayer = new Date(); ayer.setDate(ayer.getDate() - 1);
  if (iso === hoy) return 'Hoy';
  if (iso === fechaISO(ayer)) return 'Ayer';
  const texto = d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
