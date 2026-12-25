// =============================================================
//  PANTALLA HOY
//  Con la libreta del robot dibuja tu día: los tres círculos (cómo va
//  la semana y los días que faltan), tu turno, las sesiones con su hora,
//  el botón para mandar la carrera al reloj, lo que comes hoy y los
//  botones para apuntar cómo fue.
// =============================================================

const ESTADOS = {
  'hecho': 'Hecho ✓',
  'me-costo': 'Me costó',
  'posponer': 'Pospuesta',
  'fallo': 'Fallo',
  'molestia': 'Molestia'
};
// Por qué no salió una sesión (al marcar «Fallo»)
const MOTIVOS_FALLO = {
  'molestia': { icono: '🩹', texto: 'Molestia o dolor' },
  'cansancio': { icono: '🔋', texto: 'Cansancio' },
  'tiempo': { icono: '⏱️', texto: 'Sin tiempo' },
  'otro': { icono: '💬', texto: 'Otro motivo' }
};
let datosRobot = null; // lo último que leímos de la caja

function fechaISO(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function esDescanso(t) { return !t || t.trim().toLowerCase().startsWith('descanso'); }
function escapar(t) {
  return String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function diasParaCarrera() {
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const meta = new Date(datosRobot.perfil.carrera.fecha + 'T00:00:00');
  return Math.max(0, Math.round((meta - hoy) / 86400000));
}

// El tercer círculo: días a tu carrera (si tienes una con fecha) o la semana del plan en la que vas
function tercerMarcador() {
  const p = datosRobot && datosRobot.perfil;
  // Sin conexión no se inventa ninguna fecha
  if (!datosRobot) return { valor: '–', prop: 0, etiqueta: 'Tu objetivo', frase: 'Tu objetivo: sin datos todavía' };
  if (p.carrera && p.carrera.fecha) {
    const dias = diasParaCarrera();
    const distancia = p.carrera.distancia || '10K';
    const inicio = datosRobot.plan.inicio ? new Date(datosRobot.plan.inicio + 'T00:00:00') : null;
    const total = inicio ? Math.max(1, Math.round((new Date(p.carrera.fecha + 'T00:00:00') - inicio) / 86400000)) : 112;
    return { valor: dias, prop: 1 - dias / total, etiqueta: 'Días al ' + distancia, frase: 'Faltan ' + dias + ' días para el ' + distancia };
  }
  const plan = datosRobot.plan;
  const { semana } = buscarDia(plan, fechaISO(new Date()));
  // La «semana 0» de arranque (si empezaste antes del lunes) no cuenta en el total
  const n = semana ? semana.semana : 0, total = plan.semanas.filter((s) => s.semana >= 1).length + (plan.semanas_sin_fecha || []).length;
  if (semana && semana.semana === 0) return { valor: '0/' + total, prop: 0.02, etiqueta: 'Arranque', frase: 'Estás en tu semana de arranque: el lunes empieza la semana 1 de ' + total };
  return { valor: n + '/' + total, prop: total ? n / total : 0, etiqueta: 'Semana del plan', frase: 'Vas por la semana ' + n + ' de ' + total };
}

function saludo() {
  const h = new Date().getHours();
  const base = h >= 6 && h < 13 ? 'Buenos días' : (h >= 13 && h < 21 ? 'Buenas tardes' : 'Buenas noches');
  const nombre = libreta.leer('nombre') || (datosRobot && datosRobot.perfil.nombre);
  return nombre ? base + ', ' + nombre : base;
}

// Busca el día en la libreta → { semana, entrada } o nulos
function buscarDia(plan, iso) {
  for (const semana of plan.semanas) {
    for (const entrada of semana.dias) {
      if (entrada.fecha === iso) return { semana, entrada };
    }
  }
  return { semana: null, entrada: null };
}

// Las horas salen de tu perfil en el robot (usuarios/<tú>/perfil.json)
function horarios() {
  const h = (datosRobot && datosRobot.perfil && datosRobot.perfil.horarios) || {};
  return {
    gimnasio: h.gimnasio || '12:30',
    carrera: h.carrera || '17:00',
    nocheCarrera: h.carrera_dia_de_noche || '16:30',
    tirada: h.tirada_larga || '16:00',
    padel: h.padel || 'Tarde',
    padelDuracion: h.padel_duracion || '1 h 30'
  };
}

// Quita de un texto las horas que ya enseñamos aparte: "Pull (12:30)" → "Pull"
function limpiar(t) { return t.replace(/\s*\((tarde|12:30)\)/gi, '').trim(); }

// Cómo es de verdad un día según vuestros calendarios (lo prepara el robot cada 2 horas).
// null si el robot aún no lo ha preparado: entonces la app usa solo tu plan.
function diaReal(iso) {
  const d = datosRobot && datosRobot.dias && datosRobot.dias.dias;
  return (d && d[iso]) || null;
}

// Las sesiones de un día: las del robot (ya ajustadas a tu turno de verdad) o, si no hay, las del plan
function sesionesDelDia(entrada) {
  const lista = [];
  if (!entrada) return lista;
  const real = diaReal(entrada.fecha);
  if (real) return real.td ? lista : real.sesiones.map((s) => Object.assign({}, s));
  if (entrada.turno_previsto.toUpperCase().startsWith('TD')) return lista;
  const h = horarios();
  if (!esDescanso(entrada.gimnasio)) {
    lista.push({ clave: 'gimnasio', nombre: 'Gimnasio', detalle: limpiar(entrada.gimnasio), hora: h.gimnasio,
                 cuenta: !/solo si/i.test(entrada.gimnasio) });
  }
  const c = entrada.carrera;
  if (/^pádel/i.test(c)) {
    lista.push({ clave: 'padel', nombre: 'Pádel', detalle: c.replace(/^pádel,?\s*/i, '') || h.padelDuracion, hora: h.padel, cuenta: true });
  } else if (!esDescanso(c)) {
    const opcional = /^opcional/i.test(c);
    const hora = /tirada/i.test(c) ? h.tirada : (/noche/i.test(entrada.turno_previsto) ? h.nocheCarrera : h.carrera);
    lista.push({ clave: 'carrera', nombre: opcional ? 'Carrera opcional' : 'Carrera', detalle: limpiar(c), hora, cuenta: !opcional });
  }
  // En orden de hora: el pádel de las 9:30 va antes que el gimnasio de las 12:30
  const minutos = (hora) => { const m = /^(\d{1,2}):(\d{2})$/.exec(hora); return m ? +m[1] * 60 + +m[2] : 15 * 60; };
  return lista.sort((a, b) => minutos(a.hora) - minutos(b.hora));
}

function entradaDe(diario, iso, clave) {
  return diario.find((d) => d.fecha === iso && d.sesion === clave) || null;
}

function estadoDe(diario, iso, clave) {
  const e = entradaDe(diario, iso, clave);
  return e ? e.estado : null;
}

// Lo que registró tu reloj, en una línea: '⌚ 6,01 km · 5:53/km · pulso 158'
function lineaReloj(g) {
  const partes = [];
  const dur = g.minutos >= 60 ? Math.floor(g.minutos / 60) + ' h' + (g.minutos % 60 ? ' ' + String(g.minutos % 60).padStart(2, '0') + ' min' : '') : g.minutos + ' min';
  if (g.km) partes.push(String(g.km).replace('.', ',') + ' km'); else if (g.minutos) partes.push(dur);
  if (g.ritmo) partes.push(g.ritmo + '/km'); else if (g.km && g.minutos) partes.push(dur);
  if (g.pulso_medio) partes.push('pulso ' + g.pulso_medio);
  return '⌚ ' + partes.join(' · ');
}

// Las actividades del reloj que no estaban en el plan
function extrasDe(diario, iso) {
  return diario.filter((d) => d.fecha === iso && d.estado === 'extra' && d.garmin);
}

// Sesiones hechas / previstas en la semana de hoy
function cuentaSemana(semana, diario) {
  if (!semana) return { hechas: 0, total: 0 };
  let hechas = 0, total = 0;
  // Entran todas las sesiones posibles del plan, también las «solo si…» y las opcionales.
  // Salen las que se han movido, recortado o no caben por tu turno.
  semana.dias.forEach((d) => sesionesDelDia(d).filter((s) => s.cuenta || !['movida', 'recortada', 'no-entra'].includes(s.estado)).forEach((s) => {
    total++;
    const est = estadoDe(diario, d.fecha, s.clave);
    if (est === 'hecho' || est === 'me-costo') hechas++;
  }));
  // Lo que tu reloj apuntó y no estaba en el plan también es una sesión de la semana
  semana.dias.forEach((d) => { const n = extrasDe(diario, d.fecha).length; hechas += n; total += n; });
  return { hechas, total };
}

// Días seguidos cumpliendo el plan (desde que empezaste a usar el diario)
function racha(plan, diario) {
  if (!diario.length) return 0;
  const primera = diario.map((d) => d.fecha).sort()[0];
  let dias = 0;
  const d = new Date(); d.setHours(0, 0, 0, 0);
  const hoyIso = fechaISO(d);
  for (let i = 0; i < 400; i++) {
    const iso = fechaISO(d);
    if (iso < primera) break;
    const { entrada } = buscarDia(plan, iso);
    const tocaban = sesionesDelDia(entrada).filter((s) => s.cuenta);
    const cumplido = tocaban.every((s) => ['hecho', 'me-costo'].includes(estadoDe(diario, iso, s.clave)));
    if (cumplido) dias++;
    else if (iso !== hoyIso) break; // hoy aún puede completarse: no corta la racha
    d.setDate(d.getDate() - 1);
  }
  return dias;
}

// Una explicación corta según el turno (las reglas de tu plan)
function porQueHoy(entrada, perfil) {
  const t = (entrada && entrada.turno_previsto || '').toLowerCase();
  if (t.includes('saliente')) return 'Sales de una noche: duerme primero. El gimnasio de las 12:30 solo si has dormido al menos 3 horas.';
  if (t.includes('noche')) return 'Esta noche tienes turno: si corres, termina antes de las ' + perfil.horarios.noche_carrera_termina_antes_de + ' para cenar con calma.';
  if (t.startsWith('día')) return 'Hoy tienes turno de día: lo importante es descansar bien.';
  return '';
}

// ------------------------------------------------------------
// KILÓMETROS de carrera previstos y hechos (Semana y Progreso)
// ------------------------------------------------------------
function kmDeTexto(t) {
  const kms = (String(t).match(/(\d+(?:,\d+)?)\s*km/gi) || []).map((k) => parseFloat(k.replace(',', '.')));
  return kms.length ? Math.max(...kms) : 0;
}

// Km de carrera previstos y hechos en una semana del plan
function kmSemana(semana, diario) {
  let previstos = 0, hechos = 0;
  (semana ? semana.dias : []).forEach((d) => {
    sesionesDelDia(d).filter((s) => s.clave === 'carrera' && s.cuenta && !['no-entra', 'movida', 'recortada'].includes(s.estado))
      .forEach((s) => { previstos += kmDeTexto(s.detalle); });
    diario.filter((x) => x.fecha === d.fecha && x.garmin && x.garmin.km).forEach((x) => { hechos += x.garmin.km; });
  });
  return { previstos: Math.round(previstos), hechos: Math.round(hechos * 10) / 10 };
}

// Los tres círculos de arriba: sesiones de la semana, días de racha y días al 10K.
// Al tocarlos te llevan a Progreso.
function pintarMarcadores(semana) {
  const tercero = tercerMarcador();
  let sesiones = '–', propSes = 0, textoRacha = '–', propRacha = 0;
  if (datosRobot) {
    const s = semana || buscarDia(datosRobot.plan, fechaISO(new Date())).semana;
    const c = cuentaSemana(s, datosRobot.diario);
    sesiones = c.hechas + '/' + c.total;
    propSes = c.total ? c.hechas / c.total : 0;
    const r = racha(datosRobot.plan, datosRobot.diario);
    textoRacha = r;
    propRacha = Math.min(1, r / 14);
  }
  $('marcadores').setAttribute('aria-label', 'Sesiones de la semana: ' + sesiones + '. Días de racha: ' + textoRacha +
    '. ' + tercero.frase + '. Toca para ver tu progreso');
  $('marcadores').innerHTML =
    '<div class="marcador">' + anillo(sesiones, propSes, 'var(--acento)') + '<div class="etiqueta">Sesiones semana</div></div>' +
    '<div class="marcador">' + anillo(textoRacha, propRacha, 'var(--menta)') + '<div class="etiqueta">Días de racha</div></div>' +
    '<div class="marcador">' + anillo(tercero.valor, tercero.prop, 'var(--azul)') + '<div class="etiqueta">' + escapar(tercero.etiqueta) + '</div></div>';
}

// ------------------------------------------------------------
// LO QUE COMES HOY: calorías y macros según tu día de verdad
// ------------------------------------------------------------
function htmlMacros(d) {
  // Cada barra: qué parte de las calorías del día viene de esa macro
  const kcal = d.proteina * 4 + d.hidratos * 4 + d.grasa * 9;
  const parte = (g, k) => Math.round((g * k / kcal) * 100) + '%';
  return '<div class="dieta-macros">' +
    '<div class="macro"><b>' + d.proteina + ' g</b><span>proteína</span><i style="--parte:' + parte(d.proteina, 4) + ';--color:var(--acento)"></i></div>' +
    '<div class="macro"><b>' + d.hidratos + ' g</b><span>hidratos</span><i style="--parte:' + parte(d.hidratos, 4) + ';--color:var(--amarillo)"></i></div>' +
    '<div class="macro"><b>' + d.grasa + ' g</b><span>grasa</span><i style="--parte:' + parte(d.grasa, 9) + ';--color:var(--azul)"></i></div>' +
    '</div>';
}

// Calorías del día, sus macros y si se ha ajustado a tu día (en Hoy y en la ficha de cada día)
function htmlCuerpoDieta(d, entrada) {
  return '<div class="dieta-fila"><div class="nota">' + (d ? 'Día de ' + escapar(d.nombre.toLowerCase()) : 'Según tu plan') + '</div>' +
    '<div class="dieta-kcal">' + escapar(d ? d.kcal : entrada.kcal) + '<small>kcal</small></div></div>' +
    (d ? htmlMacros(d) : '') +
    (d && d.ajustada && entrada && entrada.kcal ? '<div class="nota">Ajustada a tu día: el plan decía ' + escapar(entrada.kcal) + ' kcal.</div>' : '');
}

// El menú que hayas creado para un día (usuarios/<tú>/menus.json → dias[AAAA-MM-DD]), o null.
// Lo escribe «Mi cocina»: { comidas: [{ momento: 'Desayuno', plato: '…', kcal: 450 }, …] }
function menuDelDia(iso) {
  const m = datosRobot && datosRobot.menus && datosRobot.menus.dias && datosRobot.menus.dias[iso];
  return m && Array.isArray(m.comidas) && m.comidas.length ? m : null;
}

// Las comidas del menú; si aún no hay menú, lo dice y deja el botón para crearlo
// Lo que lleva cada plato y cuánto («Pechuga de pollo … 150 g»): no es lo mismo
// una boloñesa con 100 g de carne que con 1 kg
function htmlIngredientes(lista) {
  if (!Array.isArray(lista) || !lista.length) return '';
  return '<ul class="ingredientes">' + lista.map((i) => {
    const nombre = String(i.nombre || '');
    return '<li><span>' + escapar(nombre.charAt(0).toUpperCase() + nombre.slice(1)) + '</span>' +
      '<b>' + escapar(cantidadBonita(i)) + '</b></li>';
  }).join('') + '</ul>';
}

function htmlMenu(iso, cuando) {
  const menu = menuDelDia(iso);
  if (!menu) {
    return '<div class="dieta-menu vacio"><div class="nota">Aún no has creado el menú de ' + (cuando || 'este día') + '.</div>' + botonMenu(iso) + '</div>';
  }
  return '<div class="dieta-menu"><div class="nota menu-para">Cantidades para 1 persona, en crudo.</div>' + menu.comidas.map((c) =>
    '<div class="comida"><div class="momento">' + escapar(c.momento || '') + (c.kcal ? '<span class="kcal"> · ' + escapar(c.kcal) + ' kcal</span>' : '') + '</div>' +
    '<div class="plato">' + escapar(c.plato || '') + '</div>' +
    htmlIngredientes(c.ingredientes) +
    (c.preparacion ? '<div class="preparacion">' + escapar(c.preparacion) + '</div>' : '') + '</div>'
  ).join('') +
  (iso >= fechaISO(new Date()) && robotPiensa() ? '<button class="enlace otro-menu" data-menu="' + iso + '">¿No te apetece? Hacer otro menú</button>' : '') +
  '</div>';
}

const FLECHA_ABRIR = '<svg class="flecha-abrir" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

function pintarDietaHoy() {
  const caja = $('hoy-dieta');
  if (!datosRobot) { caja.innerHTML = ''; return; }
  const iso = fechaISO(new Date());
  const { entrada } = buscarDia(datosRobot.plan, iso);
  const real = diaReal(iso);
  const d = real && real.dieta;
  if (!d && !(entrada && entrada.kcal)) { caja.innerHTML = ''; return; }
  const abierta = caja.dataset.abierta === iso;   // se queda abierta si la app se repinta
  // Toda la tarjeta se toca: se despliega el menú del día (si lo has creado)
  caja.innerHTML = '<div class="tarjeta dieta-dia desplegable' + (abierta ? ' abierta' : '') + '" role="button" tabindex="0" aria-expanded="' + abierta + '">' +
    '<div class="dieta-cabeza"><h2>Lo que comes hoy</h2><span class="dieta-abrir">' + (menuDelDia(iso) ? 'Ver menú' : 'Menú') + FLECHA_ABRIR + '</span></div>' +
    htmlCuerpoDieta(d, entrada) +
    '<div class="dieta-desplegada">' + htmlMenu(iso, 'hoy') + '</div>' +
    '</div>';
  const tarjeta = caja.firstElementChild;
  activarBotonesMenu(tarjeta);
  const alternar = () => {
    const ahora = !tarjeta.classList.contains('abierta');
    tarjeta.classList.toggle('abierta', ahora);
    tarjeta.setAttribute('aria-expanded', ahora);
    if (ahora) caja.dataset.abierta = iso; else delete caja.dataset.abierta;
  };
  tarjeta.addEventListener('click', (e) => { if (!e.target.closest('button')) alternar(); });
  tarjeta.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target === tarjeta) { e.preventDefault(); alternar(); }
  });
}

