// =============================================================
//  PANTALLA PROGRESO
//  Todo lo que ha registrado tu reloj, en números que motiven:
//  por dónde vas camino del 10K, kilómetros por semana, cómo van
//  tus ritmos, tus mejores marcas y la lista de entrenos.
//  Todo sale de tu diario (diario.json) y de tu plan.
// =============================================================

const ICONOS_ENTRENO = {
  carrera: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="14" cy="4.5" r="2"/><path d="M8 21l3-6 3 2v5M6 12l3-3 4 1 3 3 3 1M11 15l-1-4"/></svg>',
  gimnasio: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/></svg>',
  padel: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="10" cy="9" rx="6" ry="7"/><path d="M14 14l6 6"/></svg>',
  extra: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z"/></svg>'
};

// '5:53' → 353 segundos; 353 → '5:53'
function aSegundos(ritmo) { const m = /^(\d+):(\d{2})$/.exec(ritmo || ''); return m ? +m[1] * 60 + +m[2] : null; }
function aRitmo(seg) { return Math.floor(seg / 60) + ':' + String(Math.round(seg % 60)).padStart(2, '0'); }
function km1(n) { return (Math.round(n * 10) / 10).toString().replace('.', ','); }
function diaCorto(iso) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '');
}

// Los entrenos que registró tu reloj (sesiones del plan y extras), del más reciente al más antiguo
function entrenosDelReloj() {
  return datosRobot.diario.filter((d) => d.garmin).sort((a, b) => (b.fecha + (b.garmin.hora || '')).localeCompare(a.fecha + (a.garmin.hora || '')));
}
function esCarrera(d) { return d.sesion === 'carrera' || /carrera|correr|running|trail/i.test((d.garmin && d.garmin.que) || ''); }

// ------------------------------------------------------------
// 1. Por dónde vas: del primer día del plan a la carrera
// ------------------------------------------------------------
function finDelPlan(plan) {
  const ultima = plan.semanas[plan.semanas.length - 1];
  return ultima.dias[ultima.dias.length - 1].fecha;
}

// La semana con un «test» (si el plan tiene uno): por ejemplo, la 12
function semanaDeTest(plan) {
  const todas = plan.semanas.concat(plan.semanas_sin_fecha || []);
  const s = todas.find((x) => /\btest\b/i.test([x.calidad, ...(x.dias || []).map((d) => d.carrera)].join(' ')));
  return s ? s.semana : null;
}

function fechaCorta(d) { return d.getDate() + ' ' + d.toLocaleDateString('es-ES', { month: 'short' }).replace('.', ''); }

function htmlCamino() {
  const plan = datosRobot.plan;
  const carrera = datosRobot.perfil.carrera;
  const inicio = new Date(plan.inicio + 'T12:00:00');
  const meta = new Date(((carrera && carrera.fecha) || finDelPlan(plan)) + 'T12:00:00');
  const hoy = new Date(fechaISO(new Date()) + 'T12:00:00');
  const total = meta - inicio;
  const pos = (d) => Math.min(100, Math.max(0, ((d - inicio) / total) * 100));
  const yo = pos(hoy);
  const { semana } = buscarDia(plan, fechaISO(new Date()));
  const numero = semana ? semana.semana : null;
  const fase = (plan.fases || []).find((f) => { const [a, b] = String(f.semanas).split('-').map(Number); return numero >= a && numero <= (b || a); });
  // Hitos: el comienzo de cada fase y, si lo hay, el test
  const hitos = (plan.fases || []).slice(1).map((f) => {
    const d = new Date(inicio); d.setDate(d.getDate() + (parseInt(f.semanas, 10) - 1) * 7);
    return { p: pos(d), pasado: d <= hoy, nombre: f.nombre };
  });
  const nTest = semanaDeTest(plan);
  const test = nTest ? new Date(inicio) : null;
  if (test) { test.setDate(test.getDate() + (nTest - 1) * 7); hitos.push({ p: pos(test), pasado: test <= hoy, nombre: 'Test de 5 km' }); }
  const final = carrera && carrera.fecha ? 'Carrera' : 'Fin del plan';
  return '<div class="tarjeta camino">' +
    '<div class="camino-titulo"><b>' + (numero ? 'Vas por la semana ' + numero + ' de ' + (plan.semanas.length + (plan.semanas_sin_fecha || []).length) : 'Tu plan') + '</b>' +
    '<span>' + Math.round(yo) + '% del camino</span></div>' +
    (fase ? '<div class="nota" style="margin-top:4px">Fase de ' + escapar(fase.nombre.toLowerCase()) + ': ' + escapar(fase.que.charAt(0).toLowerCase() + fase.que.slice(1)) + '.</div>' : '') +
    '<div class="camino-pista" role="img" aria-label="Llevas el ' + Math.round(yo) + '% del camino hasta ' + (carrera && carrera.fecha ? 'la carrera' : 'el final del plan') + '">' +
      '<div class="camino-hecho" style="width:' + yo + '%"></div>' +
      hitos.map((h) => '<i class="camino-hito' + (h.pasado ? ' pasado' : '') + '" style="left:' + h.p + '%" title="' + escapar(h.nombre) + '"></i>').join('') +
      '<i class="camino-hito meta" style="left:100%" title="' + final + '"></i>' +
      '<span class="camino-tu" style="left:' + yo + '%" aria-hidden="true">●</span>' +
    '</div>' +
    '<div class="camino-etiquetas"><span>' + fechaCorta(inicio) + '</span>' + (test ? '<span>Test, ' + fechaCorta(test) + '</span>' : '') +
      '<span>' + final + ', ' + fechaCorta(meta) + '</span></div>' +
    '</div>';
}

