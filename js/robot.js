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
  const [perfil, plan, diario, dias] = await Promise.all([
    leerArchivo(base + 'perfil.json'),
    leerArchivo(base + 'plan.json'),
    leerArchivo(base + 'diario.json'),
    // El resumen que el robot prepara cada 2 horas con vuestros calendarios (puede no existir aún)
    leerArchivo(base + 'dias.json').catch(() => null)
  ]);
  return { perfil: perfil.datos, plan: plan.datos, diario: diario.datos, shaDiario: diario.sha,
           dias: dias ? dias.datos : null };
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