// ------------------------------------------------------------
// TU CARRERA, AL RELOJ (por intervals.icu)
// El robot manda solo las carreras de los próximos 7 días. Si ya está
// en tu reloj, sale «En tu reloj»; si no (por ejemplo, porque acaba de
// cambiar), el botón «Enviar a Garmin» se la pide al robot al momento.
// Las que quedan más lejos dicen qué día llegarán solas («Llega a tu reloj el vie 18»).
// ------------------------------------------------------------
const ICONO_RELOJ = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 6 10 2h4l1 4M9 18l1 4h4l1-4M12 9.5V12l1.5 1.5"/></svg>';

function htmlReloj(s, iso) {
  if (s.clave !== 'carrera' || s.cuenta === false || !datosRobot) return '';
  if (!datosRobot.perfil.intervals) return '';   // sin intervals.icu en tu perfil, nada va a tu reloj
  const limite = new Date(); limite.setDate(limite.getDate() + 6);
  if (iso < fechaISO(new Date())) return '';
  if (iso > fechaISO(limite)) {
    // Aún queda más de una semana: el robot la manda sola 6 días antes
    const llega = new Date(iso + 'T12:00:00'); llega.setDate(llega.getDate() - 6);
    const texto = llega.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' }).replace('.', '');
    return '<div class="chip-reloj pronto">' + ICONO_RELOJ + 'Llega a tu reloj el ' + escapar(texto) + '</div>';
  }
  const r = datosRobot.reloj && datosRobot.reloj.entrenos && datosRobot.reloj.entrenos[iso];
  if (r && r.detalle === s.detalle) return '<div class="chip-reloj">' + ICONO_RELOJ + 'En tu reloj</div>';
  return '<button class="boton-reloj" data-reloj="' + iso + '">' + ICONO_RELOJ + '<span>Enviar a Garmin</span></button>';
}

