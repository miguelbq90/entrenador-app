// =============================================================
//  MI COCINA: MENÚS Y LISTA DE LA COMPRA
//  El robot hace los menús con las calorías y macros que te tocan
//  cada día según tus entrenos (con lo que tomas siempre, como tu
//  tostada y tus cafés, ya dentro). Se piden por días: en la ficha de
//  un día, en «Lo que comes hoy» o, para varios a la vez, en Semana →
//  «Mi cocina». La lista de la compra suma los ingredientes de los días
//  que elijas; lo que vas metiendo en el carro se tacha y se queda
//  tachado en este iPhone.
// =============================================================

// ¿Tiene ya el robot la API de Claude? (lo deja dicho en robot.json)
function robotPiensa() { return !!(datosRobot && datosRobot.robot && datosRobot.robot.api_claude); }

const SECCIONES_COMPRA = ['Frutas y verduras', 'Carne y pescado', 'Lácteos y huevos', 'Pan y cereales', 'Despensa', 'Congelados', 'Otros'];

// Los botones «Crear el menú…» / «Otro menú» de una zona de la app
function activarBotonesMenu(contenedor) {
  contenedor.querySelectorAll('[data-menu]').forEach((b) => b.addEventListener('click', (ev) => {
    ev.stopPropagation();
    crearMenus([b.dataset.menu], b);
  }));
}

let cocinando = false;
async function crearMenus(dias, boton) {
  if (cocinando) { tostada('Ya estoy haciendo un menú: espera a que termine.'); return; }
  if (!robotPiensa()) { tostada('Mi cocina se enciende cuando el robot tenga la llave de la API de Claude.'); return; }
  // Antes del primer menú, tus gustos: así ningún menú sale a ciegas (y no se gastan en balde)
  if (!gustosGuardados()) { abrirGustos((otroBoton) => crearMenus(dias, otroBoton || boton)); return; }
  cocinando = true;
  const texto = boton ? boton.textContent : '';
  if (boton) { boton.disabled = true; boton.textContent = dias.length > 1 ? 'Cocinando ' + dias.length + ' menús…' : 'Cocinando tu menú…'; boton.classList.add('cocinando'); }
  try {
    await lanzarTarea(TAREA_COCINA, () => {}, false, { usuario: usuarioRobot(), dias: dias.join(',') }, 5);
    await recargarRobot();
    const pedido = datosRobot && datosRobot.menus && datosRobot.menus.ultimo_pedido;
    if (pedido && pedido.estado === 'listo') {
      tostada(dias.length > 1 ? '¡Menús listos!' : '¡Menú listo! Lo tienes en «Lo que comes».');
    } else {
      alert((pedido && pedido.mensaje) || 'No se han podido hacer los menús. Prueba otra vez en un rato.');
    }
    if ($('velo-dia').classList.contains('visible') && dias.length === 1) abrirDia(dias[0]);
    if ($('velo-cocina').classList.contains('visible')) pintarCocina();
  } catch (e) {
    alert('No se han podido hacer los menús: ' + e.message);
  } finally {
    cocinando = false;
    if (boton && document.body.contains(boton)) { boton.disabled = false; boton.textContent = texto; boton.classList.remove('cocinando'); }
  }
}

// ------------------------------------------------------------
// LA HOJA «MI COCINA» (desde Semana)
// ------------------------------------------------------------
let cocinaDias = [];        // las fechas de la semana que se mira
let cocinaMarcados = null;  // las que tienes marcadas
let cocinaVista = 'dias';   // 'dias' | 'compra'

// ------------------------------------------------------------
// TUS GUSTOS (antes del primer menú; se cambian cuando quieras)
// Se guardan en tu perfil → cocina → gustos, y el robot los lee en cada menú.
// ------------------------------------------------------------
const GUSTOS_PREFIERE = [['caliente', 'Calientes y de cuchara'], ['frio', 'Fríos y ensaladas'], ['horno', 'Al horno o a la plancha'], ['rapido', 'Rápidos y sencillos']];
const GUSTOS_TIEMPO = [['15', '15 min'], ['30', 'Media hora'], ['sin-prisa', 'Sin prisa']];
let gustosBorrador = null, gustosDespues = null, gustosDesdeCocina = false;

function gustosGuardados() {
  const c = datosRobot && datosRobot.perfil && datosRobot.perfil.cocina;
  return !!(c && c.gustos && typeof c.gustos === 'object' && c.gustos.guardados);
}

