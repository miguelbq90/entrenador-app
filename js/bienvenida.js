// =============================================================
//  BIENVENIDA: LA ENCUESTA PARA CREAR TU PLAN
//  Quien entra por primera vez aún no tiene plan. En vez de Hoy, ve
//  unas preguntas (una pantalla cada vez) y, al final, «Crear mi plan»:
//  la app guarda las respuestas en tu caja (encuesta.json) y despierta
//  al robot, que crea el plan con la API de Claude. Mientras tanto, esta
//  misma pantalla dice cómo va. Las respuestas se guardan en el iPhone
//  según contestas, así que puedes cerrar la app y seguir luego.
// =============================================================

const DIAS_ENCUESTA = [['lunes', 'L'], ['martes', 'M'], ['miercoles', 'X'], ['jueves', 'J'], ['viernes', 'V'], ['sabado', 'S'], ['domingo', 'D']];

// Cada pantalla: título, ayuda y sus preguntas. «si» = solo si se cumple (según lo ya contestado).
const PANTALLAS_ENCUESTA = [
  { id: 'nombre', titulo: '¿Cómo te llamas?', ayuda: 'Para saludarte cada mañana.',
    campos: [{ clave: 'nombre', tipo: 'texto', marcador: 'Tu nombre' }] },
  { id: 'objetivo', titulo: '¿Qué te gustaría conseguir?',
    campos: [{ clave: 'objetivo', tipo: 'una', opciones: [
      ['volver', 'Volver a correr con constancia'], ['5k-seguidos', 'Correr 5 km seguidos'],
      ['mejorar-5k', 'Mejorar mi tiempo en 5 km'], ['10k', 'Preparar un 10K'],
      ['media', 'Preparar una media maratón'], ['otro', 'Otra cosa']] },
      { clave: 'objetivo_texto', tipo: 'texto', marcador: 'Cuéntalo con tus palabras', si: (r) => r.objetivo === 'otro' }] },
  { id: 'carrera', titulo: '¿Tienes una carrera o una fecha en mente?',
    campos: [{ clave: 'tiene_fecha', tipo: 'una', opciones: [['no', 'No, sin fecha'], ['si', 'Sí']] },
      { clave: 'carrera_fecha', tipo: 'fecha', etiqueta: 'Fecha', si: (r) => r.tiene_fecha === 'si' },
      { clave: 'carrera_distancia', tipo: 'una', etiqueta: 'Distancia', opciones: [['5K', '5 km'], ['10K', '10 km'], ['Media', 'Media maratón'], ['Otra', 'Otra']],
        si: (r) => r.tiene_fecha === 'si' }] },
  { id: 'ahora', titulo: '¿Cómo estás corriendo ahora?',
    campos: [{ clave: 'nivel', tipo: 'una', opciones: [
      ['no-corro', 'Ahora mismo no corro'], ['corro-y-camino', 'Alterno andar y correr'],
      ['3-5km', 'Corro de 3 a 5 km seguidos'], ['mas-5km', 'Corro más de 5 km seguidos']] },
      { clave: 'salidas', tipo: 'una', etiqueta: '¿Cuántos días a la semana sales ahora?', opciones: [['0', 'Ninguno'], ['1', '1'], ['2', '2'], ['3+', '3 o más']] }] },
  { id: 'experiencia', titulo: '¿Qué es lo más largo que has corrido?',
    campos: [{ clave: 'lo_mas_largo', tipo: 'una', opciones: [
      ['nada', 'Nunca he corrido una carrera'], ['5K', '5 km'], ['10K', '10 km'], ['media', 'Media maratón'], ['maraton', 'Maratón']] },
      { clave: 'marca', tipo: 'texto', etiqueta: '¿Recuerdas algún tiempo tuyo? (opcional)', marcador: 'Por ejemplo: 5 km en 32 min', opcional: true }] },
  // Neutra a propósito: nada de preguntar por embarazos ni nada personal. Cada uno cuenta lo que quiera.
  { id: 'historia', titulo: 'Tu historia con el deporte', ayuda: 'Opcional: cuenta solo lo que quieras. Sirve para empezar al ritmo justo.',
    campos: [{ clave: 'ultima_temporada', tipo: 'una', etiqueta: '¿Cuándo entrenaste con regularidad por última vez?', opcional: true, opciones: [
      ['ahora', 'Ahora mismo'], ['menos-6m', 'Hace menos de 6 meses'], ['6m-2a', 'Entre 6 meses y 2 años'], ['mas-2a', 'Hace más de 2 años'], ['nunca', 'Nunca he entrenado con regularidad']] },
      { clave: 'historia', tipo: 'texto', largo: true, etiqueta: '¿Algo te ha puesto difícil entrenar? (opcional)', opcional: true,
        marcador: 'Un parón, una lesión, una operación, una etapa complicada… lo que quieras contar' }] },
  { id: 'molestias', titulo: '¿Tienes alguna lesión o molestia ahora?',
    campos: [{ clave: 'molestias', tipo: 'una', opciones: [['no', 'No'], ['si', 'Sí']] },
      { clave: 'molestias_texto', tipo: 'texto', marcador: '¿Dónde y desde cuándo?', si: (r) => r.molestias === 'si' }] },
  { id: 'tiempo', titulo: '¿Cuánto tiempo tienes?',
    ayuda: 'Tus turnos y lo que tengas apuntado lo mira el robot en tu calendario: si un día no puedes, te mueve el entreno.',
    campos: [{ clave: 'empezar', tipo: 'una', etiqueta: '¿Cuándo quieres empezar?', opciones: [['manana', 'Mañana mismo'], ['lunes', 'El lunes que viene']] },
      { clave: 'dias_semana', tipo: 'una', etiqueta: '¿Cuántos días a la semana quieres entrenar?', opciones: [['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']] },
      { clave: 'dias_preferidos', tipo: 'dias', etiqueta: '¿Qué días te vienen mejor?', opcional: true },
      { clave: 'momento', tipo: 'una', etiqueta: '¿A qué hora sueles poder?', opciones: [
        ['manana', 'Por la mañana'], ['mediodia', 'A mediodía'], ['tarde', 'Por la tarde'], ['noche', 'Por la noche'], ['depende', 'Depende del día']] }] },
  { id: 'deportes', titulo: '¿Haces algún otro deporte?', ayuda: 'Marca todos los que hagas.',
    campos: [{ clave: 'otros_deportes', tipo: 'varias', opcional: true, opciones: [
      ['gimnasio', 'Gimnasio'], ['pilates-yoga', 'Pilates o yoga'], ['padel', 'Pádel'], ['natacion', 'Natación'], ['bici', 'Bici']] }] },
  { id: 'reloj', titulo: '¿Con qué apuntas tus entrenos?',
    campos: [{ clave: 'reloj', tipo: 'una', opciones: [['garmin', 'Reloj Garmin'], ['otro', 'Otro reloj'], ['movil', 'Con el móvil'], ['nada', 'Con nada']] }] },
  { id: 'dieta', titulo: '¿Quieres que la app te diga qué comer?', ayuda: 'Calorías y macros para cada día según tus entrenos, y menús con su lista de la compra.',
    campos: [{ clave: 'dieta_quiere', tipo: 'una', opciones: [['si', 'Sí'], ['no', 'No, solo los entrenos']] },
      { clave: 'edad', tipo: 'numero', etiqueta: 'Edad', unidad: 'años', min: 14, max: 90, si: (r) => r.dieta_quiere === 'si' },
      { clave: 'peso', tipo: 'numero', etiqueta: 'Peso', unidad: 'kg', min: 35, max: 200, si: (r) => r.dieta_quiere === 'si' },
      { clave: 'altura', tipo: 'numero', etiqueta: 'Altura', unidad: 'cm', min: 130, max: 220, si: (r) => r.dieta_quiere === 'si' },
      { clave: 'meta_dieta', tipo: 'una', etiqueta: '¿Qué buscas?', opciones: [['perder', 'Perder grasa'], ['mantener', 'Mantenerme'], ['fuerza', 'Ganar fuerza']],
        si: (r) => r.dieta_quiere === 'si' },
      { clave: 'dieta_tener_en_cuenta', tipo: 'texto', etiqueta: '¿Algo que tu dieta deba tener en cuenta? (opcional)',
        marcador: 'Una indicación de tu médico, si das el pecho…', opcional: true, si: (r) => r.dieta_quiere === 'si' },
      { clave: 'no_como', tipo: 'texto', etiqueta: '¿Algo que no comas o te siente mal? (opcional)', marcador: 'Alergias, intolerancias, lo que no te gusta…',
        opcional: true, si: (r) => r.dieta_quiere === 'si' }] },
  // El hueco libre: lo que la persona quiera pedirle a su entrenador, con sus palabras (el robot le da prioridad)
  { id: 'mas', titulo: 'Ahora, con tus palabras', ayuda: 'Lo que quieras que tu entrenador tenga en cuenta: lo que te gusta, lo que no, cómo te sientes al correr, tus horarios… Lo leerá antes de hacer tu plan.',
    campos: [{ clave: 'algo_mas', tipo: 'texto', largo: true, opcional: true,
      marcador: 'Por ejemplo: me agobian las series, prefiero salir sin reloj de ritmo; los domingos quiero correr con una amiga; me gustaría acabar una carrera popular en primavera…' }] }
];