function activarBotonesReloj(contenedor) {
  contenedor.querySelectorAll('[data-reloj]').forEach((b) => b.addEventListener('click', () => enviarAlReloj(b)));
}

async function enviarAlReloj(boton) {
  const iso = boton.dataset.reloj;
  document.querySelectorAll('[data-reloj]').forEach((b) => { b.disabled = true; });
  boton.querySelector('span').textContent = 'Mandándolo a tu reloj…';
  boton.classList.add('girando');
  try {
    const bien = await lanzarTarea(TAREA_RELOJ, () => {});
    await recargarRobot();
    if ($('velo-dia') && $('velo-dia').classList.contains('visible')) abrirDia(iso);
    const r = datosRobot && datosRobot.reloj && datosRobot.reloj.entrenos && datosRobot.reloj.entrenos[iso];
    if (bien && r) tostada('Ya está en intervals.icu. Abre Garmin Connect y desliza hacia abajo para que llegue al reloj.');
    else alert('El robot no ha podido mandarlo. Prueba otra vez en un rato.');
  } catch (e) {
    alert('No se ha podido mandar: ' + e.message);
    pintarDia();
  }
}

function filaLinea(hora, color, contenido, extraClase) {
  return '<div class="fila-dia ' + (extraClase || '') + '"><div class="hora">' + hora + '</div>' +
    '<div class="punto-dia" style="background:' + color + '"></div><div class="bloque">' + contenido + '</div></div>';
}

