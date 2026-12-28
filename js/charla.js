// =============================================================
//  TU ENTRENADOR (la pestaña «Entrenador»)
//  Hablas con tu entrenador como en un chat. Tu mensaje se guarda en
//  tu caja (usuarios/<tú>/charla.json) y la app despierta al robot
//  (charla.yml). El robot le pide la respuesta a Claude con tus datos
//  y la deja en el mismo archivo; la app la enseña en cuanto llega
//  (suele tardar alrededor de un minuto).
//  Si hace falta cambiar el plan, aquí mismo sale una propuesta con
//  «Aplicar»: nada cambia hasta que la pulsas.
// =============================================================

const TAREA_CHARLA = '/actions/workflows/charla.yml';
const SUGERENCIAS = [
  'Las series de hoy me sobraron',
  'Hoy no he llegado',
  'Esta semana voy justo de tiempo',
  'Me molesta algo al correr'
];
const ESPERA_MAX = 5 * 60 * 1000;
let charlaEsperando = new Set();   // ids de tus mensajes que esperan respuesta
let charlaVigilando = false;
let charlaSinRespuesta = false;    // pasó el tiempo y no llegó: se ofrece pedirla otra vez
let charlaFallosViejos = new Set(); // al reintentar, los «no he podido» de antes ya no cuentan como respuesta

function datosCharla() { return (datosRobot && datosRobot.charla) || { mensajes: [] }; }
function mensajesCharla() { return datosCharla().mensajes || []; }

// Lo que aún no tiene respuesta (las respuestas fallidas no cuentan: se puede reintentar)
function sinContestar(mensajes) {
  const hechos = new Set();
  mensajes.forEach((m) => { if (m.de === 'entrenador' && !m.fallo) (m.responde_a || []).forEach((id) => hechos.add(id)); });
  return mensajes.filter((m) => m.de === 'yo' && m.id && !hechos.has(m.id) && !m._error);
}
// ¿Ya ha dicho algo (aunque sea que no ha podido) sobre este mensaje?
function yaRespondido(mensajes, id) {
  return mensajes.some((m) => m.de === 'entrenador' && (m.responde_a || []).includes(id));
}

function topeCharla() {
  const t = datosCharla().tope;
  if (!t || t.mes !== fechaISO(new Date()).slice(0, 7) || !t.tope_usd) return null;
  return { usado: t.usado_usd || 0, tope: t.tope_usd };
}

// Texto de Claude → HTML seguro (saltos de línea y **negrita**, nada más)
function textoCharla(t) {
  return escapar(t || '').replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
}