function abrirGustos(despues) {
  const c = (datosRobot.perfil && datosRobot.perfil.cocina) || {};
  const g = (c.gustos && typeof c.gustos === 'object') ? c.gustos : {};
  gustosBorrador = { prefiere: (g.prefiere || []).slice(), tiempo: g.tiempo || '', texto: g.texto || '', no_como: c.no_como || '' };
  gustosDespues = despues || null;
  gustosDesdeCocina = $('velo-cocina').classList.contains('visible') && cocinaVista === 'dias';   // ¿venías de la hoja de Mi cocina?
  cocinaVista = 'gustos';
  pintarCocina();
  $('velo-cocina').classList.add('visible');
  $('cocina-cuerpo').parentElement.scrollTop = 0;
}

function pintarGustos() {
  const g = gustosBorrador;
  const chips = (lista, elegidos, campo) => '<div class="encuesta-opciones ' + (lista.length > 3 ? 'gustos-rejilla' : 'en-fila') + '">' + lista.map(([v, txt]) =>
    '<button type="button" class="opcion' + (elegidos.includes(v) ? ' elegida' : '') + '" data-gusto="' + campo + '" data-valor="' + v + '">' + txt + '</button>').join('') + '</div>';
  $('cocina-cuerpo').innerHTML =
    '<p class="nota">' + (gustosDespues ? 'Antes de tu primer menú, cuéntame tus gustos. Así los menús salen a tu manera desde el principio.' : 'Tus gustos para los menús. Cámbialos cuando quieras.') + '</p>' +
    '<div class="entrenador-paso"><div class="entrenador-etiqueta">¿Qué platos te apetecen más?</div>' + chips(GUSTOS_PREFIERE, g.prefiere, 'prefiere') + '</div>' +
    '<div class="entrenador-paso"><div class="entrenador-etiqueta">¿Cuánto tiempo tienes para cocinar entre semana?</div>' + chips(GUSTOS_TIEMPO, [g.tiempo], 'tiempo') + '</div>' +
    '<div class="entrenador-paso"><label class="entrenador-etiqueta" for="gustos-no-como">Lo que no comes o no te gusta</label>' +
      '<input type="text" id="gustos-no-como" maxlength="300" placeholder="Por ejemplo: pescado azul, champiñones…" value="' + escapar(g.no_como) + '"></div>' +
    '<div class="entrenador-paso"><label class="entrenador-etiqueta" for="gustos-texto">Con tus palabras</label>' +
      '<textarea id="gustos-texto" rows="4" maxlength="1000" placeholder="Lo que te encanta, lo que no soportas, cómo te gusta comer… Por ejemplo: me encantan las legumbres; entre semana como de táper en el trabajo; las cenas, ligeras.">' + escapar(g.texto) + '</textarea></div>' +
    '<div class="cocina-botones"><button id="gustos-guardar">' + (gustosDespues ? 'Guardar y crear el menú' : 'Guardar mis gustos') + '</button>' +
    (gustosDespues ? '' : '<button class="secundario" id="gustos-volver">Volver</button>') + '</div>';
  const caja = $('cocina-cuerpo');
  caja.querySelectorAll('[data-gusto]').forEach((b) => b.addEventListener('click', () => {
    guardarBorradorGustos();
    const v = b.dataset.valor;
    if (b.dataset.gusto === 'prefiere') g.prefiere = g.prefiere.includes(v) ? g.prefiere.filter((x) => x !== v) : g.prefiere.concat(v);
    else g.tiempo = g.tiempo === v ? '' : v;
    pintarGustos();
  }));
  $('gustos-guardar').addEventListener('click', guardarGustos);
  if ($('gustos-volver')) $('gustos-volver').addEventListener('click', () => { cocinaVista = 'dias'; pintarCocina(); });
}

function guardarBorradorGustos() {
  if (!$('gustos-texto')) return;
  gustosBorrador.texto = $('gustos-texto').value;
  gustosBorrador.no_como = $('gustos-no-como').value;
}