// Una sesión en la línea del día, con sus botones (o cómo fue, si ya está apuntada)
function filaSesion(s, iso) {
  const entrada = entradaDe(datosRobot.diario, iso, s.clave);
  const est = entrada ? entrada.estado : null;
  // movida = la has pasado a otro día; recortada = la quitó el tope de carga (para no lesionarte)
  const noEntra = ['no-entra', 'movida', 'recortada'].includes(s.estado);
  let pie = '';
  if (entrada && entrada.garmin) {
    // Apuntada por tu reloj: «Completado» o «Completado · excedido en 1 km»…
    const exacto = !entrada.comparacion || entrada.comparacion === 'Completado';
    const texto = est === 'hecho' ? (entrada.comparacion || 'Completado') + (exacto ? ' ✓' : '') : ESTADOS[est] + ' · ' + (entrada.comparacion || 'Completado');
    pie = '<div class="chip-estado' + (exacto ? '' : ' distinto') + '">' + escapar(texto) + '</div>' +
      '<div class="dato-reloj">' + escapar(lineaReloj(entrada.garmin)) + '</div>' +
      (entrada.notas || []).map((n) => '<div class="motivo-sesion">' + escapar(n) + '</div>').join('');
  } else if (est) {
    const motivo = entrada.motivo && MOTIVOS_FALLO[entrada.motivo] ? ' · ' + MOTIVOS_FALLO[entrada.motivo].texto : '';
    const clase = est === 'fallo' || est === 'molestia' ? ' fallo' : (est === 'posponer' ? ' pospuesta' : '');
    pie = '<div class="chip-estado' + clase + '">' + escapar(ESTADOS[est] + motivo) + '</div>' +
      (est === 'posponer' || est === 'fallo' ? htmlDestino(iso, s) : '');
  } else if (!noEntra) {
    // La carrera, a tu reloj; y tres botones: Hecho, Fallo (te pregunta por qué)
    // y Pospuesto (el robot le busca hueco)
    pie = htmlReloj(s, iso) + '<div class="botones-sesion">' +
      '<button data-sesion="' + s.clave + '" data-estado="hecho">Hecho</button>' +
      '<button class="secundario fallo" data-sesion="' + s.clave + '" data-estado="fallo" data-nombre="' + escapar(s.nombre + ' · ' + s.detalle) + '">Fallo</button>' +
      '<button class="secundario" data-sesion="' + s.clave + '" data-estado="posponer">Pospuesto</button>' +
      '</div>';
  }
  const motivo = s.motivo ? '<div class="motivo-sesion' + (s.desde || s.estado === 'movida' ? ' movida' : '') + (s.recorte || s.estado === 'recortada' ? ' recorte' : '') + '">' + escapar(s.motivo) + '</div>' : '';
  return filaLinea(s.hora, est || noEntra ? 'var(--tenue)' : (s.estado === 'mover' ? 'var(--aviso)' : 'var(--acento)'),
    '<div class="bloque-sesion' + (est ? ' hecha' : '') + (noEntra ? ' no-entra' : '') + '">' +
    '<div class="nombre">' + s.nombre + '</div><div class="detalle">' + escapar(s.detalle) + '</div>' + motivo + pie + '</div>');
}

