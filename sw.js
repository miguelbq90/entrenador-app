// =============================================================
//  EL CARTERO (service worker)
//  Vive dentro del iPhone aunque la app esté cerrada.
//  Cuando el robot manda un aviso, Apple se lo entrega a este
//  cartero, y el cartero lo enseña en la pantalla.
// =============================================================

// Al instalarse una versión nueva, que se ponga a trabajar enseguida
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (evento) => evento.waitUntil(self.clients.claim()));

// Cada vez que la app pide un archivo propio (la página, los estilos, el código),
// el cartero pregunta a GitHub si hay versión nueva antes de usar la guardada.
// Sin esto, el iPhone enseña la versión vieja hasta 10 minutos después de cada actualización.
//
// SIN COBERTURA: cada archivo que llega bien se guarda en el iPhone («app»). Si no hay red, o
// tarda más de 4 segundos, se usa el guardado: la app abre igual en vez de quedarse en blanco.
const ESPERA_RED = 4000;
self.addEventListener('fetch', (evento) => {
  const peticion = evento.request;
  const url = new URL(peticion.url);
  if (peticion.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.searchParams.has('comprobar')) return;   // «¿hay versión nueva?»: esa va siempre a la red
  evento.respondWith(conCopia(peticion, evento));
});

async function conCopia(peticion, evento) {
  const clave = peticion.url.split('#')[0];
  const deLaRed = fetch(clave, { cache: 'no-cache', credentials: 'same-origin' }).then((r) => {
    if (r.ok) {
      const copia = r.clone();
      evento.waitUntil(caches.open('app').then((c) => c.put(clave, copia)).catch(() => {}));
    }
    return r;
  });
  const guardada = async () => {
    const c = await caches.open('app');
    // La de esta versión; si no está (se cortó al actualizar), la de la anterior
    return (await c.match(clave)) || c.match(clave, { ignoreSearch: true });
  };
  let reloj;
  const tarde = new Promise((listo) => { reloj = setTimeout(listo, ESPERA_RED); });
  try {
    const primero = await Promise.race([deLaRed, tarde]);
    if (primero) return primero;
    return (await guardada()) || await deLaRed;   // va lentísimo: la copia; si no hay, a esperar
  } catch (e) {
    const copia = await guardada();
    if (copia) return copia;
    throw e;
  } finally {
    clearTimeout(reloj);
    deLaRed.catch(() => {});
  }
}

// Llega un aviso del robot
self.addEventListener('push', (evento) => {
  let datos = { titulo: 'Impulso', cuerpo: '' };
  if (evento.data) {
    try {
      datos = Object.assign(datos, evento.data.json());
    } catch (e) {
      datos.cuerpo = evento.data.text();
    }
  }
  // Guardamos el aviso dentro del iPhone, para leerlo en la app: la notificación
  // solo trae el entreno y las calorías; «resumen» trae el día entero. No sale del iPhone.
  // Los avisos de otro tipo (p. ej. «te han reaccionado» en Amigos) no pisan el del día.
  const esDelDia = !datos.tipo || datos.tipo === 'aviso';
  const hoy = new Date();
  const fecha = datos.fecha || (hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0') + '-' + String(hoy.getDate()).padStart(2, '0'));
  const guardar = !esDelDia ? Promise.resolve() : caches.open('avisos').then((caja) => caja.put(
    new URL('ultimo-aviso.json', self.registration.scope).href,
    new Response(JSON.stringify({ titulo: datos.titulo, cuerpo: datos.cuerpo, fecha: fecha, resumen: datos.resumen || null }),
                 { headers: { 'Content-Type': 'application/json' } })
  )).catch(() => {});

  // El iPhone exige enseñar SIEMPRE el aviso; si no, deja de entregarlos
  evento.waitUntil(Promise.all([
    guardar,
    self.registration.showNotification(datos.titulo, {
      body: datos.cuerpo,
      icon: 'icon-192.png',
      data: { url: datos.url || './#aviso', tipo: datos.tipo || 'aviso' }
    })
  ]));
});

// Tocas el aviso: se abre la app con el aviso entero
self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  const destino = new URL((evento.notification.data && evento.notification.data.url) || './#aviso',
                          self.registration.scope).href;
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ventanas) => {
      for (const ventana of ventanas) {
        // La app ya estaba abierta (en segundo plano): la traemos y le decimos que enseñe el aviso
        if ('focus' in ventana) {
          const tipo = (evento.notification.data && evento.notification.data.tipo) || 'aviso';
          return ventana.focus().then((v) => (v || ventana).postMessage(tipo === 'aviso' ? { tipo: 'ver-aviso' } : { tipo: 'ir', a: tipo }));
        }
      }
      return self.clients.openWindow(destino);
    })
  );
});