// ------------------------------------------------------------
// 2. Tres cifras: km corridos, sesiones cumplidas y racha
// ------------------------------------------------------------
function htmlCifras() {
  const entrenos = entrenosDelReloj();
  const km = entrenos.filter(esCarrera).reduce((t, d) => t + (d.garmin.km || 0), 0);
  const primera = datosRobot.diario.map((d) => d.fecha).sort()[0];
  const hoyIso = fechaISO(new Date());
  let tocaban = 0, hechas = 0;
  datosRobot.plan.semanas.forEach((s) => s.dias.forEach((e) => {
    if (!primera || e.fecha < primera || e.fecha > hoyIso) return;
    sesionesDelDia(e).filter((x) => x.cuenta).forEach((x) => {
      if (e.fecha === hoyIso && !estadoDe(datosRobot.diario, e.fecha, x.clave)) return; // lo de hoy aún puede hacerse
      tocaban++;
      if (['hecho', 'me-costo'].includes(estadoDe(datosRobot.diario, e.fecha, x.clave))) hechas++;
    });
  }));
  const r = racha(datosRobot.plan, datosRobot.diario);
  return '<div class="cifras">' +
    '<div class="cifra"><b>' + km1(km) + '</b><span>km corridos</span></div>' +
    '<div class="cifra"><b>' + hechas + '/' + tocaban + '</b><span>sesiones cumplidas</span></div>' +
    '<div class="cifra"><b>' + r + '</b><span>' + (r === 1 ? 'día de racha' : 'días de racha') + '</span></div>' +
    '</div>' +
    (primera ? '<div class="nota" style="margin-top:-8px">Desde el ' + new Date(primera + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }) + ', cuando tu reloj empezó a apuntar.</div>' : '');
}