async function guardarGustos() {
  guardarBorradorGustos();
  const g = gustosBorrador;
  const boton = $('gustos-guardar');
  boton.disabled = true; boton.textContent = 'Guardando…';
  try {
    const ruta = 'usuarios/' + usuarioRobot() + '/perfil.json';
    const { datos, sha } = await leerArchivo(ruta);
    datos.cocina = datos.cocina || {};
    datos.cocina.gustos = { guardados: true, prefiere: g.prefiere, tiempo: g.tiempo, texto: g.texto.trim(), actualizado: new Date().toISOString() };
    if (g.no_como.trim()) datos.cocina.no_como = g.no_como.trim(); else delete datos.cocina.no_como;
    await guardarArchivo(ruta, datos, sha, 'Mi cocina: tus gustos');
    datosRobot.perfil = datos;
  } catch (e) {
    alert('No se han podido guardar tus gustos: ' + e.message);
    boton.disabled = false; boton.textContent = 'Guardar mis gustos';
    return;
  }
  const despues = gustosDespues;
  gustosDespues = null;
  cocinaVista = 'dias';
  if (despues && gustosDesdeCocina) { pintarCocina(); tostada('Gustos guardados. Ahora, tus menús.'); despues($('cocina-crear')); }
  else if (despues) { cerrarCocina(); tostada('Gustos guardados. Ahora, tu menú.'); despues(); }
  else { pintarCocina(); tostada('Gustos guardados: los próximos menús ya los tienen en cuenta.'); }
}

function abrirCocina(fechas) {
  const hoyIso = fechaISO(new Date());
  cocinaDias = fechas.filter((f) => f >= hoyIso);
  cocinaMarcados = null;
  cocinaVista = 'dias';
  pintarCocina();
  $('velo-cocina').classList.add('visible');
}
function cerrarCocina() { $('velo-cocina').classList.remove('visible'); }

function diaConDieta(iso) { const r = diaReal(iso); return !!(r && r.dieta); }

function pintarCocina() {
  if (cocinaVista === 'compra') { pintarCompra(); return; }
  if (cocinaVista === 'gustos') { pintarGustos(); return; }
  const conMenu = cocinaDias.filter((f) => menuDelDia(f));
  if (cocinaMarcados === null) cocinaMarcados = cocinaDias.filter((f) => diaConDieta(f) && !menuDelDia(f));
  const fila = (iso) => {
    const r = diaReal(iso);
    const d = new Date(iso + 'T12:00:00');
    const nombre = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' });
    const menu = menuDelDia(iso);
    const puede = !!(r && r.dieta);
    const marcado = cocinaMarcados.includes(iso);
    return '<label class="cocina-dia' + (puede ? '' : ' apagado') + '">' +
      '<input type="checkbox" data-cocina="' + iso + '"' + (marcado ? ' checked' : '') + (puede ? '' : ' disabled') + '>' +
      '<span class="cocina-nombre">' + escapar(nombre.charAt(0).toUpperCase() + nombre.slice(1)) +
        '<small>' + (puede ? escapar(r.dieta.nombre) + ' · ' + escapar(r.dieta.kcal) + ' kcal' : 'Aún sin calorías calculadas') + '</small></span>' +
      '<span class="chip-menu' + (menu ? ' hecho' : '') + '">' + (menu ? 'Menú hecho' : 'Sin menú') + '</span>' +
    '</label>';
  };
  const marcadosSinMenu = cocinaMarcados.filter((f) => !menuDelDia(f));
  const marcadosConMenu = cocinaMarcados.filter((f) => menuDelDia(f));
  $('cocina-cuerpo').innerHTML =
    (cocinaDias.length ? '<div class="cocina-lista">' + cocinaDias.map(fila).join('') + '</div>'
                       : '<div class="tarjeta tarjeta-vacia"><p>Esta semana ya ha pasado. Mira la de ahora o la que viene.</p></div>') +
    (robotPiensa() ? '' : '<p class="nota">Mi cocina se enciende cuando el robot tenga la llave de la API de Claude.</p>') +
    '<div class="cocina-botones">' +
      '<button id="cocina-crear"' + (cocinaMarcados.length && robotPiensa() ? '' : ' disabled') + '>' +
        (marcadosSinMenu.length || !marcadosConMenu.length ? 'Crear menús (' + cocinaMarcados.length + ')' : 'Rehacer menús (' + cocinaMarcados.length + ')') + '</button>' +
      '<button class="secundario" id="cocina-compra"' + (conMenu.length ? '' : ' disabled') + '>Lista de la compra</button>' +
    '</div>' +
    '<p class="nota">Marca los días que quieras. Los que ya tienen menú se rehacen si los marcas.</p>' +
    (robotPiensa() ? '<button class="enlace" id="cocina-gustos">Tus gustos para los menús</button>' : '');
  $('cocina-cuerpo').querySelectorAll('[data-cocina]').forEach((c) => c.addEventListener('change', () => {
    cocinaMarcados = c.checked ? cocinaMarcados.concat(c.dataset.cocina) : cocinaMarcados.filter((f) => f !== c.dataset.cocina);
    pintarCocina();
  }));
  $('cocina-crear').addEventListener('click', () => crearMenus(cocinaMarcados.slice().sort().slice(0, 7), $('cocina-crear')));
  $('cocina-compra').addEventListener('click', () => { cocinaVista = 'compra'; pintarCocina(); $('cocina-cuerpo').parentElement.scrollTop = 0; });
  if ($('cocina-gustos')) $('cocina-gustos').addEventListener('click', () => abrirGustos(null));
}