// Lo que registró tu reloj fuera del plan
function filasExtras(iso) {
  return extrasDe(datosRobot.diario, iso).map((d) => filaLinea(d.garmin.hora, 'var(--libre)',
    '<div class="bloque-sesion extra"><div class="nombre">Extra · ' + escapar(d.garmin.que) + '</div>' +
    '<div class="dato-reloj">' + escapar(lineaReloj(d.garmin)) + '</div></div>')).join('');
}

// Las frases del robot hablan de «hoy». Para otro día: «Hoy libras.» → «Libras.»
function paraOtroDia(texto) {
  return texto.replace(/\bmañana\b/g, 'al día siguiente')
    .replace(/^Hoy (\S)/, (m, letra) => letra.toUpperCase())
    .replace(/\bEsta noche\b/g, 'Esa noche')
    .replace(/\bhoy\b/gi, 'ese día');
}

// Tu día según vuestros calendarios (cuando el robot ya lo ha preparado).
// etiqueta = lo que sale a la izquierda de la primera fila («Hoy» en la pantalla Hoy)
// «Ana trabaja desde las 20:30» / «… hasta las 8:30 y desde las 20:30»
function textoPareja(p) { return p.etiqueta + ' ' + p.tramos.join(' y '); }
// Cómo se llama a tu pareja en las frases («tu pareja», «Ana»…)
function nombrePareja() {
  const c = ((datosRobot && datosRobot.perfil && datosRobot.perfil.calendarios) || []).find((x) => x.papel === 'pareja');
  return (c && c.de) || 'tu pareja';
}

