// =============================================================
//  PANTALLA SEMANA
//  Los 7 días de una semana: el color dice cómo es el día
//  (noche, libre, con el bebé…) y a la derecha, si ya está hecho.
//  Con las flechas se pasa a la semana anterior o a la siguiente,
//  y al tocar un día se abre entero.
// =============================================================

const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

// Qué tipo de día es, según el turno de la libreta
function tipoDeDia(turno) {
  const t = turno.toLowerCase();
  if (t.startsWith('td')) return { clase: 'chip-bebe', texto: 'Con el bebé' };
  if (t.startsWith('saliente') && t.includes('noche')) return { clase: 'chip-noche', texto: 'Saliente y noche' };
  if (t.startsWith('saliente')) return { clase: 'chip-saliente', texto: 'Saliente de noche' };
  if (t.startsWith('noche')) return { clase: 'chip-noche', texto: 'Noche · 20:30' };
  if (t.startsWith('día')) return { clase: 'chip-noche', texto: 'Turno de día' };
  if (t.startsWith('24 horas')) return { clase: 'chip-noche', texto: 'Guardia de 24 h' };
  if (t.startsWith('guardia')) return { clase: 'chip-noche', texto: 'Guardia' };
  if (t.includes('festivo')) return { clase: 'chip-festivo', texto: 'Libre · festivo' };
  return { clase: 'chip-libre', texto: 'Libre' };
}

// El turno de un día: el de vuestros calendarios si el robot ya lo tiene; si no, el del plan
function turnoDelDia(e) {
  const real = diaReal(e.fecha);
  if (!real) return e.turno_previsto;
  if (real.td && real.turno === 'Libre') return 'TD';
  if (real.turno === 'Libre' && /festivo/i.test(e.turno_previsto)) return 'Libre (festivo)';
  return real.turno;
}

