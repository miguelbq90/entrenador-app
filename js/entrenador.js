// =============================================================
//  TU ENTRENADOR
//  · En Mi plan: lo que te propone tu entrenador (Claude). Para hablar
//    con él está la pestaña «Entrenador» (js/charla.js).
//  · En Hoy, los domingos: la báscula. Al apuntar el peso, tu
//    entrenador revisa tu semana.
//  · En Progreso: cómo va tu peso.
//  Claude solo PROPONE (robot/entrenador.py): nada cambia en tu plan
//  hasta que pulsas «Aplicar». Tu peso va a tu caja (medidas.json).
// =============================================================

let entrenadorPensando = false;

function datosEntrenador() { return (datosRobot && datosRobot.entrenador) || {}; }
function propuestaEntrenador() { return datosEntrenador().propuesta || null; }

function diaBonito(iso) {
  const d = new Date(iso + 'T12:00:00');
  const t = d.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' }).replace('.', '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function haceCuanto(isoFechaHora) {
  if (!isoFechaHora) return '';
  const d = new Date(isoFechaHora);
  const dias = Math.round((new Date(fechaISO(new Date()) + 'T12:00:00') - new Date(fechaISO(d) + 'T12:00:00')) / 864e5);
  const hora = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  if (dias === 0) return 'hoy a las ' + hora;
  if (dias === 1) return 'ayer a las ' + hora;
  return 'el ' + d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' });
}

// ------------------------------------------------------------
// 1. MI PLAN: la tarjeta de tu entrenador
// ------------------------------------------------------------
function htmlCambiosPropuesta(p) {
  const filas = [];
  (p.cambios || []).forEach((c) => {
    filas.push('<li><div class="cambio-cabeza">' + escapar(diaBonito(c.fecha)) + ' · ' + (c.que === 'carrera' ? 'Carrera' : 'Gimnasio') + '</div>' +
      '<div class="cambio-antes">' + escapar(c.antes) + '</div>' +
      '<div class="cambio-nuevo">' + escapar(c.nuevo) + '</div>' +
      (c.por_que ? '<div class="nota">' + escapar(c.por_que) + '</div>' : '') + '</li>');
  });
  // Cambios de día que decide tu entrenador (en la charla)
  (p.movimientos || []).forEach((m) => {
    filas.push('<li><div class="cambio-cabeza">' + (m.clave === 'carrera' ? 'Carrera' : 'Gimnasio') + ' · cambio de día</div>' +
      '<div class="cambio-antes">' + escapar(diaBonito(m.desde)) + '</div>' +
      '<div class="cambio-nuevo">' + escapar(diaBonito(m.a)) + (m.hora ? ' a las ' + escapar(m.hora) : '') + ' · ' + escapar(m.detalle) + '</div>' +
      (m.por_que ? '<div class="nota">' + escapar(m.por_que) + '</div>' : '') + '</li>');
  });
  (p.ritmos || []).forEach((r) => {
    filas.push('<li><div class="cambio-cabeza">Ritmo · ' + escapar(r.nombre) + '</div>' +
      '<div class="cambio-antes">' + escapar(r.antes) + ' /km</div>' +
      '<div class="cambio-nuevo">' + escapar(r.nuevo) + ' /km</div>' +
      (r.por_que ? '<div class="nota">' + escapar(r.por_que) + '</div>' : '') + '</li>');
  });
  if (p.calorias) {
    const n = p.calorias.cambio_kcal;
    filas.push('<li><div class="cambio-cabeza">Calorías · todos los días</div>' +
      '<div class="cambio-nuevo">' + (n > 0 ? '+' : '−') + Math.abs(n) + ' kcal (en hidratos; la proteína, igual)</div>' +
      (p.calorias.por_que ? '<div class="nota">' + escapar(p.calorias.por_que) + '</div>' : '') + '</li>');
  }
  return filas.length ? '<ul class="cambios-entrenador">' + filas.join('') + '</ul>' : '';
}

function htmlEntrenador() {
  if (!robotPiensa()) {
    return '<div class="tarjeta entrenador"><h2>Tu entrenador</h2><p class="nota">Se enciende cuando el robot tenga la llave de la API de Claude.</p></div>';
  }
  const e = datosEntrenador();
  const p = e.propuesta;
  const pedido = e.ultimo_pedido;
  const sinLeer = ((datosRobot.notasEntrenador && datosRobot.notasEntrenador.notas) || []).filter((n) => !n.leida).length;
  let cuerpo = '';
  if (p && p.estado === 'pendiente') {
    cuerpo = '<div class="entrenador-etiqueta">Te propone · ' + escapar(haceCuanto(p.creada)) + '</div>' +
      '<p class="entrenador-resumen">' + escapar(p.resumen) + '</p>' +
      (p.respuesta ? '<p class="entrenador-respuesta">' + escapar(p.respuesta) + '</p>' : '') +
      htmlCambiosPropuesta(p) +
      '<div class="entrenador-botones"><button id="entrenador-aplicar">Aplicar cambios</button>' +
      '<button class="secundario" id="entrenador-descartar">Ahora no</button></div>';
  } else if (p) {
    const estado = { 'aplicada': 'Aplicado', 'sin-cambios': 'Todo en orden', 'descartada': 'Lo dejaste como estaba', 'sustituida': '' }[p.estado] || '';
    cuerpo = '<div class="entrenador-etiqueta">Lo último · ' + escapar(haceCuanto(p.aplicada || p.creada)) + (estado ? ' · ' + escapar(estado) : '') + '</div>' +
      '<p class="entrenador-resumen">' + escapar(p.resumen) + '</p>' +
      (p.respuesta ? '<p class="entrenador-respuesta">' + escapar(p.respuesta) + '</p>' : '') +
      (p.estado === 'aplicada' && htmlCambiosPropuesta(p) ? '<details class="tecnica"><summary>Lo que cambió</summary>' + htmlCambiosPropuesta(p) + '</details>' : '');
  } else {
    cuerpo = '<p class="nota">Cuéntale cómo te ha ido (si te sobró, si no llegaste, si notaste algo) y te propone cómo reajustar los próximos días. ' +
      'Los domingos, al apuntar tu peso, revisa tu semana.</p>';
  }
  if (pedido && pedido.estado === 'error' && (!p || pedido.cuando > (p.creada || ''))) {
    cuerpo += '<p class="entrenador-error">' + escapar(pedido.mensaje) + '</p>';
  }
  if (sinLeer) cuerpo += '<p class="nota">' + (sinLeer === 1 ? 'Tienes 1 nota que aún no ha revisado.' : 'Tienes ' + sinLeer + ' notas que aún no ha revisado.') + '</p>';
  return '<div class="tarjeta entrenador" id="tarjeta-entrenador"><h2>Tu entrenador</h2>' + cuerpo +
    '<button class="' + (p && p.estado === 'pendiente' ? 'secundario' : '') + '" id="entrenador-contar">Habla con tu entrenador</button>' +
    '<button class="enlace" id="entrenador-revisar">Pedirle que revise tu semana</button></div>';
}

function activarEntrenador(caja) {
  const b = (id) => caja.querySelector('#' + id);
  if (b('entrenador-contar')) b('entrenador-contar').addEventListener('click', () => irA('entrenador'));
  if (b('entrenador-revisar')) b('entrenador-revisar').addEventListener('click', (ev) => pedirRevision('revision', ev.currentTarget));
  if (b('entrenador-aplicar')) b('entrenador-aplicar').addEventListener('click', (ev) => aplicarPropuesta(ev.currentTarget));
  if (b('entrenador-descartar')) b('entrenador-descartar').addEventListener('click', (ev) => descartarPropuesta(ev.currentTarget));
}

// Pide a tu entrenador que revise (motivo: 'notas' si le acabas de contar algo, 'revision' si no)
async function pedirRevision(motivo, boton) {
  if (entrenadorPensando) { tostada('Tu entrenador ya está pensando: espera a que termine.'); return false; }
  entrenadorPensando = true;
  const texto = boton ? boton.textContent : '';
  if (boton) { boton.disabled = true; boton.textContent = 'Tu entrenador está pensando…'; }
  try {
    await lanzarTarea(TAREA_ENTRENADOR, () => {}, false, { usuario: usuarioRobot(), accion: 'revisar', motivo: motivo, propuesta: '' }, 5);
    await recargarRobot();
    const e = datosEntrenador();
    if (e.ultimo_pedido && e.ultimo_pedido.estado === 'error') {
      alert(e.ultimo_pedido.mensaje);
      return false;
    }
    const p = e.propuesta;
    tostada(p && p.estado === 'pendiente' ? 'Tu entrenador te propone cambios: míralos en Mi plan.' : 'Tu entrenador ha revisado tu semana: todo en orden.');
    return true;
  } catch (err) {
    alert('Tu entrenador no ha podido revisar ahora: ' + err.message);
    return false;
  } finally {
    entrenadorPensando = false;
    if (boton && document.body.contains(boton)) { boton.disabled = false; boton.textContent = texto; }
    if ($('pantalla-plan').classList.contains('activa')) pintarPlan();
    if ($('pantalla-entrenador').classList.contains('activa')) pintarCharla();
  }
}

async function aplicarPropuesta(boton) {
  const p = propuestaEntrenador();
  if (!p || entrenadorPensando) return;
  entrenadorPensando = true;
  boton.disabled = true; boton.textContent = 'Aplicando y avisando a tu reloj…';
  try {
    await lanzarTarea(TAREA_ENTRENADOR, () => {}, false, { usuario: usuarioRobot(), accion: 'aplicar', motivo: '', propuesta: p.id }, 5);
    await recargarRobot();
    const pedido = datosEntrenador().ultimo_pedido;
    if (pedido && pedido.estado === 'error') alert(pedido.mensaje);
    else tostada(pedido && pedido.mensaje ? pedido.mensaje : 'Cambios aplicados.');
  } catch (err) {
    alert('No se han podido aplicar: ' + err.message);
  } finally {
    entrenadorPensando = false;
    if ($('pantalla-plan').classList.contains('activa')) pintarPlan();
    if ($('pantalla-entrenador').classList.contains('activa')) pintarCharla();
  }
}

async function descartarPropuesta(boton) {
  const p = propuestaEntrenador();
  if (!p) return;
  boton.disabled = true;
  try {
    const ruta = 'usuarios/' + usuarioRobot() + '/entrenador.json';
    const { datos, sha } = await leerArchivo(ruta);
    if (datos.propuesta && datos.propuesta.id === p.id && datos.propuesta.estado === 'pendiente') {
      datos.propuesta.estado = 'descartada';
      datos.propuesta.descartada = new Date().toISOString();
      await guardarArchivo(ruta, datos, sha, 'Entrenador: propuesta descartada');
    }
    datosRobot.entrenador = datos;
    pintarPlan();
    if ($('pantalla-entrenador').classList.contains('activa')) pintarCharla();
    tostada('Vale: tu plan se queda como estaba.');
  } catch (err) {
    alert('No se pudo guardar: ' + err.message);
    boton.disabled = false;
  }
}

// ------------------------------------------------------------
// 2. HOY: la báscula, solo los domingos
// ------------------------------------------------------------
function domingoDeEstaSemana() {
  const d = new Date(); d.setHours(12, 0, 0, 0);
  const atras = d.getDay() === 0 ? 0 : d.getDay();   // domingo = 0
  d.setDate(d.getDate() - atras);
  return fechaISO(d);
}

function tocaBascula() {
  if (!datosRobot || !datosRobot.perfil || !(datosRobot.perfil.bascula && datosRobot.perfil.bascula.dia === 'domingo')) return false;
  if (new Date().getDay() !== 0) return false;   // solo los domingos
  const domingo = domingoDeEstaSemana();
  if (libreta.leer('bascula-saltada') === domingo) return false;
  const pesos = (datosRobot.medidas && datosRobot.medidas.peso) || [];
  return !pesos.some((p) => p.fecha >= domingo);
}

function pintarBascula() {
  const caja = $('hoy-bascula');
  if (!caja) return;
  if (!tocaBascula()) { caja.innerHTML = ''; return; }
  const pesos = (datosRobot.medidas && datosRobot.medidas.peso) || [];
  const ultimo = pesos[pesos.length - 1];
  caja.innerHTML = '<div class="tarjeta bascula">' +
    '<div class="bascula-cabeza"><h2>Báscula del domingo</h2>' + (ultimo ? '<span class="nota">La última: ' + String(ultimo.kg).replace('.', ',') + ' kg</span>' : '') + '</div>' +
    '<p class="nota">Al levantarte, después del baño y antes de desayunar.</p>' +
    '<div class="bascula-campos">' +
      '<label><span>Peso</span><input type="text" id="bascula-kg" inputmode="decimal" autocomplete="off" placeholder="' + (ultimo ? String(ultimo.kg).replace('.', ',') : '80,0') + '"><b>kg</b></label>' +
      '<label><span>Cintura (si te la mides)</span><input type="text" id="bascula-cm" inputmode="decimal" autocomplete="off" placeholder="opcional"><b>cm</b></label>' +
    '</div>' +
    '<button id="bascula-guardar">Guardar' + (robotPiensa() ? ' y que revise mi semana' : '') + '</button>' +
    '<button class="enlace" id="bascula-saltar">Esta semana no</button></div>';
  $('bascula-guardar').addEventListener('click', guardarPeso);
  $('bascula-saltar').addEventListener('click', () => { libreta.escribir('bascula-saltada', domingoDeEstaSemana()); pintarBascula(); });
}

function numero(texto) {
  const n = parseFloat(String(texto || '').trim().replace(',', '.'));
  return isFinite(n) ? Math.round(n * 10) / 10 : null;
}

async function guardarPeso() {
  const kg = numero($('bascula-kg').value);
  const cm = numero($('bascula-cm').value);
  if (!kg || kg < 30 || kg > 250) { tostada('Escribe tu peso en kg, por ejemplo 82,4.'); return; }
  if ($('bascula-cm').value.trim() && (!cm || cm < 40 || cm > 200)) { tostada('La cintura, en cm (por ejemplo 92).'); return; }
  const boton = $('bascula-guardar');
  boton.disabled = true; boton.textContent = 'Guardando…';
  const hoy = fechaISO(new Date());
  try {
    const ruta = 'usuarios/' + usuarioRobot() + '/medidas.json';
    const { datos, sha } = (await leerSiHay(ruta)) || { datos: { _que_es: 'Tu báscula de los domingos (kg) y tu cintura (cm). Lo apuntas en la app; tu entrenador lo mira al revisar tu semana.', peso: [], cintura: [] }, sha: undefined };
    datos.peso = (datos.peso || []).filter((p) => p.fecha !== hoy).concat([{ fecha: hoy, kg: kg }]).sort((a, b) => a.fecha.localeCompare(b.fecha));
    if (cm) datos.cintura = (datos.cintura || []).filter((p) => p.fecha !== hoy).concat([{ fecha: hoy, cm: cm }]).sort((a, b) => a.fecha.localeCompare(b.fecha));
    await guardarArchivo(ruta, datos, sha, 'Báscula: ' + hoy);
    datosRobot.medidas = datos;
  } catch (err) {
    alert('No se pudo guardar: ' + err.message);
    boton.disabled = false; boton.textContent = 'Guardar';
    return;
  }
  pintarBascula();
  if (robotPiensa()) {
    tostada('Apuntado. Tu entrenador está revisando tu semana: en un par de minutos, en Mi plan.');
    pedirRevision('revision', null);
  } else {
    tostada('Apuntado.');
  }
}

// ------------------------------------------------------------
// 3. PROGRESO: tu peso
// ------------------------------------------------------------
function htmlPeso() {
  const pesos = ((datosRobot.medidas && datosRobot.medidas.peso) || []).slice(-12);
  if (!pesos.length) return '';
  const ultimo = pesos[pesos.length - 1];
  const hace4 = pesos.filter((p) => p.fecha <= fechaISO(new Date(new Date(ultimo.fecha + 'T12:00:00').getTime() - 27 * 864e5)));
  const ref = hace4.length ? hace4[hace4.length - 1] : pesos[0];
  const dif = Math.round((ultimo.kg - ref.kg) * 10) / 10;
  const kg = (n) => String(n).replace('.', ',');
  let grafica = '';
  if (pesos.length >= 2) {
    const ancho = 320, alto = 90, margen = 10;
    const min = Math.min(...pesos.map((p) => p.kg)) - 0.5, max = Math.max(...pesos.map((p) => p.kg)) + 0.5;
    const x = (i) => margen + i * (ancho - 2 * margen) / (pesos.length - 1);
    const y = (v) => margen + (max - v) * (alto - 2 * margen) / (max - min);
    const puntos = pesos.map((p, i) => x(i).toFixed(1) + ',' + y(p.kg).toFixed(1)).join(' ');
    grafica = '<svg viewBox="0 0 ' + ancho + ' ' + alto + '" role="img" aria-label="Tu peso de los domingos: de ' + kg(pesos[0].kg) + ' a ' + kg(ultimo.kg) + ' kg">' +
      '<polyline points="' + puntos + '" fill="none" style="stroke:var(--azul)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>' +
      pesos.map((p, i) => '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(p.kg).toFixed(1) + '" r="' + (i === pesos.length - 1 ? 4.5 : 3) + '" style="fill:var(--azul)"/>').join('') + '</svg>';
  }
  const cambio = ref === ultimo ? 'Tu primer pesaje. La línea sale a partir del segundo domingo.'
    : (dif === 0 ? 'Igual que' : (dif < 0 ? kg(-dif) + ' kg menos que' : kg(dif) + ' kg más que')) + ' el ' + escapar(diaCorto(ref.fecha));
  return '<div class="tarjeta grafica peso">' +
    '<div class="grafica-cabecera"><b>Báscula</b><span>los domingos</span></div>' +
    '<div class="peso-cifra"><b>' + kg(ultimo.kg) + '</b> kg <span class="nota">' + cambio + '</span></div>' + grafica + '</div>';
}

// ------------------------------------------------------------
// 4. AJUSTES: la báscula de los domingos, sí o no
// ------------------------------------------------------------
function pintarAjusteBascula() {
  const tarjeta = $('tarjeta-bascula');
  const p = datosRobot && datosRobot.perfil;
  if (!p || !datosRobot.plan) { tarjeta.classList.add('oculto'); return; }
  tarjeta.classList.remove('oculto');
  const activa = !!(p.bascula && p.bascula.dia === 'domingo');
  $('texto-bascula').textContent = activa
    ? 'Los domingos el aviso te lo recuerda y en Hoy apuntas tu peso; tu entrenador revisa tu semana con él.'
    : 'Si te pesas los domingos, tu entrenador puede ajustar tus calorías según cómo vayas.';
  $('boton-bascula').textContent = activa ? 'No quiero pesarme' : 'Pesarme los domingos';
}

async function cambiarBascula() {
  const boton = $('boton-bascula');
  boton.disabled = true;
  try {
    const ruta = 'usuarios/' + usuarioRobot() + '/perfil.json';
    const { datos, sha } = await leerArchivo(ruta);
    const activa = !!(datos.bascula && datos.bascula.dia === 'domingo');
    if (activa) delete datos.bascula;
    else datos.bascula = { dia: 'domingo', _por_que: 'Te pesas los domingos al levantarte. Ese día el aviso te lo recuerda, la app te pide el peso en Hoy y tu entrenador revisa tu semana.' };
    await guardarArchivo(ruta, datos, sha, 'Báscula de los domingos: ' + (activa ? 'no' : 'sí'));
    datosRobot.perfil = datos;
    pintarAjusteBascula();
    pintarBascula();
    tostada(activa ? 'Hecho: no te pedirá el peso.' : 'Hecho: los domingos te pedirá el peso.');
  } catch (err) {
    alert('No se pudo cambiar: ' + err.message);
  } finally {
    boton.disabled = false;
  }
}

// (este archivo se carga antes que app.js, donde vive $: aquí, document.getElementById)
document.getElementById('boton-bascula').addEventListener('click', cambiarBascula);
