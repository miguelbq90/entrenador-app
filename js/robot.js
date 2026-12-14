// =============================================================
//  CONEXIÓN CON EL ROBOT
//  La app lee y escribe en la caja privada (entrenador-cerebro)
//  usando una llave que guardas tú en este iPhone. La llave NUNCA
//  va escrita en el código: la app es pública y cualquiera la vería.
// =============================================================

const CAJA = 'miguelbq90/entrenador-cerebro';
const API = 'https://api.github.com/repos/' + CAJA;

function llaveRobot() { return libreta.leer('llaveRobot'); }
function usuarioRobot() { return libreta.leer('usuarioRobot') || 'miguel'; }
function conectado() { return !!llaveRobot(); }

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

async function pedir(ruta, opciones = {}) {
  const respuesta = await fetch(API + ruta, {
    ...opciones,
    headers: {
      Authorization: 'Bearer ' + llaveRobot(),
      Accept: 'application/vnd.github+json',
      ...(opciones.headers || {})
    },
    cache: 'no-store'
  });
  if (respuesta.status === 401) throw new Error('La llave no es válida o ha caducado. Crea otra y pégala en Ajustes.');
  if (respuesta.status === 403 || respuesta.status === 404) {
    throw new Error('La llave no abre la caja entrenador-cerebro, o falta un archivo. Revisa sus permisos.');
  }
  if (!respuesta.ok) throw new Error('GitHub respondió con un error (' + respuesta.status + ').');
  return respuesta.json();
}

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

async function cargarDatosUsuario() {
  const base = 'usuarios/' + usuarioRobot() + '/';
  const [perfil, plan, diario, dias, reloj, ajustes, menus] = await Promise.all([
    leerArchivo(base + 'perfil.json'),
    leerArchivo(base + 'plan.json'),
    leerArchivo(base + 'diario.json'),
    // El resumen que el robot prepara cada 2 horas con vuestros calendarios (puede no existir aún)
    leerArchivo(base + 'dias.json').catch(() => null),
    // Las carreras que el robot ya ha dejado en tu reloj (puede no existir aún)
    leerArchivo(base + 'reloj.json').catch(() => null),
    // Tus decisiones de recolocar (no existe hasta la primera)
    leerArchivo(base + 'ajustes.json').catch(() => null),
    // Los menús que hayas creado (llegan con «Mi cocina»; no existe hasta el primero)
    leerArchivo(base + 'menus.json').catch(() => null)
  ]);
  return { perfil: perfil.datos, plan: plan.datos, diario: diario.datos, shaDiario: diario.sha,
           dias: dias ? dias.datos : null, reloj: reloj ? reloj.datos : null, ajustes: ajustes ? ajustes.datos : null,
           menus: menus ? menus.datos : null };
}

// Apunta en el diario cómo fue una sesión. Si otro aparato guardó a la vez, lo reintenta una vez.
async function apuntarEnDiario(entrada) {
  const ruta = 'usuarios/' + usuarioRobot() + '/diario.json';
  for (let intento = 0; intento < 2; intento++) {
    const { datos, sha } = await leerArchivo(ruta);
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

async function ultimaEjecucion(tarea) {
  const r = await fetch(API + tarea + '/runs?event=workflow_dispatch&per_page=1', {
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
async function lanzarTarea(tarea, alAvanzar, conFases) {
  const antes = await ultimaEjecucion(tarea);
  const r = await fetch(API + tarea + '/dispatches', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + llaveRobot(), Accept: 'application/vnd.github+json' },
    body: JSON.stringify({ ref: 'main' }),
    cache: 'no-store'
  });
  if (r.status === 401) throw new Error('La llave no es válida o ha caducado. Crea otra y pégala en Ajustes.');
  if (r.status === 403 || r.status === 404) throw new Error(SIN_PERMISO_ACTIONS);
  if (!r.ok) throw new Error('GitHub respondió con un error (' + r.status + ').');

  // Vamos mirando en qué paso está el robot (los pasos son los de preparar-dias.yml)
  const limite = Date.now() + 3 * 60 * 1000;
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
