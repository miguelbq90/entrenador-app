// =============================================================
//  PARA NO PERDER PROGRESO
//  Cuando un entreno del plan se cae (tu turno, un día con el bebé,
//  salir de noche o una sesión pospuesta), el robot busca un hueco
//  y lo PROPONE. Aquí se enseñan sus propuestas y tú decides:
//  «Aceptar» o «No, gracias». Tu decisión se guarda en la caja
//  (usuarios/<tú>/ajustes.json) y el robot recoloca la sesión.
//  Nada cambia en tu plan sin tu toque. Y si te equivocas, en Ajustes
//  → «Entrenos recolocados» puedes deshacer la decisión.
// =============================================================

const DIAS_LARGOS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

// '2026-12-19' → 'sábado 19'
function nombreDeDia(iso) {
  const d = new Date(iso + 'T12:00:00');
  return DIAS_LARGOS[d.getDay()] + ' ' + d.getDate();
}

// Las decisiones que acabas de tomar, hasta que el robot rehaga el resumen
const decididasAhora = new Set();

// Las propuestas que siguen esperando tu decisión (de hoy en adelante)
function propuestasPendientes() {
  const d = datosRobot && datosRobot.dias;
  const hoyIso = fechaISO(new Date());
  return ((d && d.propuestas) || []).filter((p) => !decididasAhora.has(p.id) && p.a > hoyIso);
}

// Lo que se cae sin hueco posible (solo tirada y calidad: un rodaje suave que se cae no merece aviso)
function sinHueco() {
  const d = datosRobot && datosRobot.dias;
  const hoyIso = fechaISO(new Date());
  return ((d && d.sin_hueco) || []).filter((p) => p.desde >= hoyIso && (p.tipo === 'tirada' || p.tipo === 'calidad'));
}

// Una propuesta, con sus dos botones
function htmlPropuesta(p) {
  return '<div class="propuesta">' +
    '<div class="propuesta-que"><span class="propuesta-nombre">' + escapar(p.nombre) + '</span> · ' + escapar(p.detalle) + '</div>' +
    '<div class="propuesta-texto">' + escapar(p.texto) + '</div>' +
    '<div class="propuesta-camino"><span class="tachado">' + escapar(nombreDeDia(p.desde)) + '</span> → <b>' +
      escapar(nombreDeDia(p.a)) + ' · ' + escapar(p.hora) + '</b></div>' +
    '<div class="botones-propuesta">' +
      '<button data-propuesta="' + escapar(p.id) + '" data-decision="aceptada">Aceptar</button>' +
      '<button class="secundario" data-propuesta="' + escapar(p.id) + '" data-decision="rechazada">No, gracias</button>' +
    '</div></div>';
}

// ------------------------------------------------------------
// ALERTA: tu calendario ha cambiado y tu entrenador quiere mover algo.
// Sale en rojo, con un cuadro que hay que atender. Cada alerta trae varias
// opciones de día («Otra opción»); si ninguna encaja, eliges tú el día
// hablando con tu entrenador, o dejas ese entreno.
// ------------------------------------------------------------
const opcionVista = {};          // id → qué opción se está enseñando
const alertasAvisadas = new Set(); // las alertas que ya han abierto el cuadro desde que abriste la app

function alertasPendientes() {
  const d = datosRobot && datosRobot.dias;
  const hoyIso = fechaISO(new Date());
  const con = propuestasPendientes().filter((p) => p.alerta);
  const sin = ((d && d.sin_hueco) || []).filter((p) => p.alerta && p.desde >= hoyIso && !decididasAhora.has(p.id));
  return { con, sin };
}

function opcionesDe(p) {
  return p.opciones && p.opciones.length ? p.opciones : [{ a: p.a, hora: p.hora, minutos: p.minutos }];
}

function opcionActual(p) {
  const ops = opcionesDe(p);
  return ops[(opcionVista[p.id] || 0) % ops.length];
}

function htmlAlerta(p, sinHueco) {
  const id = escapar(p.id);
  const que = '<div class="propuesta-que"><span class="propuesta-nombre">' + escapar(p.nombre) + '</span> · ' + escapar(p.detalle) + '</div>';
  const porque = '<div class="propuesta-texto">Por qué: ' + escapar(p.por_que) + '.</div>';
  if (sinHueco) {
    return '<div class="propuesta alerta-item">' + que + porque +
      '<div class="propuesta-texto">No hay ningún día que cumpla tus reglas esta semana ni la siguiente.</div>' +
      '<div class="botones-propuesta">' +
        '<button data-elijo="' + id + '">Elijo yo el día</button>' +
        '<button class="secundario" data-propuesta="' + id + '" data-decision="rechazada">Olvidar este entreno</button>' +
      '</div></div>';
  }
  const ops = opcionesDe(p), o = opcionActual(p);
  const n = (opcionVista[p.id] || 0) % ops.length;
  return '<div class="propuesta alerta-item">' + que + porque +
    '<div class="propuesta-camino"><span class="tachado">' + escapar(nombreDeDia(p.desde)) + '</span> → <b>' +
      escapar(nombreDeDia(o.a)) + ' · ' + escapar(o.hora) + '</b>' +
      (ops.length > 1 ? ' <span class="opcion-n">(opción ' + (n + 1) + ' de ' + ops.length + ')</span>' : '') + '</div>' +
    '<div class="botones-propuesta">' +
      '<button data-propuesta="' + id + '" data-decision="aceptada">Aceptar</button>' +
      (ops.length > 1 ? '<button class="secundario" data-otra="' + id + '">Otra opción</button>' : '<button class="secundario" data-elijo="' + id + '">Elijo yo el día</button>') +
      (ops.length > 1 ? '<button class="secundario" data-elijo="' + id + '">Elijo yo el día</button>' : '') +
      '<button class="secundario" data-propuesta="' + id + '" data-decision="rechazada">Olvidar este entreno</button>' +
    '</div></div>';
}