function htmlDiaReal(real, iso, etiqueta) {
  const esHoy = iso === fechaISO(new Date());
  const frase = (t) => escapar(esHoy ? t : paraOtroDia(t));
  const colorTurno = real.td && real.turno === 'Libre' ? 'bebe' : (real.turno === 'Libre' ? 'libre' : 'noche');
  let html = filaLinea(etiqueta === undefined ? 'Hoy' : etiqueta, 'var(--' + colorTurno + ')', '<div class="bloque-' + colorTurno + '">' + frase(real.frase) + '</div>');
  if (real.cambio) html += filaLinea('', 'var(--noche)', '<div class="bloque-cambio">' + frase(real.cambio) + '</div>');
  // Cuándo trabaja tu pareja (si su calendario lo comparte): «Ana trabaja desde las 20:30»
  if (real.pareja && ((real.pareja.tramos || []).length || (real.pareja.eventos || []).length)) {
    const p = real.pareja;
    html += filaLinea('', 'var(--bebe)', '<div class="bloque-pareja">' +
      ((p.tramos || []).length ? '<div>' + escapar(textoPareja(p)) + '</div>' : '') +
      ((p.eventos || []).length ? '<div class="pareja-eventos"><b>' + escapar((p.de || nombrePareja()) + ' tiene') + '</b>' +
        p.eventos.map((e) => '<div>' + escapar(e) + '</div>').join('') + '</div>' : '') + '</div>');
  }
  if (real.td && real.turno !== 'Libre') {
    html += filaLinea('', 'var(--bebe)', '<div class="bloque-bebe">Además ' + escapar(nombrePareja()) + ' está de guardia. Descanso total de entreno.</div>');
  }
  if (!real.td) {
    real.sesiones.forEach((s) => { html += filaSesion(s, iso); });
    if (!real.sesiones.length) html += filaLinea('', 'var(--tenue)', '<div class="bloque-libre">' + (esHoy ? 'Hoy toca descanso' : 'Toca descanso') + '</div>');
  }
  html += filasExtras(iso);
  if (real.cierre) html += filaLinea('', 'var(--tenue)', '<div class="bloque-cierre">' + frase(real.cierre) + '</div>');
  if (real.agenda && real.agenda.length) {
    html += filaLinea('', 'var(--tenue)', '<div class="bloque-agenda"><b>También tienes</b>' +
      real.agenda.map((a) => '<div>' + escapar(a) + '</div>').join('') + '</div>');
  }
  return html;
}

// Tu día solo con el plan (cuando el robot aún no lo ha preparado con los calendarios)
function htmlDiaPlan(entrada, iso, turno) {
  if (turno.toUpperCase().startsWith('TD')) {
    return filaLinea('Todo el día', 'var(--bebe)', '<div class="bloque-bebe">Día con el bebé · descanso total</div>');
  }
  let html = '';
  if (/saliente/i.test(turno)) html += filaLinea('8:30', 'var(--noche)', '<div class="bloque-noche">Sales de la noche: duerme primero</div>');
  if (/^libre/i.test(turno)) html += filaLinea('Mañana', 'var(--libre)', '<div class="bloque-libre">Día libre' + (/festivo/i.test(turno) ? ' · festivo' : '') + '</div>');
  if (/^día/i.test(turno)) html += filaLinea('8:30', 'var(--noche)', '<div class="bloque-noche">Turno de día · hasta las 20:30</div>');

  sesionesDelDia(entrada).forEach((s) => { html += filaSesion(s, iso); });
  html += filasExtras(iso);
  if (!sesionesDelDia(entrada).length) {
    html += filaLinea('', 'var(--tenue)', '<div class="bloque-libre">' + (iso === fechaISO(new Date()) ? 'Hoy toca descanso' : 'Toca descanso') + '</div>');
  }
  if (/noche/i.test(turno)) html += filaLinea('20:30', 'var(--noche)', '<div class="bloque-noche">Turno de noche · hasta las 8:30</div>');
  return html;
}

function pintarDia() {
  const caja = $('hoy-dia');
  $('boton-actualizar').classList.toggle('oculto', !conectado());
  if (!conectado()) {
    $('hoy-nota').textContent = 'Sin conectar';
    caja.innerHTML = '<div class="tarjeta tarjeta-vacia"><p><b style="color:var(--texto)">Aquí verás tu día.</b></p>' +
      '<p>Conecta la app con tu robot en Ajustes para ver tu turno y tus sesiones.</p>' +
      '<button class="secundario" onclick="irA(\'ajustes\')">Ir a Ajustes</button></div>';
    return;
  }
  if (!datosRobot) {
    caja.innerHTML = '<div class="tarjeta"><p>Leyendo tu libreta…</p></div>';
    return;
  }
  const iso = fechaISO(new Date());
  const { semana, entrada } = buscarDia(datosRobot.plan, iso);
  const real = diaReal(iso);
  const ultima = libreta.leer('ultimaActualizacion');
  $('hoy-nota').textContent = ultima && libreta.leer('ultimaActualizacionDia') === iso ? 'Actualizado ' + ultima
    : (real ? 'Plan + calendarios' : 'De tu libreta');
  if (!entrada) {
    const inicio = datosRobot.plan.inicio;
    if (inicio && fechaISO(new Date()) < inicio) {
      // Un plan recién creado empieza el lunes: hasta entonces, nada que hacer
      const d = new Date(inicio + 'T12:00:00');
      caja.innerHTML = '<div class="tarjeta"><p style="color:var(--texto)"><b>Tu plan empieza el ' +
        escapar(d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })) + '.</b></p>' +
        '<p>Hasta entonces, descansa o sal a andar. En Semana ya puedes ver tus primeros entrenos.</p>' +
        '<button class="secundario" onclick="irA(\'semana\')">Ver mi primera semana</button></div>';
      return;
    }
    caja.innerHTML = '<div class="tarjeta tarjeta-vacia"><p>Esta semana aún no tiene días asignados. La colocaremos con tu calendario.</p></div>';
    return;
  }

  let html = '';
  const turno = real ? (real.td && real.turno === 'Libre' ? 'TD' : real.turno) : entrada.turno_previsto;
  if (real) {
    html = htmlDiaReal(real, iso);
  } else if (turno.toUpperCase().startsWith('TD')) {
    html += filaLinea('Todo el día', 'var(--bebe)', '<div class="bloque-bebe">Día con el bebé · descanso total</div>');
  } else {
    html += htmlDiaPlan(entrada, iso, turno);
  }

  const razon = turno.toUpperCase().startsWith('TD') || (real && real.td) ? '' : porQueHoy({ turno_previsto: turno }, datosRobot.perfil);
  if (razon) html += '<div class="tarjeta porque"><b>Por qué hoy:</b> ' + razon + '</div>';
  if (semana && semana.notas && semana.notas.length) {
    html += '<div class="tarjeta"><p><b style="color:var(--texto)">Semana ' + semana.semana + ' · ' + escapar(semana.fase) + '</b></p><p>' + escapar(semana.notas[0]) + '</p></div>';
  }
  caja.innerHTML = '<div class="linea-dia">' + html + '</div>';

  caja.querySelectorAll('[data-estado]').forEach((b) => b.addEventListener('click', () =>
    (b.dataset.estado === 'fallo' ? preguntarFallo(b.dataset.sesion, b.dataset.nombre) : apuntar(b.dataset.sesion, b.dataset.estado))));
  caja.querySelectorAll('[data-elijo]').forEach((b) => b.addEventListener('click', () => elegirYoElDia(b.dataset.elijo)));
  activarBotonesReloj(caja);
  pintarMarcadores(semana);
}