let encuesta = { paso: 0, r: {} };

function guardarBorrador() { libreta.escribir('encuestaBorrador', JSON.stringify(encuesta)); }
function cargarBorrador() {
  try { const b = JSON.parse(libreta.leer('encuestaBorrador') || 'null'); if (b && b.r) encuesta = b; } catch (e) { /* empezamos de cero */ }
}

function camposVisibles(p) { return p.campos.filter((c) => !c.si || c.si(encuesta.r)); }
function pantallaCompleta(p) {
  return camposVisibles(p).every((c) => {
    if (c.opcional) return true;
    const v = encuesta.r[c.clave];
    if (c.tipo === 'numero') return v !== undefined && v !== '' && Number(v) >= c.min && Number(v) <= c.max;
    return v !== undefined && v !== '' && !(Array.isArray(v) && !v.length);
  });
}

function htmlCampo(c) {
  const v = encuesta.r[c.clave];
  const etiqueta = c.etiqueta ? '<div class="encuesta-etiqueta">' + escapar(c.etiqueta) + '</div>' : '';
  if (c.tipo === 'una' || c.tipo === 'varias') {
    const marcadas = c.tipo === 'varias' ? (v || []) : [v];
    return etiqueta + '<div class="encuesta-opciones' + (c.opciones.length <= 4 && c.opciones.every((o) => o[1].length <= 12) ? ' en-fila' : '') + '">' +
      c.opciones.map((o) => '<button type="button" class="opcion' + (marcadas.includes(o[0]) ? ' elegida' : '') + '" data-campo="' + c.clave +
        '" data-valor="' + o[0] + '" aria-pressed="' + marcadas.includes(o[0]) + '">' + escapar(o[1]) + '</button>').join('') + '</div>';
  }
  if (c.tipo === 'dias') {
    const marcados = v || [];
    return etiqueta + '<div class="encuesta-dias">' + DIAS_ENCUESTA.map(([d, l]) =>
      '<button type="button" class="opcion dia' + (marcados.includes(d) ? ' elegida' : '') + '" data-campo="' + c.clave + '" data-dia="' + d +
      '" aria-pressed="' + marcados.includes(d) + '" aria-label="' + d + '">' + l + '</button>').join('') + '</div>';
  }
  if (c.tipo === 'numero') {
    return etiqueta + '<div class="encuesta-numero"><input type="number" inputmode="decimal" data-campo="' + c.clave + '" min="' + c.min + '" max="' + c.max +
      '" value="' + (v === undefined ? '' : escapar(v)) + '"><span>' + c.unidad + '</span></div>';
  }
  if (c.tipo === 'fecha') {
    return etiqueta + '<input type="date" data-campo="' + c.clave + '" min="' + fechaISO(new Date()) + '" value="' + escapar(v || '') + '">';
  }
  const atributos = 'data-campo="' + c.clave + '" placeholder="' + escapar(c.marcador || '') + '" maxlength="' + (c.largo ? 1500 : 200) + '"';
  return etiqueta + (c.largo ? '<textarea rows="4" ' + atributos + '>' + escapar(v || '') + '</textarea>'
                             : '<input type="text" ' + atributos + ' value="' + escapar(v || '') + '">');
}

