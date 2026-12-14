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

// La tarjeta de Hoy: «Para no perder progreso»
function pintarPropuestas() {
  const caja = $('hoy-propuestas');
  const lista = propuestasPendientes();
  const sin = sinHueco();
  if (!conectado() || (!lista.length && !sin.length)) { caja.innerHTML = ''; return; }
  caja.innerHTML = '<div class="tarjeta tarjeta-propuestas">' +
    '<div class="propuestas-titulo">Para no perder progreso</div>' +
    lista.map(htmlPropuesta).join('') +
    sin.map((p) => '<div class="propuesta sin-hueco"><div class="propuesta-que"><span class="propuesta-nombre">' +
      escapar(p.nombre) + '</span> · ' + escapar(p.detalle) + '</div><div class="propuesta-texto">' + escapar(p.texto) + '</div></div>').join('') +
    '</div>';
  conectarBotones(caja);
}

function conectarBotones(caja) {
  caja.querySelectorAll('[data-propuesta]').forEach((b) =>
    b.addEventListener('click', () => decidir(b.dataset.propuesta, b.dataset.decision)));
}

// Guarda tu decisión en la caja. Si aceptas, el robot recoloca ya la sesión.
async function decidir(id, decision) {
  const p = ((datosRobot.dias && datosRobot.dias.propuestas) || []).find((x) => x.id === id);
  if (!p) return;
  document.querySelectorAll('[data-propuesta]').forEach((b) => { b.disabled = true; });
  const ruta = 'usuarios/' + usuarioRobot() + '/ajustes.json';
  try {
    for (let intento = 0; intento < 2; intento++) {
      // ajustes.json no existe hasta tu primera decisión
      const { datos, sha } = await leerArchivo(ruta).catch(() => ({ datos: null, sha: undefined }));
      const ajustes = datos || { _que_es: 'Lo escribe la app: los entrenos que has decidido recolocar (o no). El robot lo lee al preparar tus días.', movidas: [] };
      ajustes.movidas = (ajustes.movidas || []).filter((m) => m.id !== id);
      ajustes.movidas.push({ id: p.id, desde: p.desde, clave: p.clave, nombre: p.nombre, detalle: p.detalle,
                             a: p.a, hora: p.hora, minutos: p.minutos, estado: decision, decidido: new Date().toISOString() });
      try {
        await guardarArchivo(ruta, ajustes, sha, 'Ajustes: ' + p.id + ' → ' + (decision === 'aceptada' ? p.a : 'no'));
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
