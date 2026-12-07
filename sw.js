// =============================================================
//  EL CARTERO (service worker)
//  Vive dentro del iPhone aunque la app esté cerrada.
//  Cuando el robot manda un aviso, Apple se lo entrega a este
//  cartero, y el cartero lo enseña en la pantalla.
// =============================================================

// Al instalarse una versión nueva, que se ponga a trabajar enseguida
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (evento) => evento.waitUntil(self.clients.claim()));

// Llega un aviso del robot
self.addEventListener('push', (evento) => {
  let datos = { titulo: 'Robot entrenador', cuerpo: '' };
  if (evento.data) {
    try {
      datos = Object.assign(datos, evento.data.json());
    } catch (e) {
      datos.cuerpo = evento.data.text();
    }
  }
  // El iPhone exige enseñar SIEMPRE el aviso; si no, deja de entregarlos
  evento.waitUntil(
    self.registration.showNotification(datos.titulo, {
      body: datos.cuerpo,
      icon: 'icon-192.png',
      data: { url: datos.url || './' }
    })
  );
});

// Tocas el aviso: se abre la app
self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  const destino = (evento.notification.data && evento.notification.data.url) || './';
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ventanas) => {
      for (const ventana of ventanas) {
        if ('focus' in ventana) return ventana.focus();
      }
      return self.clients.openWindow(destino);
    })
  );
});
