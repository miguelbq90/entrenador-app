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
self.addEventListener('fetch', (evento) => {
  const peticion = evento.request;
  if (peticion.method !== 'GET' || new URL(peticion.url).origin !== self.location.origin) return;
  evento.respondWith(
    fetch(peticion.url, { cache: 'no-cache', credentials: 'same-origin' })
      .catch(() => caches.match(peticion)) // sin conexión: lo último que haya
  );
});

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