function horaCharla(iso) {
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}
function diaCharla(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const hoy = fechaISO(new Date()), dia = fechaISO(d);
  const ayer = new Date(); ayer.setDate(ayer.getDate() - 1);
  if (dia === hoy) return 'Hoy';
  if (dia === fechaISO(ayer)) return 'Ayer';
  const t = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

// ------------------------------------------------------------
// PINTAR
// ------------------------------------------------------------
function buscarPropuesta(id) {
  const e = datosEntrenador();
  if (e.propuesta && e.propuesta.id === id) return e.propuesta;
  return (e.historial || []).find((p) => p.id === id) || null;
}

function htmlPropuestaCharla(m) {
  const p = buscarPropuesta(m.propuesta);
  if (!p || m.sin_cambios) return '';
  const cambios = htmlCambiosPropuesta(p);
  if (p.estado === 'pendiente') {
    return '<div class="charla-propuesta">' + cambios +
      '<div class="entrenador-botones"><button data-aplicar="' + escapar(p.id) + '">Aplicar cambios</button>' +
      '<button class="secundario" data-descartar="' + escapar(p.id) + '">Ahora no</button></div>' +
      '<p class="nota">Si los aplicas, cambian tu plan y lo que te llega al reloj.</p></div>';
  }
  const estado = { aplicada: 'Aplicado', descartada: 'Lo dejaste como estaba', sustituida: 'Hubo otra propuesta más nueva' }[p.estado] || '';
  return '<div class="charla-propuesta hecha">' + (estado ? '<div class="charla-estado ' + escapar(p.estado) + '">' + escapar(estado) + '</div>' : '') +
    (p.estado === 'aplicada' && cambios ? '<details class="tecnica"><summary>Lo que cambió</summary>' + cambios + '</details>' : '') + '</div>';
}

function htmlMensajeCharla(m, ultimoFallo, siguiente) {
  const yo = m.de === 'yo';
  let clases = 'burbuja ' + (yo ? 'de-yo' : 'de-entrenador');
  if (m.fallo) clases += ' fallo';
  if (m.aviso === 'tope') clases += ' aviso';
  // La hora, solo en el último de varios seguidos del mismo y del mismo minuto
  let pie = siguiente && siguiente.de === m.de && horaCharla(siguiente.cuando) === horaCharla(m.cuando) ? '' : horaCharla(m.cuando);
  if (yo && m._enviando) pie = 'Enviando…';
  if (yo && m._error) pie = 'No se ha enviado';
  let extra = '';
  if (yo && m._error) extra = '<button class="enlace charla-reintentar" data-reenviar="' + escapar(m.id) + '">Volver a enviar</button>';
  if (m.fallo && m.id === ultimoFallo) extra = '<button class="enlace charla-reintentar" data-repedir="1">Volver a intentarlo</button>';
  const propuesta = m.propuesta ? htmlPropuestaCharla(m) : '';
  return '<div class="charla-fila ' + (yo ? 'yo' : 'entrenador') + (propuesta ? ' con-propuesta' : '') + '"><div class="' + clases + '">' + textoCharla(m.texto) +
    propuesta + '</div>' + (pie ? '<div class="charla-pie">' + escapar(pie) + '</div>' : '') + extra + '</div>';
}

function htmlBienvenidaCharla() {
  const nombre = (datosRobot.perfil && datosRobot.perfil.nombre) || libreta.leer('nombre') || '';
  return '<div class="charla-fila entrenador"><div class="burbuja de-entrenador">' +
    'Hola' + (nombre ? ', ' + escapar(nombre) : '') + '. Cuéntame lo que quieras de tus entrenos: cómo te has sentido, si algo te molesta o si necesitas cambiar un día. ' +
    'Si hace falta tocar el plan, te lo propongo aquí y tú decides.</div></div>' +
    '<div class="charla-sugerencias" aria-label="Ideas para empezar">' +
    SUGERENCIAS.map((s) => '<button class="secundario" data-sugerencia="' + escapar(s) + '">' + escapar(s) + '</button>').join('') + '</div>';
}

function pintarCharla() {
  const hilo = $('charla-hilo');
  const escribir = $('charla-escribir');
  if (!hilo) return;
  if (!datosRobot || !datosRobot.plan) {
    hilo.innerHTML = '<div class="tarjeta tarjeta-vacia"><p>' + (conectado() ? 'Leyendo tu libreta…' : 'Conecta la app con tu robot en Ajustes para hablar con tu entrenador.') + '</p></div>';
    escribir.classList.add('oculto');
    return;
  }
  if (!robotPiensa()) {
    hilo.innerHTML = '<div class="tarjeta tarjeta-vacia"><p>Tu entrenador se enciende cuando el robot tenga la llave de la API de Claude.</p></div>';
    escribir.classList.add('oculto');
    return;
  }
  escribir.classList.remove('oculto');
  // Un «no he podido» que luego sí se contestó ya no hace falta enseñarlo
  const contestados = new Set();
  mensajesCharla().forEach((m) => { if (m.de === 'entrenador' && !m.fallo) (m.responde_a || []).forEach((id) => contestados.add(id)); });
  const mensajes = mensajesCharla().filter((m) => !(m.fallo && (m.responde_a || []).length && m.responde_a.every((id) => contestados.has(id))));
  const fallos = mensajes.filter((m) => m.fallo);
  const ultimoFallo = fallos.length && sinContestar(mensajes).length ? fallos[fallos.length - 1].id : null;
  let html = mensajes.length ? '' : htmlBienvenidaCharla();
  let diaAnterior = '';
  mensajes.forEach((m, i) => {
    const dia = diaCharla(m.cuando);
    if (dia && dia !== diaAnterior) { html += '<div class="charla-dia">' + escapar(dia) + '</div>'; diaAnterior = dia; }
    html += htmlMensajeCharla(m, ultimoFallo, mensajes[i + 1]);
  });
  const faltan = sinContestar(mensajes).filter((m) => !m._enviando);
  if (faltan.length && !ultimoFallo) {
    if (charlaVigilando) {
      html += '<div class="charla-fila entrenador"><div class="burbuja de-entrenador escribiendo" role="status" aria-label="Tu entrenador está escribiendo">' +
        '<span></span><span></span><span></span></div><div class="charla-pie">Suele tardar alrededor de un minuto</div></div>';
    } else {
      html += '<div class="charla-espera"><p class="nota">' + (charlaSinRespuesta ? 'Está tardando más de lo normal.' : 'Aún no te ha contestado.') + '</p>' +
        '<button class="secundario" data-repedir="1">Pedirle que conteste</button></div>';
    }
  }
  hilo.innerHTML = html;

  // El tope del mes
  const t = topeCharla();
  const lleno = t && t.usado >= t.tope;
  $('charla-tope').textContent = lleno ? 'Este mes ya se ha llegado al tope de gasto de la IA. El día 1 seguís.'
    : (t && t.usado >= t.tope * 0.8 ? 'Te quedan pocos mensajes este mes.' : '');
  $('charla-tope').classList.toggle('oculto', !$('charla-tope').textContent);
  $('charla-texto').disabled = !!lleno;
  actualizarBotonEnviar();

  hilo.querySelectorAll('[data-sugerencia]').forEach((b) => b.addEventListener('click', () => {
    const caja = $('charla-texto');
    caja.value = b.dataset.sugerencia + '. ';
    ajustarAltoCharla(); actualizarBotonEnviar();
    caja.focus();
  }));
  hilo.querySelectorAll('[data-aplicar]').forEach((b) => b.addEventListener('click', (ev) => aplicarPropuesta(ev.currentTarget)));
  hilo.querySelectorAll('[data-descartar]').forEach((b) => b.addEventListener('click', (ev) => descartarPropuesta(ev.currentTarget)));
  hilo.querySelectorAll('[data-reenviar]').forEach((b) => b.addEventListener('click', () => reenviarCharla(b.dataset.reenviar)));
  hilo.querySelectorAll('[data-repedir]').forEach((b) => b.addEventListener('click', (ev) => repedirCharla(ev.currentTarget)));

  // Visto: quita el punto de la pestaña
  const ultimo = mensajesCharla()[mensajesCharla().length - 1];
  if (ultimo && $('pantalla-entrenador').classList.contains('activa')) libreta.escribir('charla-vista', ultimo.id);
  marcarPestanaCharla();
}

function bajarAlFinal() {
  requestAnimationFrame(() => window.scrollTo(0, document.documentElement.scrollHeight));
}

// El puntito naranja en la pestaña cuando tu entrenador te ha contestado y no lo has visto
function marcarPestanaCharla() {
  const boton = document.querySelector('.barra button[data-ir="entrenador"]');
  if (!boton) return;
  const mensajes = mensajesCharla();
  const ultimo = mensajes[mensajes.length - 1];
  const nuevo = !!(ultimo && ultimo.de === 'entrenador' && libreta.leer('charla-vista') !== ultimo.id &&
    !$('pantalla-entrenador').classList.contains('activa'));
  boton.classList.toggle('con-aviso', nuevo);
}

// ------------------------------------------------------------
// ESCRIBIR Y ENVIAR
// ------------------------------------------------------------
function ajustarAltoCharla() {
  const caja = $('charla-texto');
  caja.style.height = 'auto';
  caja.style.height = Math.min(caja.scrollHeight, 140) + 'px';
}
function actualizarBotonEnviar() {
  $('charla-enviar').disabled = $('charla-texto').disabled || !$('charla-texto').value.trim();
}

async function guardarMensajeCharla(msg) {
  const ruta = 'usuarios/' + usuarioRobot() + '/charla.json';
  for (let intento = 0; intento < 3; intento++) {
    const leido = (await leerSiHay(ruta)) || { datos: { _que_es: 'Tu charla con tu entrenador (la pestaña «Entrenador»). Vive solo en tu caja.', mensajes: [] }, sha: undefined };
    const datos = leido.datos;
    datos.mensajes = datos.mensajes || [];
    if (!datos.mensajes.some((m) => m.id === msg.id)) datos.mensajes.push({ id: msg.id, de: 'yo', texto: msg.texto, cuando: msg.cuando });
    try {
      await guardarArchivo(ruta, datos, leido.sha, 'Charla: mensaje nuevo');
      return datos;
    } catch (e) {
      if (intento === 2 || (e.estado && ![409, 422].includes(e.estado))) throw e;
      await new Promise((listo) => setTimeout(listo, 800));
    }
  }
}

// Despierta al robot. No espera a la tarea: la respuesta se ve al llegar a charla.json.
async function despertarCharla() {
  const r = await conRed(apiCaja() + TAREA_CHARLA + '/dispatches', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + llaveRobot(), Accept: 'application/vnd.github+json' },
    body: JSON.stringify({ ref: 'main', inputs: { usuario: usuarioRobot() } }),
    cache: 'no-store'
  });
  if (r.status === 401) throw new Error('La llave no es válida o ha caducado. Crea otra y pégala en Ajustes.');
  if (r.status === 403 || r.status === 404) throw new Error('Tu caja aún no tiene la tarea de la charla, o la llave de la app no puede despertar al robot.');
  if (!r.ok) throw new Error('GitHub respondió con un error (' + r.status + ').');
}

