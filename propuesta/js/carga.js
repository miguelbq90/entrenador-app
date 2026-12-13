// =============================================================
//  LA PANTALLA DE CARGA Y LA MASCOTA
//  Mientras la app lee a tu robot, una mascota calienta en pantalla.
//  Hay dos para elegir en Ajustes:
//   · Pulso: un corazón que corre sobre la línea de un electro.
//   · Relevín: un robot entrenador con sirena, cronómetro y el
//     damero de las ambulancias en la cintura.
//  Son dibujos propios (SVG): no se descarga ninguna imagen.
// =============================================================

const MASCOTAS = {
  pulso: {
    nombre: 'Pulso',
    svg: () => `
<svg viewBox="0 0 200 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Pulso, un corazón corriendo">
  <defs><clipPath id="recorte-electro"><rect x="0" y="0" width="200" height="190"/></clipPath></defs>
  <g clip-path="url(#recorte-electro)">
    <path class="pulso-electro" d="M0 158 H30 l8 -14 l8 30 l10 -52 l9 48 l7 -12 H150 l8 -14 l8 30 l10 -52 l9 48 l7 -12 H270 l8 -14 l8 30 l10 -52 l9 48 l7 -12 H400"
      fill="none" stroke="#4DA3FF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/>
  </g>
  <ellipse class="pulso-sombra" cx="100" cy="178" rx="30" ry="5" fill="#000"/>
  <g class="pulso-pierna-a"><path d="M92 138 L86 166" stroke="#FFD0D0" stroke-width="7" stroke-linecap="round"/><ellipse cx="83" cy="169" rx="9" ry="5" fill="#FFD23F"/></g>
  <g class="pulso-pierna-b"><path d="M108 138 L114 166" stroke="#FFD0D0" stroke-width="7" stroke-linecap="round"/><ellipse cx="117" cy="169" rx="9" ry="5" fill="#FFD23F"/></g>
  <g class="pulso-cuerpo">
    <g class="pulso-brazo-a"><path d="M66 104 L48 118" stroke="#FFD0D0" stroke-width="7" stroke-linecap="round"/></g>
    <g class="pulso-brazo-b"><path d="M134 104 L152 90" stroke="#FFD0D0" stroke-width="7" stroke-linecap="round"/></g>
    <path d="M100 148 C58 122 38 98 52 72 C64 50 92 50 100 72 C108 50 136 50 148 72 C162 98 142 122 100 148 Z" fill="#FF5E62"/>
    <path d="M62 76 C68 62 84 60 92 70" fill="none" stroke="#FF9A9D" stroke-width="5" stroke-linecap="round"/>
    <path d="M50 74 C70 64 130 64 150 74" fill="none" stroke="#FFD23F" stroke-width="9" stroke-linecap="round"/>
    <g class="ojo-parpado"><ellipse cx="86" cy="96" rx="8" ry="9" fill="#fff"/><circle cx="88" cy="97" r="4" fill="#0F1626"/></g>
    <g class="ojo-parpado"><ellipse cx="114" cy="96" rx="8" ry="9" fill="#fff"/><circle cx="116" cy="97" r="4" fill="#0F1626"/></g>
    <path d="M90 114 Q100 122 110 114" fill="none" stroke="#0F1626" stroke-width="3.5" stroke-linecap="round"/>
    <ellipse cx="76" cy="110" rx="5" ry="3" fill="#FF9A9D"/><ellipse cx="124" cy="110" rx="5" ry="3" fill="#FF9A9D"/>
  </g>
</svg>`
  },
  relevin: {
    nombre: 'Relevín',
    svg: () => `
<svg viewBox="0 0 200 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Relevín, un robot entrenador corriendo">
  <ellipse class="robi-sombra" cx="100" cy="179" rx="32" ry="5" fill="#000"/>
  <g class="robi-pierna-a"><rect x="82" y="138" width="12" height="30" rx="6" fill="#A6B2C8"/><rect x="74" y="164" width="22" height="10" rx="5" fill="#1D5BD8"/></g>
  <g class="robi-pierna-b"><rect x="106" y="138" width="12" height="30" rx="6" fill="#A6B2C8"/><rect x="104" y="164" width="22" height="10" rx="5" fill="#1D5BD8"/></g>
  <g class="robi-cuerpo">
    <g class="robi-brazo-a"><rect x="44" y="98" width="26" height="11" rx="5.5" fill="#A6B2C8" transform="rotate(25 66 104)"/></g>
    <g class="robi-brazo-b"><rect x="130" y="98" width="26" height="11" rx="5.5" fill="#A6B2C8" transform="rotate(-25 134 104)"/></g>
    <rect x="62" y="70" width="76" height="74" rx="18" fill="#FFD23F"/>
    <g>
      <rect x="62" y="124" width="76" height="12" fill="#1D5BD8"/>
      <rect x="62" y="124" width="12" height="6" fill="#FFD23F"/><rect x="86" y="124" width="12" height="6" fill="#FFD23F"/><rect x="110" y="124" width="12" height="6" fill="#FFD23F"/><rect x="134" y="124" width="4" height="6" fill="#FFD23F"/>
      <rect x="74" y="130" width="12" height="6" fill="#FFD23F"/><rect x="98" y="130" width="12" height="6" fill="#FFD23F"/><rect x="122" y="130" width="12" height="6" fill="#FFD23F"/>
    </g>
    <circle cx="100" cy="102" r="14" fill="#F4F6FA" stroke="#0F1626" stroke-width="3"/>
    <rect x="97" y="84" width="6" height="5" rx="1.5" fill="#0F1626"/>
    <line class="robi-aguja" x1="100" y1="102" x2="100" y2="92" stroke="#FF5E62" stroke-width="3" stroke-linecap="round"/>
    <rect x="70" y="24" width="60" height="44" rx="14" fill="#F4F6FA"/>
    <rect x="78" y="32" width="44" height="26" rx="9" fill="#0F1626"/>
    <g class="ojo-parpado"><rect x="86" y="39" width="9" height="12" rx="4.5" fill="#4EDFA4"/></g>
    <g class="ojo-parpado"><rect x="105" y="39" width="9" height="12" rx="4.5" fill="#4EDFA4"/></g>
    <rect x="96" y="12" width="8" height="12" rx="3" fill="#A6B2C8"/>
    <circle cx="100" cy="10" r="7" fill="#FF5E62"><animate attributeName="fill" values="#FF5E62;#4DA3FF;#FF5E62" dur="0.8s" repeatCount="indefinite"/></circle>
  </g>
</svg>`
  }
};

