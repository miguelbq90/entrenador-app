// =============================================================
//  PANTALLA MI PLAN
//  Tu plan entero dentro de la app, para no tener que buscarlo en
//  el chat: el objetivo y tus ritmos, las fases, lo que comes cada
//  tipo de día, tus horarios y las reglas con las que el robot
//  coloca las sesiones. Sale de tu perfil y tu libreta del robot.
// =============================================================

// El documento con el plan completo, si lo hay (perfil → plan_documento)
function planCompleto() { return datosRobot.perfil.plan_documento || (datosRobot.perfil.dieta && datosRobot.perfil.dieta.plan) || ''; }

// Objetivo y ritmos: dónde estás y adónde vas
function htmlObjetivo() {
  const p = datosRobot.perfil;
  const r = p.ritmos || {};
  const filas = [
    ['Suave', r.suave, 'var(--menta)'],
    ['Umbral', r.umbral, 'var(--azul)'],
    ['Tu 10K hoy', r.diez_k_actual, 'var(--lila)'],
    ['Objetivo', r.objetivo_carrera, 'var(--acento)']
  ].filter((f) => f[1] && f[1].min_km);
  // Barras: cuanto más rápido, más larga (de 7:00 a 4:30 por km)
  const largo = (min) => { const s = aSegundos(min.split('-')[0]); return Math.max(8, Math.min(100, ((420 - s) / 150) * 100)); };
  return '<div class="tarjeta objetivo">' +
    (p.carrera && p.carrera.fecha ? '<div class="nota">' + escapar(p.carrera.distancia || 'Carrera') + ' del ' + new Date(p.carrera.fecha + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }) + '</div>' : '<div class="nota">Tu objetivo</div>') +
    (p.meta && p.meta.cifra ? '<div class="objetivo-cifra">' + escapar(p.meta.cifra) + (p.meta.detalle ? ' <small>' + escapar(p.meta.detalle) + '</small>' : '') + '</div>' : '') +
    '<p style="margin:0">' + escapar(p.objetivo) + '.</p>' +
    '<div class="ritmos">' + filas.map((f) =>
      '<div class="ritmo"><span class="ritmo-nombre">' + f[0] + '</span>' +
      '<span class="ritmo-barra"><i style="left:0;width:' + largo(f[1].min_km) + '%;background:' + f[2] + '"></i></span>' +
      '<span class="ritmo-valor">' + escapar(f[1].min_km.replace('-', '–')) + '</span></div>').join('') + '</div>' +
    '<div class="nota">Por kilómetro. ' + escapar((r.suave && r.suave.sensacion) ? 'Suave: ' + r.suave.sensacion.charAt(0).toLowerCase() + r.suave.sensacion.slice(1) + '.' : '') + '</div>' +
    '</div>';
}

// Las fases del plan, con la tuya resaltada
function htmlFases() {
  const plan = datosRobot.plan;
  const { semana } = buscarDia(plan, fechaISO(new Date()));
  const n = semana ? semana.semana : 0;
  return '<div class="tarjeta"><h2 style="margin-bottom:12px">Las fases</h2><div class="fases">' +
    (plan.fases || []).map((f, i, todas) => {
      const [a, b] = f.semanas.split('-').map(Number);
      const clase = n > b ? 'pasada' : (n >= a ? 'actual' : '');
      return '<div class="fase ' + clase + '"><div class="fase-raya"><i></i>' + (i < todas.length - 1 ? '<u></u>' : '') + '</div>' +
        '<div class="fase-texto"><b>' + escapar(f.nombre) + (clase === 'actual' ? ', ahora' : '') + '</b>' +
        '<span>Semanas ' + escapar(f.semanas.replace('-', ' a ')) + '. ' + escapar(f.que) + '.</span></div></div>';
    }).join('') + '</div></div>';
}

// Lo que comes cada tipo de día (con el de hoy resaltado)
function htmlDietas() {
  const dieta = datosRobot.perfil.dieta;
  if (!dieta) return '';
  const real = diaReal(fechaISO(new Date()));
  const hoy = real && real.dieta ? real.dieta.tipo : null;
  return '<div><h2 style="margin-bottom:8px">Lo que comes cada día</h2><div class="tipos-dieta">' +
    Object.entries(dieta.tipos).map(([clave, t]) =>
      '<div class="tipo-dieta' + (clave === hoy ? ' hoy' : '') + '"><b>' + escapar(t.nombre) + (clave === hoy ? ', hoy' : '') + '</b>' +
      '<span class="kcal">' + String(t.kcal).replace(/\B(?=(\d{3})+$)/, '.') + '</span>' +
      '<span>' + t.proteina + ' g de proteína, ' + t.hidratos + ' g de hidratos y ' + t.grasa + ' g de grasa</span></div>').join('') +
    '</div>' +
    (dieta.fijos && dieta.fijos.length ? '<p class="nota" style="margin:8px 2px 0">Todas cuentan ya con ' + dieta.fijos.map(escapar).join(' y ') + '. El robot elige el tipo según los entrenos que de verdad te tocan ese día.</p>' : '') +
    '</div>';
}

// Tus horarios
function htmlHorarios() {
  const h = datosRobot.perfil.horarios || {};
  const filas = [['Gimnasio', h.gimnasio], ['Carrera', h.carrera], ['Carrera si entras de noche', h.carrera_dia_de_noche], ['Tirada larga', h.tirada_larga], ['Pádel (martes)', h.padel]].filter((f) => f[1]);
  return '<div class="tarjeta"><h2 style="margin-bottom:12px">Tus horarios</h2><div class="horarios">' +
    filas.map((f) => '<span>' + f[0] + '</span><b>' + escapar(f[1]) + '</b>').join('') + '</div></div>';
}

// Las reglas con las que el robot coloca tus sesiones
function htmlReglas() {
  const reglas = datosRobot.perfil.reglas || [];
  if (!reglas.length) return '';
  return '<div class="tarjeta"><h2 style="margin-bottom:12px">Tus reglas</h2><ol class="reglas">' +
    reglas.map((r) => '<li>' + escapar(r) + '</li>').join('') + '</ol></div>';
}

function pintarPlan() {
  const caja = $('plan-contenido');
  if (!datosRobot) {
    caja.innerHTML = '<div class="tarjeta tarjeta-vacia"><p>' + (conectado() ? 'Leyendo tu libreta…' : 'Conecta la app con tu robot en Ajustes para ver tu plan.') + '</p></div>';
    return;
  }
  caja.innerHTML = htmlEntrenador() + htmlObjetivo() + htmlFases() + htmlDietas() + htmlHorarios() + htmlReglas() +
    (planCompleto() ? '<a class="boton secundario" href="' + escapar(planCompleto()) + '" target="_blank" rel="noopener">Abrir el plan completo</a>' : '');
  activarEntrenador(caja);
}