async function enviarCharla(textoDado) {
  const caja = $('charla-texto');
  const texto = (textoDado || caja.value || '').trim().slice(0, 1000);
  if (!texto || caja.disabled) return;
  const msg = {
    id: new Date().toISOString() + '-' + Math.random().toString(36).slice(2, 6),
    de: 'yo', texto: texto, cuando: new Date().toISOString(), _enviando: true
  };
  datosRobot.charla = datosRobot.charla || { mensajes: [] };
  datosRobot.charla.mensajes = (datosRobot.charla.mensajes || []).concat([msg]);
  if (!textoDado) { caja.value = ''; ajustarAltoCharla(); }
  pintarCharla(); bajarAlFinal();
  await mandarMensaje(msg);
}

async function mandarMensaje(msg) {
  try {
    const datos = await guardarMensajeCharla(msg);
    // Lo que ha llegado mientras (del robot) más lo que aún se está enviando
    const locales = mensajesCharla().filter((m) => (m._enviando || m._error) && m.id !== msg.id);
    datosRobot.charla = Object.assign({}, datosRobot.charla, datos, { mensajes: datos.mensajes.concat(locales) });
  } catch (e) {
    msg._enviando = false; msg._error = true;
    pintarCharla();
    tostada('No se ha enviado: ' + e.message);
    return;
  }
  charlaEsperando.add(msg.id);
  charlaSinRespuesta = false;
  pintarCharla(); bajarAlFinal();
  try {
    await despertarCharla();
  } catch (e) {
    charlaEsperando.delete(msg.id);
    alert(e.message);
    pintarCharla();
    return;
  }
  vigilarCharla();
}