function mascotaElegida() {
  const m = libreta.leer('mascota');
  return MASCOTAS[m] ? m : 'relevin';
}

const FRASES_CARGA = ['Atando cordones…', 'Mirando tus turnos…', 'Leyendo tu reloj…', 'Calentando…', 'Repasando tu plan…'];

// Enseña la pantalla de carga hasta que la app tenga tus datos (como mucho, unos segundos)
function empezarCarga() {
  const carga = document.getElementById('carga');
  document.getElementById('carga-escena').innerHTML = MASCOTAS[mascotaElegida()].svg();
  let n = 0;
  const frase = document.getElementById('carga-frase');
  const turno = setInterval(() => { n = (n + 1) % FRASES_CARGA.length; frase.textContent = FRASES_CARGA[n]; }, 900);
  const inicio = Date.now();
  return function terminarCarga() {
    // Al menos un segundo y medio: que dé tiempo a ver a la mascota
    const espera = Math.max(0, 1500 - (Date.now() - inicio));
    setTimeout(() => { clearInterval(turno); carga.classList.add('fuera'); }, espera);
  };
}

// En Ajustes: elegir mascota
function pintarElegirMascota() {
  const caja = document.getElementById('elegir-mascota');
  const elegida = mascotaElegida();
  caja.innerHTML = Object.entries(MASCOTAS).map(([clave, m]) =>
    '<button class="' + (clave === elegida ? 'elegido' : '') + '" data-mascota="' + clave + '" aria-pressed="' + (clave === elegida) + '">' +
    m.svg() + m.nombre + '</button>').join('');
  caja.querySelectorAll('[data-mascota]').forEach((b) => b.addEventListener('click', () => {
    libreta.escribir('mascota', b.dataset.mascota);
    pintarElegirMascota();
  }));
}