// "Pull (12:30)" → "Pull"; "Push; si el martes…" → "Push"
function corto(texto) { return texto.split(/[(;]/)[0].trim(); }

// Una línea por sesión, con su hora: "12:30  Push"
function resumenDelDia(entrada) {
  const real = diaReal(entrada.fecha);
  if (real ? real.td : entrada.turno_previsto.toUpperCase().startsWith('TD')) return '<div class="dia-plan">Descanso total</div>';
  const sesiones = sesionesDelDia(entrada);
  const pareja = real && real.pareja && real.pareja.tramos && real.pareja.tramos.length
    ? '<div class="dia-plan dia-pareja">' + escapar(textoPareja(real.pareja)) + '</div>' : '';
  const extras = extrasDe(datosRobot.diario, entrada.fecha).map((d) =>
    '<div class="dia-plan extra"><span class="dia-hora">' + d.garmin.hora + '</span>+ ' + escapar(d.garmin.que) + '</div>').join('');
  if (!sesiones.length) return pareja + '<div class="dia-plan">Descanso</div>' + extras;
  // Las que no entran (trabajas) o has movido a otro día salen tachadas; las que chocan con algo, en amarillo
  const corta = (iso) => DIAS_CORTOS[new Date(iso + 'T12:00:00').getDay()].toLowerCase() + ' ' + new Date(iso + 'T12:00:00').getDate();
  return pareja + sesiones.map((s) =>
    '<div class="dia-plan' + (['no-entra', 'movida', 'recortada'].includes(s.estado) ? ' tachado' : (s.estado === 'mover' ? ' mover' : '')) + '">' +
    '<span class="dia-hora">' + s.hora + '</span>' +
    escapar(s.clave === 'padel' ? 'Pádel · ' + s.detalle : corto(s.detalle)) + avisoComparacion(entrada.fecha, s.clave) +
    destinoCorto(entrada.fecha, s, corta) +
    (s.estado === 'movida' && s.a ? ' <span class="dia-movida">→ ' + corta(s.a) + '</span>' : '') +
    (s.desde ? ' <span class="dia-movida">↪ del ' + corta(s.desde) + '</span>' : '') + '</div>').join('') + extras;
}

// Una pospuesta de un día pasado: a dónde fue, o que falta elegirlo
function destinoCorto(iso, s, corta) {
  if (s.estado === 'movida' || estadoDe(datosRobot.diario, iso, s.clave) !== 'posponer') return '';
  const id = (s.desde || iso) + ':' + s.clave;
  const m = ((datosRobot.ajustes && datosRobot.ajustes.movidas) || []).find((x) => x.id === id && x.estado === 'aceptada' && x.a !== iso);
  return ' <span class="dia-movida">' + (m ? '→ ' + corta(m.a) : propuestaDe(id) && !decididasAhora.has(id) ? 'pospuesta: elige día' : 'pospuesta') + '</span>';
}

// «· +1 km» junto a la sesión si el reloj dice que no fue exactamente lo previsto
function avisoComparacion(iso, clave) {
  const e = entradaDe(datosRobot.diario, iso, clave);
  if (!e || !e.comparacion || e.comparacion === 'Completado') return '';
  const m = /excedido en (.+)|(.+) menos de lo previsto/.exec(e.comparacion);
  return m ? ' <span class="dia-comparacion">' + escapar(m[1] ? '+' + m[1] : '−' + m[2]) + '</span>' : '';
}

// 'hecho' si todo lo que cuenta está apuntado, 'parcial' si algo, '' si nada
function estadoDelDia(entrada) {
  const sesiones = sesionesDelDia(entrada).filter((s) => s.cuenta);
  if (!sesiones.length) return '';
  const hechas = sesiones.filter((s) => ['hecho', 'me-costo'].includes(estadoDe(datosRobot.diario, entrada.fecha, s.clave))).length;
  if (hechas === sesiones.length) return 'hecho';
  return hechas ? 'parcial' : '';
}

// ------------------------------------------------------------
// QUÉ SEMANA SE ESTÁ MIRANDO
// Con las flechas (o deslizando el dedo) se pasa a la semana
// anterior o a la siguiente. null = la semana de hoy.
// ------------------------------------------------------------
let semanaVista = null;

// Cómo se llama en Semana el día en que tu pareja trabaja y te quedas con la peque
// (perfil → calendarios → el de «pareja» → «etiqueta»; si no, como siempre)
function etiquetaGuardiaPareja() {
  const pareja = ((datosRobot && datosRobot.perfil.calendarios) || []).find((c) => c.papel === 'pareja');
  return (pareja && pareja.etiqueta) || 'Pareja de guardia';
}

// Todas las semanas del plan, en orden: las que ya tienen sus días
// y, detrás, las que aún no (se colocan con el calendario de febrero)
function todasLasSemanas() {
  const plan = datosRobot.plan;
  return plan.semanas.concat((plan.semanas_sin_fecha || []).map((s) => Object.assign({ sinFecha: true }, s)));
}

// En qué posición de la lista está la semana de hoy
function posicionDeHoy(semanas, hoyIso) {
  const i = semanas.findIndex((s) => !s.sinFecha && s.dias[s.dias.length - 1].fecha >= hoyIso);
  if (i >= 0) return i;
  const sinFecha = semanas.findIndex((s) => s.sinFecha);
  return sinFecha >= 0 ? sinFecha : semanas.length - 1;
}

// Paso = -1 (anterior) o +1 (siguiente)
function cambiarSemana(paso) {
  if (!datosRobot) return;
  const semanas = todasLasSemanas();
  const actual = semanaVista === null ? posicionDeHoy(semanas, fechaISO(new Date())) : semanaVista;
  const nueva = Math.min(semanas.length - 1, Math.max(0, actual + paso));
  if (nueva === actual) return;
  semanaVista = nueva;
  pintarSemana();
  window.scrollTo(0, 0);
}

// Cómo se llama la semana que miras, respecto a la de hoy
function nombreDeSemana(pos, posHoy, numero) {
  if (pos === posHoy) return 'Esta semana';
  if (pos === posHoy + 1) return 'La que viene';
  if (pos === posHoy - 1) return 'La pasada';
  return 'Semana ' + numero;
}

// Botones de abajo del título: flechas y, en medio, «Volver a esta semana»,
// los domingos «Ver la semana que viene» y, si no, la fase y los km
function pintarNavegacion(pos, posHoy, total, hoy) {
  $('semana-nav').classList.remove('oculto');
  $('semana-anterior').disabled = pos === 0;
  $('semana-siguiente').disabled = pos === total - 1;
  const centro = $('semana-centro');
  if (pos !== posHoy) {
    centro.textContent = 'Volver a esta semana';
    centro.className = 'semana-pastilla';
    centro.onclick = () => { semanaVista = null; pintarSemana(); window.scrollTo(0, 0); };
  } else if (hoy.getDay() === 0 && pos < total - 1) {
    centro.textContent = 'Ver la semana que viene';
    centro.className = 'semana-pastilla acento';
    centro.onclick = () => cambiarSemana(1);
  } else {
    // Nada que pulsar: en medio, la fase y los km de la semana
    const s = todasLasSemanas()[pos];
    centro.textContent = s.fase + (s.km ? ' · ' + (/[a-z]/i.test(s.km) ? s.km : s.km + ' km') : '');
    centro.className = 'semana-pastilla etiqueta';
    centro.onclick = null;
  }
}

// Una semana que aún no tiene días: lo que toca, en una tarjeta
function htmlSemanaSinDias(s) {
  const km = !s.km ? '' : (/[a-z]/i.test(s.km) ? s.km : s.km + ' km');
  const fila = (que, texto) => texto
    ? '<div class="sin-dias-fila"><span class="sin-dias-que">' + que + '</span><span>' + escapar(texto) + '</span></div>' : '';
  return '<div class="tarjeta sin-dias">' +
    '<p><b style="color:var(--texto)">' + escapar(s.fase) + (km ? ' · ' + escapar(km) : '') + '</b></p>' +
    fila('Rodaje suave', s.suave) + fila('Calidad', s.calidad) + fila('Tirada larga', s.larga) + fila('Gimnasio', s.gimnasio) +
    '<p class="nota">Los días exactos los colocaremos con tu calendario de febrero.</p>' +
    '</div>';
}

function pintarSemana() {
  const caja = $('semana-dias');
  if (!conectado() || !datosRobot) {
    $('semana-titulo-fecha').textContent = 'Tu semana';
    $('semana-titulo').textContent = 'Tu semana';
    $('semana-chip').classList.add('oculto');
    $('semana-nav').classList.add('oculto');
    $('semana-resumen').classList.add('oculto');
    caja.innerHTML = '<div class="tarjeta tarjeta-vacia"><p>' +
      (conectado() ? 'Leyendo tu libreta…' : 'Conecta la app con tu robot en Ajustes para ver tu semana.') + '</p></div>';
    return;
  }
  const hoy = new Date();
  const hoyIso = fechaISO(hoy);
  const semanas = todasLasSemanas();
  const posHoy = posicionDeHoy(semanas, hoyIso);
  const pos = semanaVista === null ? posHoy : semanaVista;
  const semana = semanas[pos];

  $('semana-titulo').textContent = nombreDeSemana(pos, posHoy, semana.semana);
  const totalSemanas = semanas.filter((s) => s.semana >= 1).length;   // la de arranque (0) no cuenta
  $('semana-chip').textContent = semana.semana === 0 ? 'Semana de arranque' : 'Semana ' + semana.semana + ' de ' + totalSemanas;
  $('semana-chip').classList.remove('oculto');
  pintarNavegacion(pos, posHoy, semanas.length, hoy);

  if (semana.sinFecha) {
    $('semana-titulo-fecha').textContent = semana.fechas;
    $('semana-resumen').classList.add('oculto');
    caja.innerHTML = htmlSemanaSinDias(semana);
    return;
  }

  // Cómo va la semana: sesiones y kilómetros
  const c = cuentaSemana(semana, datosRobot.diario);
  const k = kmSemana(semana, datosRobot.diario);
  $('semana-resumen').innerHTML =
    '<div><b>' + c.hechas + '/' + c.total + '</b><span>sesiones</span></div>' +
    '<div><b>' + String(k.hechos).replace('.', ',') + '/' + k.previstos + '</b><span>km de carrera</span></div>';
  $('semana-resumen').classList.remove('oculto');

  const primero = new Date(semana.dias[0].fecha + 'T00:00:00');
  const ultimo = new Date(semana.dias[6].fecha + 'T00:00:00');
  const mes = (d) => d.toLocaleDateString('es-ES', { month: 'long' });
  $('semana-titulo-fecha').textContent = primero.getDate() + (mes(primero) === mes(ultimo) ? '' : ' de ' + mes(primero)) +
    ' – ' + ultimo.getDate() + ' de ' + mes(ultimo);

  caja.innerHTML = semana.dias.map((e) => {
    const d = new Date(e.fecha + 'T00:00:00');
    const tipo = tipoDeDia(turnoDelDia(e));
    const real = diaReal(e.fecha);
    const estado = estadoDelDia(e);
    const esHoy = e.fecha === hoyIso;
    const marca = estado === 'hecho'
      ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>'
      : '';
    return '<div class="dia-semana tocable' + (esHoy ? ' hoy' : '') + '" data-fecha="' + e.fecha + '" role="button" tabindex="0">' +
      '<div class="dia-fecha"><div class="dia-nombre">' + DIAS_CORTOS[d.getDay()] + '</div><div class="dia-numero">' + d.getDate() + '</div></div>' +
      '<div class="dia-cuerpo"><span class="chip-dia ' + tipo.clase + '">' + tipo.texto + '</span>' +
      (real && real.td && real.turno !== 'Libre' ? ' <span class="chip-dia chip-bebe">' + escapar(etiquetaGuardiaPareja()) + '</span>' : '') +
      (real && real.cambio ? ' <span class="chip-dia chip-cambio">Cambio</span>' : '') +
      resumenDelDia(e) + '</div>' +
      '<div class="dia-estado ' + estado + '" aria-label="' + (estado === 'hecho' ? 'Hecho' : (estado === 'parcial' ? 'A medias' : 'Pendiente')) + '">' + marca + '</div>' +
      '</div>';
  }).join('') +
  (semana.notas && semana.notas.length
    ? '<div class="tarjeta" style="margin-top: 4px"><p><b style="color:var(--texto)">' + escapar(semana.fase) + (semana.km ? ' · ' + escapar(semana.km) : '') + '</b></p><p>' + escapar(semana.notas[0]) + '</p></div>'
    : '');
  // Al tocar un día, se abre entero
  caja.querySelectorAll('[data-fecha]').forEach((el) => el.addEventListener('click', () => abrirDia(el.dataset.fecha)));
  // Mi cocina: menús y lista de la compra de esta semana (si tu plan lleva dieta)
  if (datosRobot.perfil.dieta && semana.dias[6].fecha >= hoyIso) {
    caja.insertAdjacentHTML('beforeend', '<button class="secundario boton-cocina" id="boton-abrir-cocina">' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11h16a8 8 0 0 1-16 0Z"/><path d="M8 7c0-1.5 1-2 1-3.5M12 7c0-1.5 1-2 1-3.5M16 7c0-1.5 1-2 1-3.5"/></svg>' +
      '<span>Mi cocina: menús y lista de la compra</span></button>');
    $('boton-abrir-cocina').addEventListener('click', () => abrirCocina(semana.dias.map((d) => d.fecha)));
  }
}

// ------------------------------------------------------------
// UN DÍA, ENTERO
// Al tocar un día de la semana se abre una hoja con todo:
// tu turno, cada sesión sin cortar, lo que registró el reloj y la dieta.
// Es solo para mirar: lo de hoy se apunta en la pantalla Hoy.
// Con { resumen: true } es el resumen del aviso de la mañana: añade lo que hiciste ayer.
// ------------------------------------------------------------
const NOMBRE_SESION = { carrera: 'Carrera', gimnasio: 'Gimnasio', padel: 'Pádel' };

// Lo que registraste el día anterior (tu reloj y lo que marcaste en la app)
function htmlAyer(iso) {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() - 1);
  const ayer = fechaISO(d);
  const filas = datosRobot.diario.filter((x) => x.fecha === ayer).map((x) => {
    const nombre = x.estado === 'extra' && x.garmin ? 'Extra · ' + x.garmin.que : (NOMBRE_SESION[x.sesion] || x.sesion);
    const como = x.estado === 'extra' ? '' : (x.comparacion || ESTADOS[x.estado] || x.estado);
    return '<div class="ayer-fila"><div class="ayer-que"><b>' + escapar(nombre) + '</b>' + (como ? ' · ' + escapar(como) : '') + '</div>' +
      (x.garmin ? '<div class="dato-reloj">' + escapar(lineaReloj(x.garmin)) + '</div>' : '') +
      (x.notas || []).map((n) => '<div class="motivo-sesion">' + escapar(n) + '</div>').join('') + '</div>';
  });
  const { entrada } = buscarDia(datosRobot.plan, ayer);
  const tocaba = entrada && sesionesDelDia(entrada).some((s) => s.cuenta);
  return '<div class="tarjeta ayer"><div class="ayer-titulo">Ayer</div>' +
    (filas.length ? filas.join('') : '<p class="nota" style="margin:0">' + (tocaba ? 'No registraste nada.' : 'Tocaba descanso.') + '</p>') + '</div>';
}