function reenviarCharla(id) {
  const msg = mensajesCharla().find((m) => m.id === id);
  if (!msg) return;
  msg._error = false; msg._enviando = true;
  pintarCharla();
  mandarMensaje(msg);
}

// Pedirle otra vez que conteste lo pendiente (tras un fallo o si tardó demasiado)
async function repedirCharla(boton) {
  if (boton) boton.disabled = true;
  sinContestar(mensajesCharla()).forEach((m) => charlaEsperando.add(m.id));
  // Tras un fallo, solo esperamos la respuesta nueva: el fallo viejo no cuenta
  mensajesCharla().filter((m) => m.fallo).forEach((m) => charlaFallosViejos.add(m.id));
  charlaSinRespuesta = false;
  try {
    await despertarCharla();
  } catch (e) {
    alert(e.message);
    if (boton) boton.disabled = false;
    return;
  }
  vigilarCharla();
  pintarCharla();
}

// Mira charla.json cada pocos segundos hasta que llega la respuesta
// El entrenador ha hecho un cambio (te ha puesto un entreno, ha corregido un turno): el robot rehace
// tus días en menos de un minuto. En cuanto están, Hoy y Semana se pintan solos, sin cerrar la app.
let esperandoDias = false;
async function esperarDiasNuevos(cuando) {
  if (esperandoDias) return;
  esperandoDias = true;
  const limite = Date.now() + 3 * 60 * 1000;
  try {
    while (Date.now() < limite) {
      await new Promise((listo) => setTimeout(listo, 5000));
      const dias = await leerSiHay('usuarios/' + usuarioRobot() + '/dias.json').catch(() => null);
      // «actualizado» solo lleva la hora y el minuto: se compara con el minuto de la respuesta
      if (dias && new Date(dias.datos.actualizado) >= new Date(String(cuando).slice(0, 16) + String(cuando).slice(-6))
          && JSON.stringify(dias.datos.dias) !== JSON.stringify((datosRobot.dias || {}).dias)) {
        await recargarRobot();
        tostada('Hecho: ya lo tienes en Hoy y en Semana.');
        return;
      }
    }
  } finally { esperandoDias = false; }
}