function pintarEncuesta() {
  const total = PANTALLAS_ENCUESTA.length;
  const caja = $('bienvenida-contenido');
  if (encuesta.paso >= total) { pintarResumenEncuesta(); return; }
  const p = PANTALLAS_ENCUESTA[encuesta.paso];
  caja.innerHTML =
    '<div class="encuesta-avance" role="progressbar" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + encuesta.paso + '">' +
      '<i style="width:' + Math.round((encuesta.paso / total) * 100) + '%"></i></div>' +
    '<div class="encuesta-paso">Pregunta ' + (encuesta.paso + 1) + ' de ' + total + '</div>' +
    '<h1 class="encuesta-titulo">' + escapar(p.titulo) + '</h1>' +
    (p.ayuda ? '<p class="nota">' + escapar(p.ayuda) + '</p>' : '') +
    '<div class="encuesta-campos">' + camposVisibles(p).map(htmlCampo).join('') + '</div>' +
    '<div class="encuesta-botones">' +
      (encuesta.paso > 0 ? '<button type="button" class="secundario" id="encuesta-atras">Atrás</button>' : '') +
      '<button type="button" id="encuesta-siguiente"' + (pantallaCompleta(p) ? '' : ' disabled') + '>Siguiente</button>' +
    '</div>';
  activarEncuesta(p);
}

