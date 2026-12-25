// =============================================================
//  GASTO DE CLAUDE (Ajustes)
//  Lo que ha gastado el robot en la API de Claude: este mes, lo que
//  te queda, quién lo ha gastado y en qué. Lo apunta el propio robot
//  y deja una copia en la carpeta del titular (gastos-api.json). Los demás
//  no tienen ese archivo, así que solo lo ve él.
//  Lo cobrado de verdad está siempre en la Console de Claude.
// =============================================================

const NOMBRE_TAREA = { menus: 'Menús', plan: 'Planes nuevos', entrenador: 'Revisiones del entrenador', charla: 'Charla con el entrenador', pruebas: 'Pruebas' };
const NOMBRE_UNA_VEZ = { menus: 'Menús', plan: 'Plan nuevo', entrenador: 'Revisión del entrenador', charla: 'Charla con el entrenador', pruebas: 'Pruebas' };   // en «Los últimos gastos»

function dolares(x) {
  const n = Number(x) || 0;
  if (n > 0 && n < 0.005) return 'menos de 0,01 $';
  return n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' $';
}

function filasGasto(pares) {
  return '<div class="gasto-filas">' + pares.map(([nombre, usd]) =>
    '<div><span>' + escapar(nombre) + '</span><b>' + dolares(usd) + '</b></div>').join('') + '</div>';
}

async function pintarGasto() {
  const tarjeta = $('tarjeta-gasto');
  if (!conectado()) { tarjeta.classList.add('oculto'); return; }
  let g = null;
  try {
    const r = await leerSiHay('usuarios/' + usuarioRobot() + '/gastos-api.json');
    g = r && r.datos;
  } catch (e) {
    g = null;
  }
  if (!g) { tarjeta.classList.add('oculto'); return; }   // no eres el titular (o aún no hay gasto)
  tarjeta.classList.remove('oculto');

  const mes = fechaISO(new Date()).slice(0, 7);
  const esteMes = (g.por_mes && g.por_mes[mes]) || 0;
  const cuenta = g.cuenta || {};
  const limite = Number(cuenta.tope_mes_usd || cuenta.limite_mes_usd) || 0;
  const cargado = Number(cuenta.cargado_usd) || 0;
  const total = Number(g.total_usd) || 0;
  const desde = g.desde ? fechaCorta(new Date(g.desde + 'T12:00:00')) : '';
  const nombreMes = new Date().toLocaleDateString('es-ES', { month: 'long' });

  let html = '<div class="gasto-cifra"><b>' + dolares(esteMes) + '</b><span>en ' + escapar(nombreMes) +
    (limite ? ' de un tope de ' + dolares(limite) : '') + '</span></div>';
  if (limite) {
    const parte = Math.min(1, esteMes / limite);
    html += '<div class="gasto-barra' + (parte >= 0.8 ? ' casi' : '') + '" role="img" aria-label="' +
      Math.round(parte * 100) + ' % del tope del mes"><span style="width:' + (parte * 100).toFixed(1) + '%"></span></div>';
  }
  if (cargado) {
    html += '<p class="nota">Te quedan unos <b>' + dolares(Math.max(0, cargado - total)) + '</b> de los ' +
      dolares(cargado) + ' que cargaste' + (desde ? ' (contando desde el ' + escapar(desde) + ')' : '') + '.</p>';
  }

  const personas = Object.values(g.por_persona || {}).filter((p) => p && p.nombre)
    .sort((a, b) => (b.usd || 0) - (a.usd || 0)).map((p) => [p.nombre, p.usd]);
  if (personas.length) html += '<div class="gasto-titulo">Quién</div>' + filasGasto(personas);
  const tareas = Object.entries(g.por_tarea || {}).sort((a, b) => b[1] - a[1])
    .map(([t, usd]) => [NOMBRE_TAREA[t] || t, usd]);
  if (tareas.length) html += '<div class="gasto-titulo">En qué</div>' + filasGasto(tareas);
  if (!personas.length && !tareas.length) html += '<p class="nota">Todavía no ha gastado nada desde que lleva la cuenta.</p>';

  const ultimas = (g.ultimas || []).slice(0, 8);
  if (ultimas.length) {
    html += '<details class="tecnica"><summary>Los últimos gastos</summary><ul class="gasto-ultimas">' + ultimas.map((u) => {
      const cuando = u.cuando ? fechaCorta(new Date(u.cuando)) + ', ' + u.cuando.slice(11, 16) : '';
      const quien = (g.por_persona && g.por_persona[u.quien] && g.por_persona[u.quien].nombre) || u.quien || '';
      return '<li><span>' + escapar((NOMBRE_UNA_VEZ[u.tarea] || u.tarea) + (quien ? ' de ' + quien : '')) +
        '<small>' + escapar(cuando) + '</small></span><b>' + dolares(u.usd) + '</b></li>';
    }).join('') + '</ul></details>';
  }
  html += '<p class="nota gasto-pie">Lo calcula el robot con los precios oficiales. Lo cobrado de verdad está en la Console de Claude.' +
    (g.nota ? ' ' + escapar(g.nota) : '') + '</p>';
  $('gasto-contenido').innerHTML = html;
}