// ------------------------------------------------------------
// 3. Km por semana: lo previsto (contorno) y lo corrido (relleno)
// ------------------------------------------------------------
function htmlKmSemanas() {
  const hoyIso = fechaISO(new Date());
  const semanas = datosRobot.plan.semanas.filter((s) => s.dias[0].fecha <= hoyIso);
  const siguiente = datosRobot.plan.semanas.find((s) => s.dias[0].fecha > hoyIso);
  if (siguiente) semanas.push(siguiente);
  const datos = semanas.map((s) => Object.assign({ n: s.semana, futura: s.dias[0].fecha > hoyIso }, kmSemana(s, datosRobot.diario)));
  const max = Math.max(10, ...datos.map((d) => Math.max(d.previstos, d.hechos)));
  const ancho = 340, alto = 150, abajo = 22, arriba = 18;
  const paso = ancho / datos.length, barra = Math.min(30, paso * 0.56);
  const y = (v) => alto - abajo - (v / max) * (alto - abajo - arriba);
  const barras = datos.map((d, i) => {
    const x = i * paso + (paso - barra) / 2;
    return '<rect x="' + x + '" y="' + y(d.previstos) + '" width="' + barra + '" height="' + (alto - abajo - y(d.previstos)) + '" rx="5" fill="none" style="stroke:var(--borde-fuerte)" stroke-width="1.5" stroke-dasharray="' + (d.futura ? '4 3' : '0') + '"/>' +
      (d.hechos ? '<rect x="' + x + '" y="' + y(d.hechos) + '" width="' + barra + '" height="' + (alto - abajo - y(d.hechos)) + '" rx="5" style="fill:var(--acento)"/>' +
        '<text class="valor-barra" x="' + (x + barra / 2) + '" y="' + (y(d.hechos) - 5) + '" text-anchor="middle">' + km1(d.hechos) + '</text>' : '') +
      '<text x="' + (x + barra / 2) + '" y="' + (alto - 6) + '" text-anchor="middle">S' + d.n + '</text>';
  }).join('');
  return '<div class="tarjeta grafica">' +
    '<div class="grafica-cabecera"><b>Kilómetros por semana</b><span>de carrera</span></div>' +
    '<svg viewBox="0 0 ' + ancho + ' ' + alto + '" role="img" aria-label="Kilómetros corridos frente a los previstos en cada semana">' + barras + '</svg>' +
    '<div class="leyenda"><span><i style="background:var(--acento)"></i>Corridos</span><span><i style="border:1.5px solid var(--borde-fuerte)"></i>Previstos</span></div>' +
    '</div>';
}

// ------------------------------------------------------------
// 4. Ritmos: cada carrera, con tu zona suave y tu ritmo objetivo
// ------------------------------------------------------------
function htmlRitmos() {
  const carreras = entrenosDelReloj().filter((d) => esCarrera(d) && aSegundos(d.garmin.ritmo)).reverse();
  if (!carreras.length) return '';
  const ritmos = datosRobot.perfil.ritmos || {};
  const [suaveRapido, suaveLento] = ((ritmos.suave && ritmos.suave.min_km) || '6:15-6:45').split('-').map(aSegundos);
  const hayObjetivo = !!(ritmos.objetivo_carrera && ritmos.objetivo_carrera.min_km);
  const objetivo = hayObjetivo ? aSegundos(ritmos.objetivo_carrera.min_km.split('-').pop()) : suaveRapido;
  // «El ritmo del sub-50» → «Ritmo del sub-50»; si no, «Tu ritmo objetivo»
  const sensacion = hayObjetivo ? (ritmos.objetivo_carrera.sensacion || '') : '';
  const nombreObjetivo = /^el ritmo /i.test(sensacion) ? 'R' + sensacion.slice(4) : 'Tu ritmo objetivo';
  const valores = carreras.map((d) => aSegundos(d.garmin.ritmo));
  const lento = Math.max(suaveLento, ...valores) + 10, rapido = Math.min(objetivo, ...valores) - 10;
  const ancho = 340, alto = 170, izq = 40, abajo = 20;
  // Más rápido = más arriba
  const y = (s) => 8 + ((s - rapido) / (lento - rapido)) * (alto - abajo - 8);
  const x = (i) => izq + (carreras.length === 1 ? (ancho - izq) / 2 : (i / (carreras.length - 1)) * (ancho - izq - 14) + 7);
  const puntos = carreras.map((d, i) => x(i) + ',' + y(aSegundos(d.garmin.ritmo))).join(' ');
  const svg =
    '<rect x="' + izq + '" y="' + y(suaveRapido) + '" width="' + (ancho - izq) + '" height="' + (y(suaveLento) - y(suaveRapido)) + '" style="fill:var(--menta-fondo)"/>' +
    '<text x="' + (ancho - 4) + '" y="' + (y(suaveLento) - 5) + '" text-anchor="end" style="fill:var(--menta)">Zona suave</text>' +
    (hayObjetivo ? '<line x1="' + izq + '" x2="' + ancho + '" y1="' + y(objetivo) + '" y2="' + y(objetivo) + '" style="stroke:var(--acento)" stroke-width="1.5" stroke-dasharray="5 4"/>' +
      '<text x="' + (ancho - 4) + '" y="' + (y(objetivo) - 5) + '" text-anchor="end" style="fill:var(--acento-texto)">' + escapar(nombreObjetivo) + '</text>' : '') +
    (hayObjetivo ? [suaveLento, suaveRapido, objetivo] : [suaveLento, suaveRapido]).map((s) => '<text x="0" y="' + (y(s) + 4) + '">' + aRitmo(s) + '</text>').join('') +
    '<polyline points="' + puntos + '" fill="none" style="stroke:var(--texto)" stroke-width="2" stroke-linejoin="round"/>' +
    carreras.map((d, i) => '<circle cx="' + x(i) + '" cy="' + y(aSegundos(d.garmin.ritmo)) + '" r="5" style="fill:var(--fondo);stroke:var(--texto)" stroke-width="2.5"/>' +
      '<text x="' + x(i) + '" y="' + (alto - 4) + '" text-anchor="middle">' + new Date(d.fecha + 'T12:00:00').getDate() + '/' + (new Date(d.fecha + 'T12:00:00').getMonth() + 1) + '</text>').join('');
  return '<div class="tarjeta grafica">' +
    '<div class="grafica-cabecera"><b>Tus ritmos</b><span>min/km, más rápido arriba</span></div>' +
    '<svg viewBox="0 0 ' + ancho + ' ' + alto + '" role="img" aria-label="Ritmo de cada carrera comparado con tu zona suave y el ritmo objetivo">' + svg + '</svg>' +
    '</div>';
}