function htmlAlertas() {
  const { con, sin } = alertasPendientes();
  return con.map((p) => htmlAlerta(p, false)).join('') + sin.map((p) => htmlAlerta(p, true)).join('');
}

function conectarAlertas(caja) {
  conectarBotones(caja);
  caja.querySelectorAll('[data-otra]').forEach((b) => b.addEventListener('click', () => {
    opcionVista[b.dataset.otra] = (opcionVista[b.dataset.otra] || 0) + 1;
    pintarPropuestas();
    pintarCuadroAlerta();
  }));
  caja.querySelectorAll('[data-elijo]').forEach((b) => b.addEventListener('click', () => elegirYoElDia(b.dataset.elijo)));
}

// «Elijo yo el día»: se lo dices a tu entrenador, que comprueba tus reglas; si no es viable, te lo explica
function elegirYoElDia(id) {
  const d = datosRobot && datosRobot.dias;
  const p = [].concat((d && d.propuestas) || [], (d && d.sin_hueco) || []).find((x) => x.id === id);
  if (!p) return;
  $('velo-alerta').classList.remove('visible');
  irA('entrenador');
  const caja = $('charla-texto');
  caja.value = 'Lo del ' + p.nombre.toLowerCase() + ' del ' + nombreDeDia(p.desde) + ' no me encaja. Me viene mejor el ';
  caja.dispatchEvent(new Event('input', { bubbles: true }));
  caja.focus();
  caja.setSelectionRange(caja.value.length, caja.value.length);
}

// El cuadro rojo: sale una vez por alerta nueva desde que abres la app
function pintarCuadroAlerta() {
  const { con, sin } = alertasPendientes();
  if (!con.length && !sin.length) { $('velo-alerta').classList.remove('visible'); return; }
  $('alerta-lista').innerHTML = htmlAlertas();
  conectarAlertas($('alerta-lista'));
}

function abrirCuadroAlerta() {
  if ($('velo-novedades').classList.contains('visible')) return;   // primero las novedades; luego, la alerta
  const { con, sin } = alertasPendientes();
  const nuevas = con.concat(sin).filter((p) => !alertasAvisadas.has(p.id));
  if (!nuevas.length) return;
  nuevas.forEach((p) => alertasAvisadas.add(p.id));
  pintarCuadroAlerta();
  $('velo-alerta').classList.add('visible');
}

// La tarjeta de Hoy: «Para no perder progreso»
function pintarPropuestas() {
  const caja = $('hoy-propuestas');
  const { con: alertas, sin: alertasSin } = alertasPendientes();
  const lista = propuestasPendientes().filter((p) => !p.alerta);
  const sin = sinHueco().filter((p) => !p.alerta);
  if (!conectado() || (!lista.length && !sin.length && !alertas.length && !alertasSin.length)) { caja.innerHTML = ''; return; }
  caja.innerHTML =
    (alertas.length || alertasSin.length
      ? '<div class="tarjeta tarjeta-alerta" role="alert"><div class="alerta-titulo">¡Alerta! Tu calendario ha cambiado</div>' +
        '<div class="propuesta-texto">Tu entrenador necesita mover algo y tienes que decidirlo.</div>' + htmlAlertas() + '</div>'
      : '') +
    (lista.length || sin.length
      ? '<div class="tarjeta tarjeta-propuestas">' +
        '<div class="propuestas-titulo">Para no perder progreso</div>' +
        lista.map(htmlPropuesta).join('') +
        sin.map((p) => '<div class="propuesta sin-hueco"><div class="propuesta-que"><span class="propuesta-nombre">' +
          escapar(p.nombre) + '</span> · ' + escapar(p.detalle) + '</div><div class="propuesta-texto">' + escapar(p.texto) + '</div></div>').join('') +
        '</div>'
      : '');
  conectarAlertas(caja);
  abrirCuadroAlerta();
}

function conectarBotones(caja) {
  caja.querySelectorAll('[data-propuesta]').forEach((b) =>
    b.addEventListener('click', () => decidir(b.dataset.propuesta, b.dataset.decision)));
}

