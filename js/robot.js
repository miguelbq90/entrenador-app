// =============================================================
//  CONEXIÓN CON EL ROBOT
//  La app lee y escribe en la caja privada (entrenador-cerebro)
//  usando una llave que guardas tú en este iPhone. La llave NUNCA
//  va escrita en el código: la app es pública y cualquiera la vería.
// =============================================================

// El robot vive en entrenador-cerebro. Tus datos, en «tu caja»: la misma, o una caja
// privada solo tuya. Las tareas (Actualizar, Enviar a Garmin, Crear plan, Mi cocina) se
// piden SIEMPRE a tu caja: en una caja propia hay unas tareas «mensajeras» con el mismo
// nombre que se las pasan al robot. Así tu llave solo abre tu caja y nada más.
const ROBOT = 'miguelbq90/entrenador-cerebro';
function cajaRobot() { return libreta.leer('cajaRobot') || ROBOT; }
function apiCaja() { return 'https://api.github.com/repos/' + cajaRobot(); }

function llaveRobot() { return libreta.leer('llaveRobot'); }
function usuarioRobot() { return libreta.leer('usuarioRobot') || ''; }
function conectado() { return !!llaveRobot() && !!usuarioRobot(); }

// Texto con acentos ↔ base64 (GitHub guarda los archivos así)
function textoABase64(texto) {
  const bytes = new TextEncoder().encode(texto);
  let binario = '';
  bytes.forEach((b) => { binario += String.fromCharCode(b); });
  return btoa(binario);
}
function base64ATexto(b64) {
  const binario = atob(b64.replace(/\n/g, ''));
  return new TextDecoder().decode(Uint8Array.from(binario, (c) => c.charCodeAt(0)));
}

// Todo lo que va a GitHub pasa por aquí: sin red, un aviso que se entiende («sinRed» lo marca).
// Leer se corta a los 15 segundos (con una raya de cobertura se quedaba pensando para siempre);
// guardar no se corta, para no dejarlo a medias.
async function conRed(url, opciones = {}) {
  const leer = !opciones.method || opciones.method === 'GET';
  const corte = leer ? new AbortController() : null;
  const reloj = corte && setTimeout(() => corte.abort(), 15000);
  try {
    return await fetch(url, corte ? { ...opciones, signal: corte.signal } : opciones);
  } catch (e) {
    const fallo = new Error('Ahora no hay conexión. Prueba otra vez cuando tengas cobertura.');
    fallo.sinRed = true;
    throw fallo;
  } finally {
    clearTimeout(reloj);
  }
}

async function pedirA(base, ruta, opciones = {}) {
  const respuesta = await conRed(base + ruta, {
    ...opciones,
    headers: {
      Authorization: 'Bearer ' + llaveRobot(),
      Accept: 'application/vnd.github+json',
      ...(opciones.headers || {})
    },
    cache: 'no-store'
  });
  const fallo = (texto) => { const e = new Error(texto); e.estado = respuesta.status; return e; };
  if (respuesta.status === 401) throw fallo('La llave no vale o ha caducado. Pide una nueva a quien te invitó y pégala en Ajustes.');
  if (respuesta.status === 403 || respuesta.status === 404) {
    throw fallo('No encuentro tu caja o tu carpeta. Revisa que estén bien escritas; si lo están, pide a quien te invitó que mire tu llave.');
  }
  if (!respuesta.ok) throw fallo('GitHub respondió con un error (' + respuesta.status + ').');
  return respuesta.json();
}
// Todo se pide a tu caja: tus datos y tus tareas
function pedir(ruta, opciones) { return pedirA(apiCaja(), ruta, opciones); }

// Lee un archivo JSON de la caja. Devuelve { datos, sha } (sha = su "huella", hace falta para guardarlo)
async function leerArchivo(ruta) {
  const r = await pedir('/contents/' + ruta);
  return { datos: JSON.parse(base64ATexto(r.content)), sha: r.sha };
}

// Guarda un archivo JSON en la caja (cada guardado queda en el historial de GitHub)
async function guardarArchivo(ruta, datos, sha, mensaje) {
  return pedir('/contents/' + ruta, {
    method: 'PUT',
    body: JSON.stringify({
      message: mensaje,
      content: textoABase64(JSON.stringify(datos, null, 2) + '\n'),
      sha
    })
  });
}

async function probarConexion() {
  await pedir('');                                   // ¿la llave abre la caja?
  await leerArchivo('usuarios/' + usuarioRobot() + '/perfil.json'); // ¿existe tu carpeta?
}

// Un archivo que puede no existir todavía: null si falta (los demás errores, sí se avisan)
async function leerSiHay(ruta) {
  try {
    return await leerArchivo(ruta);
  } catch (e) {
    if (e.estado === 404) return null;
    throw e;
  }
}