// Un consejo si los rodajes suaves van demasiado rápido (lo detecta el robot al leer tu reloj)
function cuandoLaCarrera() {
  const c = datosRobot.perfil.carrera;
  return c && c.fecha ? 'en ' + new Date(c.fecha + 'T12:00:00').toLocaleDateString('es-ES', { month: 'long' }) : 'más adelante';
}

function htmlConsejo() {
  const rapidos = datosRobot.diario.filter((d) => (d.notas || []).some((n) => /más rápido de lo previsto para ir suave/i.test(n)));
  if (rapidos.length < 2) return '';
  const ritmos = rapidos.map((d) => d.garmin && d.garmin.ritmo).filter(Boolean).sort();
  const zona = (datosRobot.perfil.ritmos && datosRobot.perfil.ritmos.suave && datosRobot.perfil.ritmos.suave.min_km) || '6:15-6:45';
  return '<div class="tarjeta consejo"><p style="color:var(--texto)"><b>Tus rodajes suaves van rápidos.</b> ' +
    'Los ' + rapidos.length + ' últimos fueron a ' + ritmos[0] + (ritmos.length > 1 ? '–' + ritmos[ritmos.length - 1] : '') + '/km, y lo suave para ti es ' + zona.replace('-', '–') + '. ' +
    'Ir más despacio ahora es lo que te hará más rápido ' + cuandoLaCarrera() + ': así llegas fresco a las series.</p></div>';
}

