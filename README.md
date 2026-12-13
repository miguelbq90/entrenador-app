# App del robot entrenador 📱

Caja **pública**: es el escaparate que se instala en el iPhone. No guarda ningún dato personal.

Dirección: https://miguelbq90.github.io/entrenador-app/

## Qué hay dentro

| Archivo | Para qué sirve |
|---|---|
| `index.html` | El esqueleto: las pantallas (Hoy, Semana, Progreso, Ajustes), la barra flotante y la ventana de novedades. |
| `css/estilos.css` | El aspecto: colores, letra y forma de cada pieza. Los colores de toda la app están arriba, en `:root`. |
| `js/version.js` | El número de versión y la lista de novedades de cada actualización. |
| `js/avisos.js` | Todo lo de los avisos: llaves, permiso y dirección del iPhone. |
| `js/robot.js` | La conexión con la caja privada del robot: leer la libreta y apuntar en el diario. La llave nunca va en el código: la pega cada persona en Ajustes. |
| `js/hoy.js` | La pantalla Hoy: tu día como línea de tiempo, los anillos y los botones. |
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
