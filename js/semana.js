// =============================================================
//  PANTALLA SEMANA
//  Los 7 días de esta semana: el color dice cómo es el día
//  (noche, libre, con el bebé…) y a la derecha, si ya está hecho.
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
  const extras = extrasDe(datosRobot.diario, entrada.fecha).map((d) =>
    '<div class="dia-plan extra"><span class="dia-hora">' + d.garmin.hora + '</span>+ ' + escapar(d.garmin.que) + '</div>').join('');
  if (!sesiones.length) return '<div class="dia-plan">Descanso</div>' + extras;
  // Las que no entran (trabajas) salen tachadas; las que chocan con algo, en amarillo
  return sesiones.map((s) =>
    '<div class="dia-plan' + (s.estado === 'no-entra' ? ' tachado' : (s.estado === 'mover' ? ' mover' : '')) + '">' +
    '<span class="dia-hora">' + s.hora + '</span>' +
    escapar(s.clave === 'padel' ? 'Pádel · ' + s.detalle : corto(s.detalle)) + avisoComparacion(entrada.fecha, s.clave) + '</div>').join('') + extras;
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

function pintarSemana() {
  const caja = $('semana-dias');
  if (!conectado() || !datosRobot) {
    $('semana-titulo-fecha').textContent = 'Tu semana';
    $('semana-chip').classList.add('oculto');
    caja.innerHTML = '<div class="tarjeta tarjeta-vacia"><p>' +
      (conectado() ? 'Leyendo tu libreta…' : 'Conecta la app con tu robot en Ajustes para ver tu semana.') + '</p></div>';
    return;
  }
  const hoyIso = fechaISO(new Date());
  const { semana } = buscarDia(datosRobot.plan, hoyIso);
  if (!semana) {
    caja.innerHTML = '<div class="tarjeta tarjeta-vacia"><p>Esta semana aún no tiene días asignados. La colocaremos con tu calendario.</p></div>';
    return;
  }

  const primero = new Date(semana.dias[0].fecha + 'T00:00:00');
  const ultimo = new Date(semana.dias[6].fecha + 'T00:00:00');
  const mes = (d) => d.toLocaleDateString('es-ES', { month: 'long' });
  $('semana-titulo-fecha').textContent = primero.getDate() + (mes(primero) === mes(ultimo) ? '' : ' de ' + mes(primero)) +
    ' – ' + ultimo.getDate() + ' de ' + mes(ultimo);
  $('semana-chip').textContent = 'Semana ' + semana.semana + ' de 16';
  $('semana-chip').classList.remove('oculto');

  caja.innerHTML = semana.dias.map((e) => {
    const d = new Date(e.fecha + 'T00:00:00');
    const tipo = tipoDeDia(turnoDelDia(e));
    const real = diaReal(e.fecha);
    const estado = estadoDelDia(e);
    const esHoy = e.fecha === hoyIso;
    const marca = estado === 'hecho'
      ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>'
      : '';
    return '<div class="dia-semana' + (esHoy ? ' hoy' : '') + '">' +
      '<div class="dia-fecha"><div class="dia-nombre">' + DIAS_CORTOS[d.getDay()] + '</div><div class="dia-numero">' + d.getDate() + '</div></div>' +
      '<div class="dia-cuerpo"><span class="chip-dia ' + tipo.clase + '">' + tipo.texto + '</span>' +
      (real && real.td && real.turno !== 'Libre' ? ' <span class="chip-dia chip-bebe">Pareja de guardia</span>' : '') +
      (real && real.cambio ? ' <span class="chip-dia chip-cambio">Cambio</span>' : '') +
      resumenDelDia(e) + '</div>' +
      '<div class="dia-estado ' + estado + '" aria-label="' + (estado === 'hecho' ? 'Hecho' : (estado === 'parcial' ? 'A medias' : 'Pendiente')) + '">' + marca + '</div>' +
      '</div>';
  }).join('') +
  (semana.notas && semana.notas.length
    ? '<div class="tarjeta" style="margin-top: 4px"><p><b style="color:var(--texto)">' + escapar(semana.fase) + ' · ' + escapar(semana.km) + '</b></p><p>' + escapar(semana.notas[0]) + '</p></div>'
    : '');
}