function activarEncuesta(p) {
  const caja = $('bienvenida-contenido');
  const refrescar = (repintar) => {
    guardarBorrador();
    if (repintar) { pintarEncuesta(); return; }
    $('encuesta-siguiente').disabled = !pantallaCompleta(p);
  };
  caja.querySelectorAll('button[data-valor]').forEach((b) => b.addEventListener('click', () => {
    const c = p.campos.find((x) => x.clave === b.dataset.campo);
    if (c.tipo === 'varias') {
      const lista = encuesta.r[c.clave] || [];
      encuesta.r[c.clave] = lista.includes(b.dataset.valor) ? lista.filter((x) => x !== b.dataset.valor) : lista.concat(b.dataset.valor);
    } else {
      encuesta.r[c.clave] = b.dataset.valor;
    }
    refrescar(true);   // puede aparecer una pregunta que depende de esta
  }));
  caja.querySelectorAll('button[data-dia]').forEach((b) => b.addEventListener('click', () => {
    const lista = encuesta.r[b.dataset.campo] || [];
    encuesta.r[b.dataset.campo] = lista.includes(b.dataset.dia) ? lista.filter((x) => x !== b.dataset.dia) : lista.concat(b.dataset.dia);
    b.classList.toggle('elegida'); b.setAttribute('aria-pressed', b.classList.contains('elegida'));
    refrescar(false);
  }));
  caja.querySelectorAll('input[data-campo], textarea[data-campo]').forEach((i) => i.addEventListener('input', () => {
    encuesta.r[i.dataset.campo] = i.type === 'number' ? (i.value === '' ? '' : Number(i.value)) : i.value;
    refrescar(false);
  }));
  const atras = $('encuesta-atras');
  if (atras) atras.addEventListener('click', () => { encuesta.paso -= 1; guardarBorrador(); pintarEncuesta(); window.scrollTo(0, 0); });
  $('encuesta-siguiente').addEventListener('click', () => {
    if (!pantallaCompleta(p)) return;
    encuesta.paso += 1; guardarBorrador(); pintarEncuesta(); window.scrollTo(0, 0);
  });
}

// Lo que se manda al robot: solo lo contestado en preguntas que se ven
function respuestasLimpias() {
  const r = {};
  PANTALLAS_ENCUESTA.forEach((p) => camposVisibles(p).forEach((c) => {
    const v = encuesta.r[c.clave];
    if (v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)) r[c.clave] = typeof v === 'string' ? v.trim() : v;
  }));
  return {
    nombre: r.nombre, objetivo: r.objetivo, objetivo_texto: r.objetivo_texto,
    carrera: r.tiene_fecha === 'si' ? { fecha: r.carrera_fecha, distancia: r.carrera_distancia } : null,
    nivel: r.nivel, salidas_semana: r.salidas, lo_mas_largo: r.lo_mas_largo, marca: r.marca,
    historia: (r.ultima_temporada || r.historia) ? { ultima_temporada: r.ultima_temporada, texto: r.historia } : null,
    molestias: r.molestias === 'si' ? (r.molestias_texto || 'sí') : 'no',
    empezar: r.empezar, dias_semana: r.dias_semana, dias_preferidos: r.dias_preferidos || [], momento: r.momento,
    otros_deportes: r.otros_deportes || [], reloj: r.reloj,
    dieta: r.dieta_quiere === 'si' ? { quiere: true, edad: r.edad, peso: r.peso, altura: r.altura, meta: r.meta_dieta,
                                      tener_en_cuenta: r.dieta_tener_en_cuenta, no_como: r.no_como } : { quiere: false },
    algo_mas: r.algo_mas
  };
}