async function vigilarCharla() {
  if (charlaVigilando) return;
  charlaVigilando = true;
  pintarCharla();
  const limite = Date.now() + ESPERA_MAX;
  const ruta = 'usuarios/' + usuarioRobot() + '/charla.json';
  try {
    await new Promise((listo) => setTimeout(listo, 8000));
    while (charlaEsperando.size && Date.now() < limite) {
      let leido = null;
      try { leido = await leerSiHay(ruta); } catch (e) { leido = null; }
      if (leido) {
        const mensajes = leido.datos.mensajes || [];
        const respondidos = [...charlaEsperando].filter((id) => mensajes.some((m) =>
          m.de === 'entrenador' && (m.responde_a || []).includes(id) && !charlaFallosViejos.has(m.id)));
        if (respondidos.length) {
          respondidos.forEach((id) => charlaEsperando.delete(id));
          const hecho = mensajes.filter((m) => m.hecho && (m.responde_a || []).some((id) => respondidos.includes(id))).pop();
          if (hecho) esperarDiasNuevos(hecho.cuando);
          const locales = mensajesCharla().filter((m) => (m._enviando || m._error) && !mensajes.some((x) => x.id === m.id));
          datosRobot.charla = Object.assign({}, leido.datos, { mensajes: mensajes.concat(locales) });
          // Si trae una propuesta, hace falta tu entrenador.json al día
          if (mensajes.some((m) => m.propuesta && !buscarPropuesta(m.propuesta))) {
            const ent = await leerSiHay('usuarios/' + usuarioRobot() + '/entrenador.json').catch(() => null);
            if (ent) datosRobot.entrenador = ent.datos;
          }
          if ($('pantalla-entrenador').classList.contains('activa')) { pintarCharla(); bajarAlFinal(); }
          else { marcarPestanaCharla(); tostada('Tu entrenador te ha contestado.'); }
          if ($('pantalla-plan').classList.contains('activa')) pintarPlan();
          continue;
        }
      }
      await new Promise((listo) => setTimeout(listo, 2000));   // en cuanto llega, se ve (antes cada 4 s)
    }
    if (charlaEsperando.size) { charlaSinRespuesta = true; charlaEsperando.clear(); }
  } finally {
    charlaVigilando = false;
    charlaFallosViejos = new Set();
    if ($('pantalla-entrenador').classList.contains('activa')) pintarCharla();
  }
}

// ------------------------------------------------------------
// AL ENTRAR EN LA PESTAÑA
// ------------------------------------------------------------
function abrirCharla() {
  // Si escribiste hace poco y cerraste la app antes de la respuesta, se sigue esperando
  const recientes = sinContestar(mensajesCharla()).filter((m) => !m._enviando && Date.now() - new Date(m.cuando) < ESPERA_MAX);
  if (recientes.length && !charlaVigilando && !mensajesCharla().some((m) => m.fallo && (m.responde_a || []).some((id) => recientes.some((r) => r.id === id)))) {
    recientes.forEach((m) => charlaEsperando.add(m.id));
    vigilarCharla();
  }
  pintarCharla();
  bajarAlFinal();
}

(function prepararCharla() {
  const caja = document.getElementById('charla-texto');
  caja.addEventListener('input', () => { ajustarAltoCharla(); actualizarBotonEnviar(); });
  // Con el teclado fuera, la barra de abajo estorba: se esconde mientras escribes. Al salir
  // de la caja vuelve un poco después: si no, al tocar «Enviar» todo se movería bajo el dedo.
  caja.addEventListener('focus', () => { clearTimeout(prepararCharla.salir); document.body.classList.add('escribiendo'); bajarAlFinal(); });
  caja.addEventListener('blur', () => {
    prepararCharla.salir = setTimeout(() => { if (document.activeElement !== caja) document.body.classList.remove('escribiendo'); }, 250);
  });
  // En el ordenador, pulsar «Enviar» no quita el cursor de la caja
  document.getElementById('charla-enviar').addEventListener('mousedown', (ev) => ev.preventDefault());
  document.getElementById('charla-escribir').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const seguia = document.body.classList.contains('escribiendo');
    enviarCharla();
    if (seguia) caja.focus();   // el teclado se queda abierto, como en cualquier chat
  });
})();