// «Fallo»: primero, por qué
let falloPendiente = null;
function preguntarFallo(sesion, nombre) {
  falloPendiente = sesion;
  $('fallo-sesion').textContent = nombre;
  $('fallo-motivos').innerHTML = Object.entries(MOTIVOS_FALLO).map(([clave, m]) =>
    '<button data-motivo="' + clave + '"><span aria-hidden="true">' + m.icono + '</span>' + m.texto + '</button>').join('');
  $('fallo-motivos').querySelectorAll('[data-motivo]').forEach((b) => b.addEventListener('click', () => {
    $('velo-fallo').classList.remove('visible');
    apuntar(falloPendiente, 'fallo', b.dataset.motivo);
  }));
  $('velo-fallo').classList.add('visible');
}

async function apuntar(sesion, estado, motivo) {
  const iso = fechaISO(new Date());
  document.querySelectorAll('[data-estado]').forEach((b) => { b.disabled = true; });
  try {
    const entrada = { fecha: iso, sesion, estado, hora: new Date().toISOString() };
    if (motivo) entrada.motivo = motivo;
    datosRobot.diario = await apuntarEnDiario(entrada);
    if (estado === 'molestia' || motivo === 'molestia') {
      alert('Apuntado. Hoy descansa. Si la molestia sigue mañana o va a más, consulta con un profesional antes de volver a entrenar.');
    } else if (estado === 'posponer' || estado === 'fallo') {
      // Un cuadro te dice dónde la pondría tu entrenador, y puedes elegir tú otro día
      pintarDia();
      buscarleSitio(iso, sesion);
      return;
    }
  } catch (e) {
    alert('No se pudo apuntar: ' + e.message);
  }
  pintarDia();
  pintarMarcadores(null);
}

function pintarHoy() {
  $('hoy-fecha').textContent = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  $('hoy-saludo').textContent = saludo();
  pintarMarcadores(null);
  pintarDia();
  pintarPropuestas();
  pintarBascula();
  pintarDietaHoy();
}

// ------------------------------------------------------------
// ACTUALIZAR: el robot repasa ya tu Garmin y vuestros calendarios
// Mientras tanto, una tarjeta enseña por qué paso va; al acabar, qué ha encontrado.
const FASES = [
  { clave: 'despertando', texto: 'Despertando al robot', avance: 12 },
  { clave: 'garmin', texto: 'Leyendo tu Garmin', avance: 40 },
  { clave: 'calendarios', texto: 'Mirando vuestros calendarios', avance: 72 },
  { clave: 'terminando', texto: 'Guardándolo todo', avance: 90 }
];

function pintarAvance(fase) {
  const orden = ['despertando', 'garmin', 'calendarios', 'terminando', 'listo'];
  const actual = orden.indexOf(fase);
  const avance = fase === 'listo' ? 100 : FASES[Math.max(actual, 0)].avance;
  const pasos = FASES.slice(0, 3).map((f, i) =>
    '<li class="' + (actual > i ? 'hecho' : actual === i ? 'activo' : 'pendiente') + '"><span class="punto"></span>' + f.texto + '</li>'
  ).join('');
  $('hoy-progreso').innerHTML =
    '<div class="tarjeta tarjeta-progreso">' +
      '<div class="progreso-cabecera"><b>Actualizando tu día</b><span>menos de un minuto</span></div>' +
      '<div class="progreso-barra"><div class="progreso-relleno" style="width:' + avance + '%"></div></div>' +
      '<ul class="progreso-pasos">' + pasos + '</ul>' +
    '</div>';
}

// Qué ha traído el reloj de nuevo (comparando el diario de antes y el de ahora)
function novedadesDelReloj(antes, ahora) {
  const visto = new Map(antes.filter((d) => d.garmin).map((d) => [d.garmin.id + '|' + d.sesion, JSON.stringify(d)]));
  return ahora.filter((d) => d.garmin && visto.get(d.garmin.id + '|' + d.sesion) !== JSON.stringify(d));
}

