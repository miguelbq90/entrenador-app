# Impulso · la app del robot entrenador 📱

Caja **pública**: es el escaparate que se instala en el iPhone. No guarda ningún dato personal.

Dirección: https://miguelbq90.github.io/entrenador-app/

## Qué hay dentro

| Archivo | Para qué sirve |
|---|---|
| `index.html` | El esqueleto: la pantalla de carga, las pantallas (Hoy, Semana, Progreso, Mi plan, Ajustes), la barra flotante y las ventanas que suben. |
| `css/estilos.css` | El aspecto: colores (oscuro y claro), letra y forma de cada pieza. Los colores de toda la app están arriba, en `:root`. |
| `js/version.js` | El número de versión y la lista de novedades de cada actualización. |
| `js/avisos.js` | Todo lo de los avisos: llaves, permiso y dirección del iPhone. |
| `js/robot.js` | La conexión con la caja privada del robot: leer la libreta y apuntar en el diario. La llave nunca va en el código: la pega cada persona en Ajustes. |
| `js/hoy.js` | La pantalla Hoy: los tres círculos, tu día como línea de tiempo, los botones Hecho/Fallo/Pospuesto, «Enviar a Garmin» / «En tu reloj» (lee `usuarios/<tú>/reloj.json`) y lo que comes hoy. |
| `js/carga.js` | La pantalla de carga: el logo da un empujón y un destello mientras la app lee al robot. |
| `js/progreso.js` | La pantalla Progreso: camino a tu carrera (o al final del plan), cifras, km por semana, ritmos, marcas y tus entrenos. |
| `js/miplan.js` | La pantalla Mi plan: objetivo, ritmos, fases, dieta de cada tipo de día, horarios y reglas. |
| `js/bienvenida.js` | Quien entra por primera vez (sin plan): portada, encuesta de 12 preguntas y espera mientras el robot crea el plan (tarea «Crear plan»). |
| `js/amigos.js` | La pantalla Amigos: los entrenos que otros comparten contigo (los copia el robot a tu caja, `amigos.json`). |
| `js/cocina.js` | Mi cocina: menús por día con tus macros (tarea «Mi cocina») y la lista de la compra de los días que elijas. |
| `js/entrenador.js` | Tu entrenador: en Mi plan, lo que te propone Claude (Aplicar / Ahora no) y «Cuéntale cómo te fue»; en Hoy, la báscula de los domingos; en Progreso, tu peso; en Ajustes, báscula sí o no. Escribe `notas-entrenador.json` y `medidas.json`; lanza la tarea `entrenador.yml`. |
| `js/gasto.js` | «Gasto de Claude» en Ajustes: lo que lleva gastado el robot en la API (lee `gastos-api.json`; solo existe en la caja del titular). |
| `iconos/` | El logo de Impulso en vectorial (`impulso-icono.svg` con fondo, `impulso-simbolo.svg` sin fondo). Los iconos `icon-*.png` salen de ahí. |
| `js/semana.js` | La pantalla Semana: los 7 días con el color de cada tipo de día y lo que ya está hecho. |
| `js/app.js` | La lógica: qué pantalla se ve, cómo se rellena Hoy y qué hace cada botón. |
| `js/robot.js` → `dias.json` | Además de tu plan, la app lee el resumen que el robot prepara cada 2 horas con vuestros calendarios (`usuarios/<tú>/dias.json`). Si aún no existe, la app usa solo el plan. |
| `js/aviso.js` | El aviso de la mañana, entero: la tarjeta de Hoy y la ventana que se abre al tocar la notificación. El aviso lo guarda el cartero (`sw.js`) dentro del iPhone; no sale de ahí. |
| `js/recolocar.js` | «Para no perder progreso»: las propuestas del robot para recolocar entrenos que se caen. Tu decisión (Aceptar / No, gracias) se guarda en `usuarios/<tú>/ajustes.json` de la caja privada. |
| `sw.js` | El cartero: se queda escuchando en el iPhone y enseña los avisos aunque la app esté cerrada. |
| `manifest.webmanifest` | La ficha de la app: nombre, colores e icono. |
| `icon-*.png` | El icono de la pantalla de inicio. |

## Cómo se publica una actualización

1. Se cambia lo necesario en su pieza.
2. Si cambia cómo se usa la app, se sube el número en `js/version.js` y se añaden sus novedades.
   También se cambia el `?v=` de los archivos en `index.html`, para que el iPhone no use copias viejas.
3. Al abrir la app, cada persona ve una sola vez la ventana con las novedades.
