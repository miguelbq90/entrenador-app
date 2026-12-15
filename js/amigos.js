// =============================================================
//  AMIGOS
//  Los entrenos que tus amigos comparten contigo: solo sus carreras
//  y su gym, con fecha, km, minutos y ritmo (nada de dieta ni de su
//  calendario). Los copia el robot a TU caja (amigos.json), así tu
//  llave nunca abre los datos de nadie. Amigos tiene su pestaña en
//  la barra de abajo; lo que compartes tú se decide en Ajustes.
// =============================================================

const ICONO_AMIGOS = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.6c2.6.2 4.4 1.8 5 4.4"/></svg>';

function listaAmigos() {
  const a = datosRobot && datosRobot.amigos && datosRobot.amigos.amigos;
  return a ? Object.entries(a).filter(([, v]) => v && v.nombre) : [];
}

function lineaEntrenoAmigo(a) {
  const partes = [];
  if (a.km) partes.push(String(Math.round(a.km * 10) / 10).replace('.', ',') + ' km');
  if (a.minutos) partes.push(a.minutos + ' min');
  if (a.ritmo && a.tipo === 'carrera') partes.push(a.ritmo + '/km');
  return partes.join(' · ');
}

function pintarAmigos() {
  const caja = $('amigos-contenido');
  const amigos = listaAmigos();
  if (!amigos.length) {
    caja.innerHTML = '<div class="tarjeta tarjeta-vacia"><p>Aún nadie comparte sus entrenos contigo.</p>' +
      '<p class="nota">Cuando alguien lo haga, aquí verás sus carreras y su gym: el día, la hora, los km, el tiempo y el ritmo.</p></div>' +
      htmlLoTuyo();
    activarLoTuyo(caja);
    return;
  }
  const lunes = new Date(); lunes.setHours(12, 0, 0, 0); lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));
  const desde = fechaISO(lunes);
  caja.innerHTML = amigos.map(([, amigo]) => {
    const acts = amigo.actividades || [];
    const semana = acts.filter((a) => a.fecha >= desde);
    const kmSemana = semana.filter((a) => a.tipo === 'carrera').reduce((t, a) => t + (a.km || 0), 0);
    const carreras = semana.filter((a) => a.tipo === 'carrera').length;
    const gym = semana.filter((a) => a.tipo === 'gimnasio').length;
    const resumen = [carreras ? carreras + (carreras === 1 ? ' carrera' : ' carreras') + ' (' + String(Math.round(kmSemana * 10) / 10).replace('.', ',') + ' km)' : '',
      gym ? gym + ' de gym' : ''].filter(Boolean).join(' y ') || 'Nada todavía';
    return '<div class="tarjeta amigo">' +
      '<div class="amigo-cabecera"><span class="amigo-inicial" aria-hidden="true">' + escapar(amigo.nombre.charAt(0).toUpperCase()) + '</span>' +
        '<div><h2>' + escapar(amigo.nombre) + '</h2><div class="nota">Esta semana: ' + escapar(resumen) + '</div></div></div>' +
      (acts.length
        ? '<ul class="amigo-lista">' + acts.slice(0, 12).map((a) =>
            '<li><span class="amigo-tipo ' + (a.tipo === 'carrera' ? 'carrera' : 'gym') + '">' + (a.tipo === 'carrera' ? 'Carrera' : 'Gym') + '</span>' +
            '<div><b>' + escapar(diaCortoAmigo(a.fecha)) + (a.hora ? ' · ' + escapar(a.hora) : '') + '</b><span>' + escapar(lineaEntrenoAmigo(a)) + '</span></div></li>').join('') + '</ul>'
        : '<p class="nota">Cuando entrene, lo verás aquí.</p>') +
      '</div>';
  }).join('') +
  htmlLoTuyo() +
  '<p class="nota amigos-pie">Solo ves lo que cada uno ha elegido compartir.</p>';
  activarLoTuyo(caja);
}

// «Lo que compartes tú»: el resumen aquí; el interruptor está en Ajustes → Amigos
function htmlLoTuyo() {
  const conf = datosRobot && datosRobot.perfil && datosRobot.perfil.amigos;
  const amigos = (datosRobot && datosRobot.amigos && datosRobot.amigos.amigos) || {};
  const con = (conf && conf.comparto_con) || [];
  const nombres = con.map((c) => (amigos[c] && amigos[c].nombre) || c).join(', ');
  const texto = con.length
    ? 'Compartes tus carreras y tu gym con ' + nombres + '. Nada de tu dieta ni de tu calendario.'
    : 'Ahora no compartes tus entrenos con nadie.';
  return '<div class="tarjeta lo-tuyo"><h2>Lo que compartes tú</h2><p class="nota">' + escapar(texto) + '</p>' +
    (conf ? '<button class="secundario" data-ir-ajustes>Cambiarlo en Ajustes</button>' : '') + '</div>';
}

function activarLoTuyo(caja) {
  const b = caja.querySelector('[data-ir-ajustes]');
  if (b) b.addEventListener('click', () => irA('ajustes'));
}

function diaCortoAmigo(iso) {
  const d = new Date(iso + 'T12:00:00');
  const hoy = fechaISO(new Date());
  const ayer = new Date(); ayer.setDate(ayer.getDate() - 1);
  if (iso === hoy) return 'Hoy';
  if (iso === fechaISO(ayer)) return 'Ayer';
  const texto = d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