// LA COPIA DEL IPHONE: lo último que se leyó bien, para verlo sin cobertura. No sale del iPhone
// y se borra al quitar la llave.
const COPIA_DATOS = new URL('copia-datos.json', document.baseURI).href;
async function guardarCopia(datos) {
  try {
    const caja = await caches.open('datos');
    await caja.put(COPIA_DATOS, new Response(JSON.stringify({ de: cajaRobot() + '/' + usuarioRobot(), cuando: new Date().toISOString(), datos })));
  } catch (e) { /* sin sitio en el iPhone: no pasa nada */ }
}
async function leerCopia() {
  try {
    const r = await (await caches.open('datos')).match(COPIA_DATOS);
    const c = r ? await r.json() : null;
    return c && c.de === cajaRobot() + '/' + usuarioRobot() ? c : null;   // nunca la de otra persona
  } catch (e) { return null; }
}
async function borrarCopia() { try { await caches.delete('datos'); } catch (e) { /* no había */ } }

async function cargarDatosUsuario() {
  const base = 'usuarios/' + usuarioRobot() + '/';
  // Lo que no exista, vacío. Pero sin red no se da por vacío: se usa la copia del iPhone
  const opcional = (n) => leerArchivo(base + n).catch((e) => { if (e.sinRed) throw e; return null; });
  const [perfil, plan, diario, dias, reloj, ajustes, menus, robot, amigos, encuesta, planEstado, entrenador, notasEntrenador, medidas, charla, reacciones, avisoEnviado] = await Promise.all([
    leerArchivo(base + 'perfil.json'),
    // Quien acaba de entrar aún no tiene plan: la app le enseña la bienvenida con la encuesta
    leerSiHay(base + 'plan.json'),
    opcional('diario.json'),
    // El resumen que el robot prepara cada 2 horas con vuestros calendarios (puede no existir aún)
    opcional('dias.json'),
    // Las carreras que el robot ya ha dejado en tu reloj (puede no existir aún)
    opcional('reloj.json'),
    // Tus decisiones de recolocar (no existe hasta la primera)
    opcional('ajustes.json'),
    // Los menús que hayas creado (Mi cocina; no existe hasta el primero)
    opcional('menus.json'),
    // Lo que sabe hacer el robot (p. ej. si ya tiene la API de Claude)
    opcional('robot.json'),
    // Lo que tus amigos comparten contigo
    opcional('amigos.json'),
    // La encuesta de bienvenida y cómo va tu plan (solo al principio)
    opcional('encuesta.json'),
    opcional('plan-estado.json'),
    // Tu entrenador: lo que te propone, lo que le has contado y tu báscula de los domingos
    opcional('entrenador.json'),
    opcional('notas-entrenador.json'),
    opcional('medidas.json'),
    // La charla con tu entrenador (pestaña «Entrenador»)
    opcional('charla.json'),
    // Las reacciones que das a los entrenos de tus amigos (Amigos)
    opcional('reacciones.json'),
    // Cuándo salió tu último aviso de la mañana (para saber si te llegó)
    opcional('aviso-enviado.json')
  ]);
  return { perfil: perfil.datos, plan: plan ? plan.datos : null, diario: diario ? diario.datos : [], shaDiario: diario ? diario.sha : undefined,
           dias: dias ? dias.datos : null, reloj: reloj ? reloj.datos : null, ajustes: ajustes ? ajustes.datos : null,
           menus: menus ? menus.datos : null, robot: robot ? robot.datos : null, amigos: amigos ? amigos.datos : null,
           encuesta: encuesta ? encuesta.datos : null, planEstado: planEstado ? planEstado.datos : null,
           entrenador: entrenador ? entrenador.datos : null, notasEntrenador: notasEntrenador ? notasEntrenador.datos : null,
           medidas: medidas ? medidas.datos : null, charla: charla ? charla.datos : null,
           reacciones: reacciones ? reacciones.datos : null,
           avisoEnviado: avisoEnviado ? avisoEnviado.datos : null };
}

// Apunta en el diario cómo fue una sesión. Si otro aparato guardó a la vez, lo reintenta una vez.
async function apuntarEnDiario(entrada) {
  const ruta = 'usuarios/' + usuarioRobot() + '/diario.json';
  for (let intento = 0; intento < 2; intento++) {
    // La primera vez que apuntas algo aún no hay diario: se crea
    const { datos, sha } = (await leerSiHay(ruta)) || { datos: [], sha: undefined };
    // Si el robot ya había apuntado esta sesión desde tu Garmin, conservamos esos datos
    const previa = datos.find((d) => d.fecha === entrada.fecha && d.sesion === entrada.sesion);
    const sinRepetir = datos.filter((d) => d !== previa);
    const delReloj = previa && previa.garmin
      ? { fuente: previa.fuente, garmin: previa.garmin, comparacion: previa.comparacion, notas: previa.notas }
      : {};
    sinRepetir.push(Object.assign(delReloj, entrada));
    try {
      await guardarArchivo(ruta, sinRepetir, sha, 'Diario: ' + entrada.fecha + ' ' + entrada.sesion + ' → ' + entrada.estado);
      return sinRepetir;
    } catch (e) {
      if (intento === 1) throw e;
    }
  }
}