function pintarResumenEncuesta() {
  const r = respuestasLimpias();
  const nombreDe = (clave, valor) => {
    for (const p of PANTALLAS_ENCUESTA) for (const c of p.campos) {
      if (c.clave === clave && c.opciones) { const o = c.opciones.find((x) => x[0] === valor); if (o) return o[1]; }
    }
    return valor;
  };
  const filas = [
    ['Objetivo', r.objetivo === 'otro' ? r.objetivo_texto : nombreDe('objetivo', r.objetivo)],
    ['Fecha', r.carrera ? new Date(r.carrera.fecha + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + nombreDe('carrera_distancia', r.carrera.distancia) : 'Sin fecha'],
    ['Ahora', nombreDe('nivel', r.nivel)],
    ['Empiezas', r.empezar === 'manana' ? 'Mañana mismo' : 'El lunes que viene'],
    ['Entrenar', r.dias_semana + ' días a la semana, ' + nombreDe('momento', r.momento).toLowerCase()],
    ['Dieta', r.dieta.quiere ? 'Sí' : 'No']
  ];
  $('bienvenida-contenido').innerHTML =
    '<div class="encuesta-avance"><i style="width:100%"></i></div>' +
    '<h1 class="encuesta-titulo">¡Listo' + (r.nombre ? ', ' + escapar(r.nombre) : '') + '!</h1>' +
    '<p class="nota">Con esto, el robot te crea un plan a tu medida: tus días, tus horas y tu ritmo. Tarda un par de minutos.</p>' +
    '<div class="tarjeta encuesta-resumen">' + filas.map((f) => '<div><span>' + f[0] + '</span><b>' + escapar(f[1] || '—') + '</b></div>').join('') + '</div>' +
    '<div class="encuesta-botones">' +
      '<button type="button" class="secundario" id="encuesta-atras">Cambiar algo</button>' +
      '<button type="button" id="encuesta-crear">Crear mi plan</button>' +
    '</div>' +
    '<p class="oculto" id="encuesta-error" style="color:var(--rojo)"></p>';
  $('encuesta-atras').addEventListener('click', () => { encuesta.paso = PANTALLAS_ENCUESTA.length - 1; guardarBorrador(); pintarEncuesta(); });
  $('encuesta-crear').addEventListener('click', enviarEncuesta);
}

async function enviarEncuesta() {
  const boton = $('encuesta-crear');
  boton.disabled = true;
  boton.textContent = 'Enviando…';
  try {
    const ruta = 'usuarios/' + usuarioRobot() + '/encuesta.json';
    const previa = await leerSiHay(ruta);
    const r = respuestasLimpias();
    await guardarArchivo(ruta, Object.assign({ _que_es: 'Tus respuestas de la encuesta de bienvenida. Con ellas el robot crea tu plan.',
      _enviada: new Date().toISOString() }, r), previa ? previa.sha : undefined, 'Encuesta de bienvenida');
    if (r.nombre) libreta.escribir('nombre', r.nombre);
    pintarEsperaPlan({ estado: 'preparando', mensaje: 'Despertando al robot…' });
    const bien = await lanzarTarea(TAREA_PLAN, () => {}, false, { usuario: usuarioRobot() }, 8);
    libreta.borrar('encuestaBorrador');
    await recargarRobot();
    if (!bien && datosRobot && !datosRobot.plan) pintarEsperaPlan(datosRobot.planEstado || { estado: 'error', mensaje: 'El robot ha tenido un problema. Prueba otra vez en un rato.' });
  } catch (e) {
    if ($('encuesta-error')) {        // no llegó a guardarse: sigues en el resumen
      boton.disabled = false;
      boton.textContent = 'Crear mi plan';
      $('encuesta-error').textContent = e.message;
      $('encuesta-error').classList.remove('oculto');
    } else {                          // la encuesta está guardada; falló despertar al robot
      pintarEsperaPlan({ estado: 'error', mensaje: 'Tus respuestas están guardadas, pero no he podido despertar al robot: ' + e.message });
    }
  }
}

// Mientras el robot crea el plan (o si lo va a hacer Claude a mano)
let esperaPlan = null;
function pintarEsperaPlan(estado) {
  const e = estado || {};
  const textos = {
    preparando: ['Creando tu plan', 'El robot está preparando tu plan con tus respuestas. Tarda un par de minutos: puedes dejar la app y volver.'],
    esperando: ['Tu plan está en camino', 'Tus respuestas han llegado. Tu plan lo está preparando Claude y te aparecerá aquí en cuanto esté.'],
    error: ['No se ha podido crear tu plan', e.mensaje || 'Algo ha fallado. Prueba otra vez en un rato.']
  };
  const [titulo, texto] = textos[e.estado] || textos.preparando;
  $('bienvenida-contenido').innerHTML =
    '<div class="espera-plan">' +
      '<div class="espera-logo' + (e.estado === 'error' ? ' quieto' : '') + '" aria-hidden="true">' + '<img src="icon-192.png?v=' + VERSION + '" alt="">' + '</div>' +
      '<h1 class="encuesta-titulo">' + titulo + '</h1>' +
      '<p class="nota">' + escapar(e.estado === 'preparando' && e.mensaje && e.mensaje !== 'Despertando al robot…' ? e.mensaje : texto) + '</p>' +
      '<div class="encuesta-botones">' +
        (e.estado === 'error' ? '<button type="button" id="espera-reintentar">Intentarlo otra vez</button>' : '<button type="button" class="secundario" id="espera-mirar">Mirar si ya está</button>') +
      '</div>' +
      '<button type="button" class="enlace" id="espera-cambiar">Cambiar mis respuestas</button>' +
    '</div>';
  const mirar = $('espera-mirar');
  if (mirar) mirar.addEventListener('click', async () => { mirar.disabled = true; mirar.textContent = 'Mirando…'; await recargarRobot(); });
  const reintentar = $('espera-reintentar');
  if (reintentar) reintentar.addEventListener('click', async () => {
    reintentar.disabled = true;
    pintarEsperaPlan({ estado: 'preparando' });
    try { await lanzarTarea(TAREA_PLAN, () => {}, false, { usuario: usuarioRobot() }, 8); } catch (err) { /* lo dirá el estado */ }
    await recargarRobot();
  });
  $('espera-cambiar').addEventListener('click', () => {
    const r = (datosRobot && datosRobot.encuesta) || {};
    encuesta = { paso: 0, r: Object.assign({}, encuesta.r, r.nombre ? { nombre: r.nombre } : {}) };
    pintarEncuesta();
  });
  // Mientras se prepara, la app vuelve a mirar sola cada 30 segundos
  clearTimeout(esperaPlan);
  if (e.estado === 'preparando' || e.estado === 'esperando') {
    esperaPlan = setTimeout(() => { if ($('pantalla-bienvenida').classList.contains('activa')) recargarRobot(); }, 30000);
  }
}

// La entrada: la llama recargarRobot() cuando tu caja aún no tiene plan
function mostrarBienvenida() {
  document.querySelector('.barra').classList.add('oculto');
  irA('bienvenida');
  if (datosRobot && datosRobot.encuesta && datosRobot.planEstado) {
    pintarEsperaPlan(datosRobot.planEstado);
    return;
  }
  cargarBorrador();
  if (!encuesta.r.nombre && libreta.leer('nombre')) encuesta.r.nombre = libreta.leer('nombre');
  if (encuesta.paso === 0 && !Object.keys(encuesta.r).length) { pintarPortada(); return; }
  pintarEncuesta();
}

function pintarPortada() {
  $('bienvenida-contenido').innerHTML =
    '<div class="espera-plan portada">' +
      '<div class="espera-logo" aria-hidden="true">' + '<img src="icon-192.png?v=' + VERSION + '" alt="">' + '</div>' +
      '<h1 class="encuesta-titulo">Hola, te damos la bienvenida a Impulso</h1>' +
      '<p class="nota">Te haré unas preguntas para crear tu plan de entrenamiento a tu medida. Son dos minutos y puedes dejarlo a medias y seguir luego.</p>' +
      '<div class="encuesta-botones"><button type="button" id="portada-empezar">Empezar</button></div>' +
    '</div>';
  $('portada-empezar').addEventListener('click', () => { encuesta.paso = 0; pintarEncuesta(); });
}

// Al llegar el plan: fuera la bienvenida y a Hoy
function salirDeBienvenida() {
  clearTimeout(esperaPlan);
  libreta.borrar('encuestaBorrador');
  document.querySelector('.barra').classList.remove('oculto');
  if ($('pantalla-bienvenida').classList.contains('activa')) {
    irA('hoy');
    tostada('¡Tu plan está listo! Aquí tienes tu día.');
  }
}