// Guarda tu decisión en la caja. Si aceptas, el robot recoloca ya la sesión.
async function decidir(id, decision) {
  const d0 = datosRobot.dias || {};
  const p = [].concat(d0.propuestas || [], d0.sin_hueco || []).find((x) => x.id === id);
  if (!p) return;
  const o = p.alerta && p.a ? opcionActual(p) : p;   // la opción que estás viendo
  document.querySelectorAll('[data-propuesta]').forEach((b) => { b.disabled = true; });
  const ruta = 'usuarios/' + usuarioRobot() + '/ajustes.json';
  try {
    for (let intento = 0; intento < 2; intento++) {
      // ajustes.json no existe hasta tu primera decisión
      const { datos, sha } = await leerArchivo(ruta).catch(() => ({ datos: null, sha: undefined }));
      const ajustes = datos || { _que_es: 'Lo escribe la app: los entrenos que has decidido recolocar (o no). El robot lo lee al preparar tus días.', movidas: [] };
      ajustes.movidas = (ajustes.movidas || []).filter((m) => m.id !== id);
      ajustes.movidas.push({ id: p.id, desde: p.desde, clave: p.clave, nombre: p.nombre, detalle: p.detalle,
                             a: o.a || null, hora: o.hora || null, minutos: o.minutos || p.minutos, estado: decision, decidido: new Date().toISOString() });
      try {
        await guardarArchivo(ruta, ajustes, sha, 'Ajustes: ' + p.id + ' → ' + (decision === 'aceptada' ? o.a : 'no'));
        break;
      } catch (e) {
        if (intento === 1) throw e;
      }
    }
  } catch (e) {
    alert('No se pudo guardar tu decisión: ' + e.message);
    pintarPropuestas();
    return;
  }
  decididasAhora.add(id);
  pintarPropuestas();
  pintarCuadroAlerta();
  if ($('velo-dia').classList.contains('visible')) cerrarDia();
  if (decision === 'aceptada') {
    irA('hoy');
    actualizarAhora(); // el robot la coloca en su nuevo día (menos de un minuto)
  }
}

// ------------------------------------------------------------
// DESHACER UNA DECISIÓN (en Ajustes → «Entrenos recolocados»)
// Quita tu decisión de ajustes.json: la sesión vuelve a su día y,
// si sigue sin poder hacerse, el robot te la vuelve a proponer.
// ------------------------------------------------------------
function decisionesVigentes() {
  const hoyIso = fechaISO(new Date());
  const movidas = (datosRobot && datosRobot.ajustes && datosRobot.ajustes.movidas) || [];
  // Lo ya apuntado (hecho, fallo…) no se puede deshacer: ya pasó
  const apuntada = (m) => !!entradaDe((datosRobot && datosRobot.diario) || [], m.a, m.clave);
  return movidas.filter((m) => (m.estado === 'aceptada' ? m.a >= hoyIso && !apuntada(m) : m.desde >= hoyIso))
    .sort((x, y) => (x.desde < y.desde ? -1 : 1));
}

function pintarRecolocadas() {
  const lista = decisionesVigentes();
  $('tarjeta-recolocadas').classList.toggle('oculto', !lista.length);
  $('lista-recolocadas').innerHTML = lista.map((m) =>
    '<div class="propuesta">' +
      '<div class="propuesta-que"><span class="propuesta-nombre">' + escapar(m.nombre) + '</span> · ' + escapar(m.detalle) + '</div>' +
      (m.estado === 'aceptada'
        ? '<div class="propuesta-camino"><span class="tachado">' + escapar(nombreDeDia(m.desde)) + '</span> → <b>' +
            escapar(nombreDeDia(m.a)) + ' · ' + escapar(m.hora) + '</b></div>'
        : '<div class="propuesta-texto">La del ' + escapar(nombreDeDia(m.desde)) + ': dijiste «No, gracias».</div>') +
      '<button class="secundario" data-deshacer="' + escapar(m.id) + '">Deshacer</button>' +
    '</div>').join('');
  $('lista-recolocadas').querySelectorAll('[data-deshacer]').forEach((b) =>
    b.addEventListener('click', () => deshacerDecision(b.dataset.deshacer)));
}

async function deshacerDecision(id) {
  if (!confirm('¿Deshacer esta decisión? La sesión vuelve a su día y, si sigue sin poder hacerse, el robot te propondrá otro hueco.')) return;
  document.querySelectorAll('[data-deshacer]').forEach((b) => { b.disabled = true; });
  const ruta = 'usuarios/' + usuarioRobot() + '/ajustes.json';
  try {
    for (let intento = 0; intento < 2; intento++) {
      const { datos, sha } = await leerArchivo(ruta);
      datos.movidas = (datos.movidas || []).filter((m) => m.id !== id);
      try {
        await guardarArchivo(ruta, datos, sha, 'Ajustes: deshacer ' + id);
        datosRobot.ajustes = datos;
        break;
      } catch (e) {
        if (intento === 1) throw e;
      }
    }
  } catch (e) {
    alert('No se pudo deshacer: ' + e.message);
    pintarRecolocadas();
    return;
  }
  decididasAhora.delete(id);
  irA('hoy');
  actualizarAhora(); // el robot devuelve la sesión a su día y vuelve a buscarle hueco
}