// La dirección de avisos de este iPhone, para el robot (ver vigilarDireccion en avisos.js).
// Va a la caja privada: sin la llave secreta del robot nadie puede mandarte avisos con ella.
async function guardarDireccionEnRobot(direccion) {
  const ruta = 'usuarios/' + usuarioRobot() + '/avisos.json';
  let sha;
  try { sha = (await leerArchivo(ruta)).sha; } catch (e) { sha = undefined; } // aún no existe: se crea
  await guardarArchivo(ruta, {
    _que_es: 'La dirección de este iPhone para los avisos. La pone la app sola cuando cambia; el robot la usa antes que el secreto PUSH_SUBSCRIPTION.',
    direccion,
    actualizado: new Date().toISOString()
  }, sha, 'Avisos: dirección del iPhone al día');
}

// ------------------------------------------------------------
// ACTUALIZAR AL MOMENTO
// Le pide al robot que repase ya tu Garmin y vuestros calendarios: lanza «Preparar días»
// en GitHub y espera a que termine (suele tardar menos de un minuto).
// Necesita que la llave de la app tenga también el permiso «Actions: Read and write».
const TAREA_ACTUALIZAR = '/actions/workflows/preparar-dias.yml';
// «Enviar a Garmin»: manda al momento tus carreras de los próximos 7 días al reloj
const TAREA_RELOJ = '/actions/workflows/al-reloj.yml';
// Crear tu plan con la encuesta de bienvenida, y Mi cocina (los dos usan la API de Claude)
const TAREA_PLAN = '/actions/workflows/crear-plan.yml';
const TAREA_COCINA = '/actions/workflows/cocina.yml';
const TAREA_ENTRENADOR = '/actions/workflows/entrenador.yml';

async function ultimaEjecucion(tarea) {
  const r = await conRed(apiCaja() + tarea + '/runs?event=workflow_dispatch&per_page=1', {
    headers: { Authorization: 'Bearer ' + llaveRobot(), Accept: 'application/vnd.github+json' }, cache: 'no-store'
  });
  if (r.status === 401) throw new Error('La llave no es válida o ha caducado. Crea otra y pégala en Ajustes.');
  if (r.status === 403 || r.status === 404) throw new Error(SIN_PERMISO_ACTIONS);
  if (!r.ok) throw new Error('GitHub respondió con un error (' + r.status + ').');
  const datos = await r.json();
  return (datos.workflow_runs || [])[0] || null;
}

const SIN_PERMISO_ACTIONS = 'La llave de la app todavía no puede despertar al robot. En GitHub, edita la llave y dale también el permiso «Actions: Read and write».';

async function lanzarActualizacion(alAvanzar) {
  return lanzarTarea(TAREA_ACTUALIZAR, alAvanzar, true);
}

// Despierta una tarea del robot y espera a que termine. true si salió bien.
// «entradas»: lo que necesita la tarea (p. ej. tu carpeta y los días de Mi cocina).
async function lanzarTarea(tarea, alAvanzar, conFases, entradas, minutos) {
  const antes = await ultimaEjecucion(tarea);
  const r = await conRed(apiCaja() + tarea + '/dispatches', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + llaveRobot(), Accept: 'application/vnd.github+json' },
    body: JSON.stringify(entradas ? { ref: 'main', inputs: entradas } : { ref: 'main' }),
    cache: 'no-store'
  });
  if (r.status === 401) throw new Error('La llave no es válida o ha caducado. Crea otra y pégala en Ajustes.');
  if (r.status === 403 || r.status === 404) throw new Error(SIN_PERMISO_ACTIONS);
  if (!r.ok) throw new Error('GitHub respondió con un error (' + r.status + ').');

  // Vamos mirando en qué paso está el robot (los pasos son los de preparar-dias.yml)
  const limite = Date.now() + (minutos || 3) * 60 * 1000;
  while (Date.now() < limite) {
    await new Promise((listo) => setTimeout(listo, 3000));
    const ahora = await ultimaEjecucion(tarea);
    if (!ahora || (antes && ahora.id === antes.id) || ahora.status === 'queued') { alAvanzar('despertando'); continue; }
    if (ahora.status === 'completed') { alAvanzar('listo'); return ahora.conclusion === 'success'; }
    alAvanzar(conFases ? await faseDe(ahora.id) : 'trabajando');
  }
  throw new Error('El robot está tardando más de lo normal. Mira la app otra vez en un rato.');
}

// ¿Por qué paso va? Garmin → calendarios → terminando
async function faseDe(idEjecucion) {
  try {
    const datos = await pedir('/actions/runs/' + idEjecucion + '/jobs');
    const pasos = ((datos.jobs || [])[0] || {}).steps || [];
    const paso = (nombre) => pasos.find((p) => p.name === nombre) || {};
    if (paso('Apuntar tu Garmin en el diario').status !== 'completed') return 'garmin';
    if (paso('Preparar los próximos días').status !== 'completed') return 'calendarios';
    return 'terminando';
  } catch (e) {
    return 'garmin';
  }
}