// Suma los ingredientes de los días con menú (de los marcados; si no hay ninguno marcado con menú, de todos)
function listaDeLaCompra(fechas) {
  const suma = new Map();
  fechas.forEach((iso) => (menuDelDia(iso) || { comidas: [] }).comidas.forEach((c) => (c.ingredientes || []).forEach((i) => {
    const nombre = String(i.nombre || '').trim().toLowerCase();
    if (!nombre) return;
    const unidad = String(i.unidad || '').trim().toLowerCase();
    const clave = nombre + '|' + unidad;
    const previo = suma.get(clave) || { nombre, unidad, cantidad: 0, seccion: SECCIONES_COMPRA.includes(i.seccion) ? i.seccion : 'Otros' };
    previo.cantidad += Number(i.cantidad) || 0;
    suma.set(clave, previo);
  })));
  return [...suma.values()];
}

function cantidadBonita(i) {
  let n = Number(i.cantidad) || 0;
  if (i.unidad === 'g' && n >= 1000) return String(Math.round(n / 100) / 10).replace('.', ',') + ' kg';
  if (i.unidad === 'ml' && n >= 1000) return String(Math.round(n / 100) / 10).replace('.', ',') + ' l';
  n = Math.round(n * 10) / 10;
  const numero = String(n).replace('.', ',');
  if (i.unidad === 'ud') return numero + (n === 1 ? ' unidad' : ' unidades');
  if (i.unidad === 'cda') return numero + (n === 1 ? ' cucharada' : ' cucharadas');
  return numero + (i.unidad ? ' ' + i.unidad : '');
}

function pintarCompra() {
  const conMenu = cocinaDias.filter((f) => menuDelDia(f));
  const elegidos = conMenu.filter((f) => (cocinaMarcados || []).includes(f));
  const dias = elegidos.length ? elegidos : conMenu;
  const clave = 'compra-' + (dias[0] || '');
  let tachados = [];
  try { tachados = JSON.parse(libreta.leer(clave) || '[]'); } catch (e) { tachados = []; }
  const lista = listaDeLaCompra(dias);
  const nombresDias = dias.map((f) => new Date(f + 'T12:00:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' }).replace('.', '')).join(', ');
  $('cocina-cuerpo').innerHTML =
    '<p class="nota">Para ' + escapar(nombresDias) + '. Toca lo que ya tengas o metas en el carro.</p>' +
    SECCIONES_COMPRA.map((sec) => {
      const cosas = lista.filter((i) => i.seccion === sec).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
      if (!cosas.length) return '';
      return '<div class="compra-seccion"><h3>' + escapar(sec) + '</h3>' + cosas.map((i) => {
        const id = i.nombre + '|' + i.unidad;
        const hecho = tachados.includes(id);
        return '<label class="compra-cosa' + (hecho ? ' tachada' : '') + '"><input type="checkbox" data-compra="' + escapar(id) + '"' + (hecho ? ' checked' : '') + '>' +
          '<span>' + escapar(i.nombre.charAt(0).toUpperCase() + i.nombre.slice(1)) + '</span><b>' + escapar(cantidadBonita(i)) + '</b></label>';
      }).join('') + '</div>';
    }).join('') +
    '<div class="cocina-botones"><button class="secundario" id="compra-volver">Volver a los días</button></div>';
  $('cocina-cuerpo').querySelectorAll('[data-compra]').forEach((c) => c.addEventListener('change', () => {
    tachados = c.checked ? tachados.concat(c.dataset.compra) : tachados.filter((x) => x !== c.dataset.compra);
    libreta.escribir(clave, JSON.stringify(tachados));
    c.parentElement.classList.toggle('tachada', c.checked);
  }));
  $('compra-volver').addEventListener('click', () => { cocinaVista = 'dias'; pintarCocina(); });
}

function prepararCocina() {
  $('boton-cerrar-cocina').addEventListener('click', cerrarCocina);
  $('velo-cocina').addEventListener('click', (ev) => { if (ev.target === $('velo-cocina')) cerrarCocina(); });
}