// ------------------------------------------------------------
// 5. Mejores marcas y el objetivo
// ------------------------------------------------------------
function htmlMarcas() {
  const carreras = entrenosDelReloj().filter(esCarrera);
  const gym = entrenosDelReloj().filter((d) => d.sesion === 'gimnasio' || /gimnasio|fuerza/i.test(d.garmin.que || ''));
  const larga = carreras.slice().sort((a, b) => (b.garmin.km || 0) - (a.garmin.km || 0))[0];
  const rapida = carreras.filter((d) => (d.garmin.km || 0) >= 4 && aSegundos(d.garmin.ritmo)).sort((a, b) => aSegundos(a.garmin.ritmo) - aSegundos(b.garmin.ritmo))[0];
  const minutosGym = gym.reduce((t, d) => t + (d.garmin.minutos || 0), 0);
  const diezK = datosRobot.perfil.ritmos && datosRobot.perfil.ritmos.diez_k_actual && datosRobot.perfil.ritmos.diez_k_actual.min_km;
  const tiempo = (ritmo) => { const s = aSegundos(ritmo) * 10; return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const [r1, r2] = (diezK || '').split('-');
  const meta = datosRobot.perfil.meta;
  return '<div class="marcas">' +
    (larga ? '<div class="marca"><b>' + km1(larga.garmin.km) + ' km</b><span>Tu carrera más larga</span><em>' + diaCorto(larga.fecha) + '</em></div>' : '') +
    (rapida ? '<div class="marca"><b>' + rapida.garmin.ritmo + '</b><span>Tu ritmo medio más rápido</span><em>' + km1(rapida.garmin.km) + ' km, ' + diaCorto(rapida.fecha) + '</em></div>' : '') +
    '<div class="marca"><b>' + gym.length + '</b><span>Sesiones de gimnasio</span><em>' + Math.round(minutosGym / 60 * 10) / 10 + ' horas en total</em></div>' +
    (r1 && r2 ? '<div class="marca"><b>' + tiempo(r1) + '</b><span>Tu 10K hoy, según el plan</span><em>Hasta ' + tiempo(r2) +
      (meta && meta.corto ? '; objetivo, ' + escapar(meta.corto) : '') + '</em></div>' : '') +
    '</div>' +
    (r1 ? '<div class="nota">Tu marca de 10K de hoy la estima el plan (' + r1 + '–' + r2 + '/km).' +
      (semanaDeTest(datosRobot.plan) ? ' El test de 5 km de la semana ' + semanaDeTest(datosRobot.plan) + ' dirá la de verdad y el ritmo de salida.' : '') + '</div>' : '');
}

// ------------------------------------------------------------
// 6. Todos tus entrenos, por semanas
// ------------------------------------------------------------
function htmlHistorial() {
  const entrenos = entrenosDelReloj();
  if (!entrenos.length) return '';
  let semanaActual = null, html = '';
  entrenos.forEach((d) => {
    const { semana } = buscarDia(datosRobot.plan, d.fecha);
    const n = semana ? semana.semana : null;
    if (n !== semanaActual) { semanaActual = n; html += '<div class="historial-semana">' + (n ? 'Semana ' + n : 'Fuera del plan') + '</div>'; }
    const tipo = d.estado === 'extra' ? 'extra' : (esCarrera(d) ? 'carrera' : (d.sesion === 'padel' ? 'padel' : 'gimnasio'));
    const g = d.garmin;
    const nombre = d.estado === 'extra' ? g.que : (NOMBRE_SESION[d.sesion] || g.que);
    const partes = [diaCorto(d.fecha)];
    if (g.ritmo) partes.push(g.ritmo + '/km');
    if (g.pulso_medio) partes.push('pulso ' + g.pulso_medio);
    if (d.comparacion && d.comparacion !== 'Completado') partes.push(d.comparacion.replace('Completado · ', ''));
    const dato = g.km ? '<b>' + km1(g.km) + '</b><span>km</span>' : '<b>' + g.minutos + '</b><span>min</span>';
    html += '<button class="entreno" data-dia="' + d.fecha + '">' +
      '<span class="entreno-icono ' + tipo + '">' + (ICONOS_ENTRENO[tipo] || ICONOS_ENTRENO.extra) + '</span>' +
      '<span class="entreno-cuerpo"><b>' + escapar(nombre) + '</b><span>' + escapar(partes.join(', ')) + '</span></span>' +
      '<span class="entreno-dato">' + dato + '</span></button>';
  });
  return '<div><h2 style="margin-bottom:8px">Tus entrenos</h2><div class="historial">' + html + '</div></div>';
}

function pintarProgreso() {
  const caja = $('progreso-contenido');
  if (!datosRobot) {
    caja.innerHTML = '<div class="tarjeta tarjeta-vacia"><p>' + (conectado() ? 'Leyendo tu libreta…' : 'Conecta la app con tu robot en Ajustes para ver tu progreso.') + '</p></div>';
    return;
  }
  const c = datosRobot.perfil.carrera;
  $('progreso-antetitulo').textContent = c && c.fecha
    ? 'Camino al ' + (c.distancia || 'objetivo') + ' del ' + new Date(c.fecha + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })
    : 'Tu progreso';
  caja.innerHTML = htmlCamino() + htmlCifras() + htmlKmSemanas() + htmlConsejo() + htmlRitmos() + htmlPeso() + htmlMarcas() + htmlHistorial();
  caja.querySelectorAll('[data-dia]').forEach((b) => b.addEventListener('click', () => abrirDia(b.dataset.dia)));
}