// La dieta del día: la del robot (según tu día de verdad) o, si no la hay, las calorías del plan
function htmlDieta(real, entrada) {
  const d = real && real.dieta;
  if (!d && !entrada.kcal) return '';
  // La misma tarjeta que «Lo que comes hoy», con el menú si ya lo has creado
  return '<div class="tarjeta dieta-dia"><div class="dieta-cabeza"><h2>Lo que comes</h2></div>' +
    htmlCuerpoDieta(d, entrada) +
    (menuDelDia(entrada.fecha) ? htmlMenu(entrada.fecha) : botonMenu(entrada.fecha)) +
    '</div>';
}

// «Crear menú»: en la ficha de cada día (y en «Lo que comes hoy»), para hacer los menús
// con tiempo y organizar la compra. Lo hace el robot con la API de Claude (js/cocina.js).
function botonMenu(iso) {
  if (iso < fechaISO(new Date())) return '';
  if (!robotPiensa()) {
    return '<button class="secundario boton-menu" onclick="event.stopPropagation(); tostada(\'Mi cocina se enciende cuando el robot tenga la llave de la API de Claude.\')">Crear el menú de este día</button>';
  }
  return '<button class="secundario boton-menu" data-menu="' + iso + '">Crear el menú de este día</button>';
}

function abrirDia(iso, opciones) {
  const resumen = !!(opciones && opciones.resumen);
  const { semana, entrada } = buscarDia(datosRobot.plan, iso);
  if (!entrada) return;
  const hoyIso = fechaISO(new Date());
  const real = diaReal(iso);
  const fecha = new Date(iso + 'T12:00:00');
  const titulo = fecha.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const cuando = { [-1]: 'Ayer', 0: 'Hoy', 1: 'Mañana' }[Math.round((fecha - new Date(hoyIso + 'T12:00:00')) / 86400000)];

  $('dia-antetitulo').textContent = (resumen ? 'Tu resumen · ' : (cuando ? cuando + ' · ' : '')) + 'Semana ' + semana.semana + ' · ' + semana.fase;
  $('dia-titulo').textContent = titulo.charAt(0).toUpperCase() + titulo.slice(1);
  const tipo = tipoDeDia(turnoDelDia(entrada));
  $('dia-chips').innerHTML = '<span class="chip-dia ' + tipo.clase + '">' + tipo.texto + '</span>' +
    (real && real.td && real.turno !== 'Libre' ? ' <span class="chip-dia chip-bebe">' + escapar(etiquetaGuardiaPareja()) + '</span>' : '') +
    (real && real.cambio ? ' <span class="chip-dia chip-cambio">Cambio</span>' : '');

  const turno = real ? (real.td && real.turno === 'Libre' ? 'TD' : real.turno) : entrada.turno_previsto;
  // Los motivos del robot hablan de «hoy»: para otro día, «ese día»
  const vista = real && iso !== hoyIso
    ? Object.assign({}, real, { sesiones: real.sesiones.map((x) => Object.assign({}, x, { motivo: x.motivo && paraOtroDia(x.motivo) })) })
    : real;
  let html = real ? htmlDiaReal(vista, iso, 'Turno') : htmlDiaPlan(entrada, iso, turno);
  if (resumen) html += htmlAyer(iso);
  html += htmlDieta(real, entrada);
  const razon = turno.toUpperCase().startsWith('TD') || (real && real.td) ? '' : porQueHoy({ turno_previsto: turno }, datosRobot.perfil);
  if (razon) html += '<div class="tarjeta porque"><b>Ten en cuenta:</b> ' + (iso === hoyIso ? razon : paraOtroDia(razon)) + '</div>';
  // Si el robot propone recolocar algo de este día, aquí mismo se acepta
  const propuestas = propuestasPendientes().filter((p) => saleDe(p) === iso);
  const sinSitio = sinHueco().filter((p) => p.pospuesta && saleDe(p) === iso);
  if (propuestas.length || sinSitio.length) {
    html += '<div class="tarjeta tarjeta-propuestas"><div class="propuestas-titulo">Para no perder progreso</div>' +
      propuestas.map(htmlPropuesta).join('') + sinSitio.map(htmlSinHueco).join('') + '</div>';
  }
  $('dia-cuerpo').innerHTML = '<div class="linea-dia">' + html + '</div>';
  conectarAlertas($('dia-cuerpo'));
  activarBotonesReloj($('dia-cuerpo'));
  activarBotonesMenu($('dia-cuerpo'));

  // Solo para mirar: los botones de apuntar se quedan en Hoy
  $('dia-cuerpo').querySelectorAll('.botones-sesion').forEach((b) => {
    if (iso < hoyIso && b.querySelector('[data-estado="hecho"]')) b.outerHTML = '<div class="chip-estado sin-apuntar">Sin apuntar</div>';
    else b.remove();
  });
  $('boton-dia-en-hoy').classList.toggle('oculto', iso !== hoyIso);
  $('velo-dia').classList.add('visible');
  $('dia-cuerpo').parentElement.scrollTop = 0;
}

function cerrarDia() { $('velo-dia').classList.remove('visible'); }

// Flechas y deslizar el dedo a izquierda o derecha sobre los días.
// Se llama al final de app.js, cuando ya existe $.
function prepararSemana() {
  $('boton-cerrar-dia').addEventListener('click', cerrarDia);
  $('boton-dia-en-hoy').addEventListener('click', () => { cerrarDia(); irA('hoy'); });
  $('velo-dia').addEventListener('click', (ev) => { if (ev.target === $('velo-dia')) cerrarDia(); }); // tocar fuera cierra
  $('semana-anterior').addEventListener('click', () => cambiarSemana(-1));
  $('semana-siguiente').addEventListener('click', () => cambiarSemana(1));
  const zona = $('pantalla-semana');
  let x0 = null, y0 = null;
  zona.addEventListener('touchstart', (ev) => { x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; }, { passive: true });
  zona.addEventListener('touchend', (ev) => {
    if (x0 === null) return;
    const dx = ev.changedTouches[0].clientX - x0, dy = ev.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(dy)) cambiarSemana(dx < 0 ? 1 : -1);
  }, { passive: true });
}