function pintarResultado(bien, novedades, error) {
  const hora = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  let cuerpo;
  if (error) {
    cuerpo = '<div class="resultado-cabecera aviso"><span class="sello">!</span><div><b>No se ha podido actualizar</b><span>' + escapar(error) + '</span></div></div>';
  } else if (!bien) {
    cuerpo = '<div class="resultado-cabecera aviso"><span class="sello">!</span><div><b>El robot ha tenido un problema</b><span>Lo que ves es lo último que tenía. Prueba otra vez en un rato.</span></div></div>';
  } else {
    const mas = novedades.length > 4 ? '<p class="resultado-nada">… y ' + (novedades.length - 4) + ' más. Las tienes en Semana.</p>' : '';
    const lista = novedades.length
      ? '<ul class="resultado-lista">' + novedades.slice(-4).map((d) => {
          const titulo = d.estado === 'extra' ? 'Extra · ' + d.garmin.que : d.garmin.que;
          const como = d.estado === 'extra' ? 'Fuera del plan' : (d.comparacion || 'Completado');
          return '<li><span class="reloj">⌚</span><div><b>' + escapar(titulo) + '</b><span>' + escapar(lineaReloj(d.garmin).replace('⌚ ', '')) + '</span></div>' +
            '<em class="' + (como === 'Completado' ? 'bien' : 'ojo') + '">' + escapar(como) + '</em></li>';
        }).join('') + '</ul>' + mas
      : '<p class="resultado-nada">Nada nuevo en tu Garmin desde la última vez.</p>';
    cuerpo = '<div class="resultado-cabecera"><span class="sello">✓</span><div><b>Todo al día</b><span>Actualizado a las ' + hora + '</span></div></div>' + lista;
  }
  $('hoy-progreso').innerHTML = '<button class="tarjeta tarjeta-resultado" id="cerrar-resultado">' + cuerpo + '</button>';
  const cerrar = () => { const t = $('cerrar-resultado'); if (t) { t.classList.add('saliendo'); setTimeout(() => { $('hoy-progreso').innerHTML = ''; }, 300); } };
  $('cerrar-resultado').addEventListener('click', cerrar);
  setTimeout(cerrar, novedades.length ? 12000 : 6000);
}

async function actualizarAhora() {
  const boton = $('boton-actualizar');
  if (boton.disabled) return;
  boton.disabled = true;
  boton.classList.add('girando');
  $('texto-actualizar').textContent = 'Actualizando';
  pintarAvance('despertando');
  const antes = (datosRobot && datosRobot.diario) || [];
  try {
    const bien = await lanzarActualizacion(pintarAvance);
    await recargarRobot();
    if (bien) {
      libreta.escribir('ultimaActualizacion', new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }));
      libreta.escribir('ultimaActualizacionDia', fechaISO(new Date()));
      pintarDia();
    }
    pintarResultado(bien, novedadesDelReloj(antes, (datosRobot && datosRobot.diario) || []));
  } catch (e) {
    pintarResultado(false, [], e.message);
  } finally {
    boton.disabled = false;
    boton.classList.remove('girando');
    $('texto-actualizar').textContent = 'Actualizar';
  }
}

// La franja «Sin conexión»: de cuándo es lo que estás viendo
function avisarSinRed(cuando) {
  const f = $('sin-red');
  f.classList.toggle('oculto', !cuando);
  if (!cuando) return;
  const d = new Date(cuando), hora = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const esHoy = fechaISO(d) === fechaISO(new Date());
  f.innerHTML = '<b>Sin conexión.</b> Ves lo último guardado (' + (esHoy ? 'hoy' : 'el ' + escapar(nombreDeDia(fechaISO(d)))) + ' a las ' + hora + '). Para apuntar o cambiar algo necesitas cobertura.';
}
// Vuelve la cobertura: se pone al día sola
window.addEventListener('online', () => { if (conectado() && !$('sin-red').classList.contains('oculto')) recargarRobot(); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && conectado() && !$('sin-red').classList.contains('oculto')) recargarRobot();
});

async function recargarRobot() {
  if (!conectado()) { datosRobot = null; pintarHoy(); return; }
  if (!datosRobot || datosRobot.plan) pintarDia();
  try {
    datosRobot = await cargarDatosUsuario();
    guardarCopia(datosRobot);
    avisarSinRed(null);
  } catch (e) {
    // Sin cobertura: lo que ya hay en pantalla o, recién abierta, lo último que se guardó
    const copia = e.sinRed ? await leerCopia() : null;
    if (e.sinRed && !datosRobot && copia) datosRobot = copia.datos;
    if (e.sinRed && datosRobot) {
      avisarSinRed(copia ? copia.cuando : new Date().toISOString());
      if (datosRobot.plan) { pintarHoy(); pintarSemana(); pintarAvisoHoy(); }
      return;
    }
    $('hoy-dia').innerHTML = '<div class="tarjeta"><p style="color:var(--aviso)">' + escapar(e.message) + '</p></div>';
    return;
  }
  // Aún sin plan: la bienvenida con la encuesta (o cómo va tu plan)
  if (!datosRobot.plan) { mostrarBienvenida(); return; }
  if ($('pantalla-bienvenida').classList.contains('activa') || document.querySelector('.barra').classList.contains('oculto')) salirDeBienvenida();
  pintarHoy();
  pintarSemana();
  if ($('pantalla-progreso').classList.contains('activa')) pintarProgreso();
  if ($('pantalla-plan').classList.contains('activa')) pintarPlan();
  if ($('pantalla-entrenador').classList.contains('activa')) pintarCharla();
  marcarPestanaCharla();
  marcarPestanaAmigos(false);
  pintarAvisoHoy();   // ¿te llegó el aviso de hoy?
}
