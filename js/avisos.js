// =============================================================
//  AVISOS
//  Todo lo necesario para que el robot pueda escribirte al iPhone:
//  fabricar las llaves, pedir permiso y apuntar la dirección del
//  iPhone. Es la misma lógica de la fase 1, ahora en su propia pieza.
// =============================================================

// La "libreta" de la app dentro de este iPhone (localStorage)
const libreta = {
  leer: (clave) => { try { return localStorage.getItem(clave); } catch (e) { return null; } },
  escribir: (clave, valor) => { try { localStorage.setItem(clave, valor); } catch (e) {} },
  borrar: (clave) => { try { localStorage.removeItem(clave); } catch (e) {} }
};

// Convierte bytes a "base64url", el formato de texto de las llaves
function aBase64url(bytes) {
  let texto = '';
  bytes.forEach((b) => { texto += String.fromCharCode(b); });
  return btoa(texto).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function deBase64url(texto) {
  const relleno = '='.repeat((4 - texto.length % 4) % 4);
  const normal = (texto + relleno).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(normal), (c) => c.charCodeAt(0));
}

// ¿En qué punto están los avisos de este iPhone?
//  'sin-preparar' | 'llaves-pendientes' (falta guardarlas) | 'activos' | 'sin-permiso'
function estadoAvisos() {
  if (libreta.leer('llavePrivada')) return 'llaves-pendientes';
  if (!libreta.leer('suscripcion')) return 'sin-preparar';
  if ('Notification' in window && Notification.permission !== 'granted') return 'sin-permiso';
  return 'activos';
}

// Darse de alta en el servicio de avisos de Apple con la llave pública
async function suscribirse(llavePublicaBytes) {
  const registro = await navigator.serviceWorker.ready;
  const vieja = await registro.pushManager.getSubscription();
  if (vieja) await vieja.unsubscribe();
  const suscripcion = await registro.pushManager.subscribe({
    userVisibleOnly: true,          // el iPhone exige que cada aviso se vea
    applicationServerKey: llavePublicaBytes
  });
  libreta.escribir('suscripcion', JSON.stringify(suscripcion.toJSON()));
  libreta.escribir('direccionHecha', new Date().toISOString());   // lo enviado antes iba a la dirección vieja
}

// La llave PÚBLICA de avisos que deja el robot en usuarios/<tú>/llave-avisos.json.
// Sale del secreto VAPID_PRIVATE_KEY (la privada no se mueve de GitHub). null si no está.
async function llavePublicaDelRobot() {
  if (!conectado()) return null;
  try {
    const { datos } = await leerArchivo('usuarios/' + usuarioRobot() + '/llave-avisos.json');
    const texto = (datos && datos.llave_publica) || '';
    if (!/^[A-Za-z0-9_-]{80,100}$/.test(texto)) return null;
    const bytes = deBase64url(texto);
    return (bytes.length === 65 && bytes[0] === 4) ? texto : null; // un punto P-256 sin comprimir
  } catch (e) {
    return null;
  }
}

// Primera vez (o tras reinstalar): permiso + llave + dirección
async function prepararAvisos() {
  if (!conectado()) {
    throw new Error('Primero conecta la app con tu robot (arriba, pega tu llave y pulsa «Conectar») y luego vuelve aquí.');
  }
  const permiso = await Notification.requestPermission(); // justo tras tocar el botón
  if (permiso !== 'granted') {
    throw new Error('No has dado permiso. Ve a Ajustes del iPhone → Notificaciones, busca esta app y actívalos.');
  }
  // Si el robot ya tiene su llave, la app se da de alta con ella y le pasa la dirección:
  // no hay que copiar nada en los secretos de GitHub.
  const delRobot = await llavePublicaDelRobot();
  if (delRobot) {
    libreta.escribir('llavePublica', delRobot);
    libreta.borrar('llavePrivada');
    libreta.borrar('direccionEnRobot');
    await suscribirse(deBase64url(delRobot));
    try { await vigilarDireccion(); } catch (e) { /* sin cobertura: se la pasa al robot la próxima vez que abras la app */ }
    return 'con-robot';
  }
  // Si no (la primera vez de todas): pareja nueva y hay que guardar la privada en GitHub
  const pareja = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const publica = new Uint8Array(await crypto.subtle.exportKey('raw', pareja.publicKey));
  const privada = (await crypto.subtle.exportKey('jwk', pareja.privateKey)).d;
  libreta.escribir('llavePublica', aBase64url(publica));
  libreta.escribir('llavePrivada', privada);
  await suscribirse(publica);
  return 'llaves-nuevas';
}

// Si los avisos dejan de llegar: nueva dirección con la misma llave pública
async function rehacerDireccion() {
  const publica = libreta.leer('llavePublica');
  if (!publica) {
    libreta.borrar('suscripcion');
    throw new Error('No encuentro la llave pública. Pulsa «Preparar avisos» para empezar de cero.');
  }
  await suscribirse(deBase64url(publica));
}

// ------------------------------------------------------------
// AVISOS QUE SE ARREGLAN SOLOS
// Cada vez que abres la app, mira la dirección de avisos de este iPhone.
// Si el iPhone la ha cambiado (o la ha perdido), la rehace y se la pasa
// al robot en usuarios/<tú>/avisos.json: ya no hace falta copiarla a GitHub.
// ------------------------------------------------------------
async function vigilarDireccion() {
  if (!conectado() || !('serviceWorker' in navigator) || !('PushManager' in window)) return;
  if (estadoAvisos() !== 'activos') return;           // aún sin preparar o sin permiso: nada que vigilar
  const registro = await navigator.serviceWorker.ready;
  let actual = await registro.pushManager.getSubscription();
  if (!actual) {
    // El iPhone la ha perdido: se rehace con la misma llave pública
    const publica = libreta.leer('llavePublica');
    if (!publica || Notification.permission !== 'granted') return;
    await suscribirse(deBase64url(publica));
    actual = await registro.pushManager.getSubscription();
    if (!actual) return;
  }
  const texto = JSON.stringify(actual.toJSON());
  if (texto !== libreta.leer('suscripcion')) libreta.escribir('suscripcion', texto);
  if (libreta.leer('direccionEnRobot') === texto) return; // el robot ya la tiene
  await guardarDireccionEnRobot(actual.toJSON());
  libreta.escribir('direccionEnRobot', texto);
}
