// =============================================================
//  VERSIÓN Y NOVEDADES
//  Cada vez que publiquemos una actualización que cambie cómo se
//  usa la app, subimos el número y añadimos sus novedades arriba.
//  La app enseña la ventana de novedades una sola vez por versión.
// =============================================================

const VERSION = '2.6.2';

const NOVEDADES = [
  {
    version: '2.6.2',
    fecha: '29 de diciembre de 2026',
    cambios: [
      { icono: 'porque', titulo: 'Tú mandas, tu entrenador lo hace', texto: 'Dile «ponme pádel hoy a las 9:30» o «quítame el gimnasio del jueves» y queda hecho, sin pulsar nada más. Hoy y Semana se actualizan solos.' },
      { icono: 'semana', titulo: 'Tu plan no se encoge', texto: 'El calendario cambia el día de tus entrenos, nunca cuántos haces ni sus kilómetros.' }
    ]
  },
  {
    version: '2.6.1',
    fecha: '28 de diciembre de 2026',
    cambios: [
      { icono: 'semana', titulo: 'Entiende las guardias de 24 horas', texto: 'Ese día te quita los entrenos y te propone otro. Y si le cuentas al entrenador un cambio de turno, te cree aunque tu calendario tarde en llegar.' }
    ]
  },
  {
    version: '2.6.0',
    fecha: '25 de diciembre de 2026',
    cambios: [
      { icono: 'conexion', titulo: 'Abre también sin cobertura', texto: 'Si no hay conexión ves tu día, tu semana y tu plan tal como se guardaron la última vez, y te dice de cuándo son. Al volver la cobertura se pone al día sola.' },
      { icono: 'porque', titulo: 'Un tope para el gasto de la IA', texto: 'La charla, los menús y las revisiones comparten un tope al mes. Si se llega, el entrenador te lo dice y vuelve el día 1. Tu plan y tus avisos siguen igual.' }
    ]
  },
  {
    version: '2.5.2',
    fecha: '24 de diciembre de 2026',
    cambios: [
      { icono: 'conexion', titulo: 'Si un aviso no te llega, la app se da cuenta', texto: 'Cuando el aviso de la mañana sale pero tu iPhone no lo recibe, Hoy te lo dice y lo arreglas con un toque.' }
    ]
  },
  {
    version: '2.5.1',
    fecha: '24 de diciembre de 2026',
    cambios: [
      { icono: 'porque', titulo: 'Al posponer, sabes a qué día va', texto: 'Cuando pospones un entreno, sale un cuadro con el día en que lo pondría tu entrenador. Puedes aceptarlo, ver otra opción o no recuperarlo.' },
      { icono: 'semana', titulo: 'Elijo yo el día', texto: 'Ponlo el día y a la hora que quieras. En cada día verás si encaja o por qué tu entrenador no lo haría, pero decides tú.' },
      { icono: 'botones', titulo: 'Lo pospuesto ya no se pierde', texto: 'Si no lo decides en el momento, te espera en Hoy durante una semana.' }
    ]
  },
  {
    version: '2.4.8',
    fecha: '18 de diciembre de 2026',
    cambios: [
      { icono: 'reloj', titulo: 'La respuesta de tu entrenador, en cuanto llega', texto: 'La app mira si ya te ha contestado el doble de a menudo, así que la ves unos segundos antes.' }
    ]
  },
  {
    version: '2.4.7',
    fecha: '18 de diciembre de 2026',
    cambios: [
      { icono: 'porque', titulo: 'Si tu calendario cambia, tu entrenador reajusta', texto: 'Si te surge un torneo de pádel o una cita que rompe tu semana, sale un aviso en rojo con lo que tu entrenador quiere mover y por qué. Aceptas, pides otra opción, eliges tú el día o dejas ese entreno.' }
    ]
  },
  {
    version: '2.4.6',
    fecha: '17 de diciembre de 2026',
    cambios: [
      { icono: 'reloj', titulo: 'Las sesiones de la semana, todas', texto: 'El círculo «Sesiones semana» y el resumen de Semana ahora cuentan todas las sesiones posibles de tu plan, también las de «solo si has dormido» y las opcionales, y los entrenos que tu reloj apuntó por su cuenta. Las que se mueven, se recortan o no caben por tu turno salen de la cuenta.' }
    ]
  },
  {
    version: '2.4.5',
    fecha: '17 de diciembre de 2026',
    cambios: [
      { icono: 'conexion', titulo: 'Más fácil para quien empieza', texto: 'Si alguien abre Impulso en Safari sin instalarla, ya ve cómo instalarla (antes se quedaba en «Cargando tu día…»). Y en Ajustes la conexión sale abierta y vacía, sin datos de otra persona, con mensajes que dicen qué hacer si algo falla.' }
    ]
  },
  {
    version: '2.4.4',
    fecha: '17 de diciembre de 2026',
    cambios: [
      { icono: 'semana', titulo: 'Tope de carga: nunca más de lo que llevas', texto: 'Cada semana, como mucho un 15 % más de los km que corres de verdad, y la tirada como mucho un poco más larga que tu carrera más larga del mes. Si el plan se pasa, el robot lo recorta solo y te dice por qué (✂️). Así no te lesionas al volver de un parón.' }
    ]
  },
  {
    version: '2.4.3',
    fecha: '17 de diciembre de 2026',
    cambios: [
      { icono: 'avisos', titulo: 'Aviso cuando te reaccionan', texto: 'Si un amigo reacciona a tus entrenos, te llega un aviso al móvil (nunca de noche: lo de la noche te llega por la mañana). Al tocarlo se abre Amigos.' }
    ]
  },
  {
    version: '2.4.2',
    fecha: '17 de diciembre de 2026',
    cambios: [
      { icono: 'anillos', titulo: 'Reacciones en Amigos', texto: 'Dale ❤️, 🔥, 💪 o 👏 a los entrenos de tus amigos. Les llega en la próxima actualización, y las que te den a ti las verás arriba en Amigos.' }
    ]
  },
  {
    version: '2.4.1',
    fecha: '16 de diciembre de 2026',
    cambios: [
      { icono: 'charla', titulo: 'Tu entrenador lo resuelve', texto: 'Si algo no encaja, tu entrenador decide el mejor día, te explica por qué y te deja el cambio preparado en la charla. Pulsas «Aplicar» y queda hecho, también en tu reloj.' }
    ]
  },
  {
    version: '2.4.0',
    fecha: '16 de diciembre de 2026',
    cambios: [
      { icono: 'charla', titulo: 'Habla con tu entrenador', texto: 'Nueva pestaña abajo, «Entrenador». Escríbele como en un chat: cómo te has sentido, si algo te molesta, si necesitas cambiar un día… Conoce tu plan, lo que has hecho y tus próximos días. Contesta en alrededor de un minuto.' },
      { icono: 'porque', titulo: 'Tú decides los cambios', texto: 'Si hace falta tocar el plan, te propone los cambios en la misma charla y no cambia nada hasta que pulsas «Aplicar». La charla se guarda solo en tu caja privada.' }
    ]
  },
  {
    version: '2.3.7',
    fecha: '15 de diciembre de 2026',
    cambios: [
      { icono: 'porque', titulo: 'Tus gustos en Mi cocina', texto: 'Antes del primer menú, la app te pregunta qué platos te apetecen (calientes de cuchara, fríos, rápidos…), cuánto tiempo tienes para cocinar, lo que no te gusta y lo que quieras con tus palabras. Los cambias cuando quieras en Semana → Mi cocina → «Tus gustos para los menús».' }
    ]
  },
  {
    version: '2.3.6',
    fecha: '15 de diciembre de 2026',
    cambios: [
      { icono: 'semana', titulo: 'Cuándo trabaja tu pareja', texto: 'Si tu pareja lo comparte, en Hoy ves cuándo trabaja («Ana trabaja desde las 20:30») y sus planes del día, como los ve esa persona. En Semana, sus horas de trabajo.' }
    ]
  },
  {
    version: '2.3.4',
    fecha: '15 de diciembre de 2026',
    cambios: [
      { icono: 'semana', titulo: 'Empezar mañana mismo', texto: 'La encuesta de bienvenida pregunta «¿Cuándo quieres empezar?». Si eliges «Mañana mismo», el plan arranca al día siguiente con unos días suaves hasta el lunes, que es cuando empieza la semana 1.' }
    ]
  },
  {
    version: '2.3.3',
    fecha: '15 de diciembre de 2026',
    cambios: [
      { icono: 'porque', titulo: 'Una bienvenida más discreta', texto: 'La encuesta de las personas nuevas ya no pregunta nada personal. Hay una pregunta abierta y opcional, «¿Algo te ha puesto difícil entrenar?», y cada uno cuenta solo lo que quiera.' },
      { icono: 'porque', titulo: 'Con tus palabras', texto: 'La encuesta acaba con un hueco libre para pedirle a tu entrenador lo que quieras, y el robot le da prioridad. Después, en Mi plan → «Cuéntale cómo te fue» → «Algo general», puedes seguir pidiéndole cosas.' }
    ]
  },
  {
    version: '2.3.1',
    fecha: '15 de diciembre de 2026',
    cambios: [
      { icono: 'anillos', titulo: 'La báscula, solo los domingos', texto: 'La casilla del peso sale en Hoy únicamente los domingos. Si un domingo no te pesas, no pasa nada: la semana siguiente vuelve.' }
    ]
  },
  {
    version: '2.3.0',
    fecha: '15 de diciembre de 2026',
    cambios: [
      { icono: 'porque', titulo: 'Tu entrenador', texto: 'En Mi plan, «Cuéntale cómo te fue»: elige la sesión, marca si te sobró, fue justo, no llegaste o notaste molestias, y escríbelo con tus palabras. Te propone cambios para los próximos 14 días y tú decides si los aplicas.' },
      { icono: 'reloj', titulo: 'Si aplicas, llega al reloj', texto: 'Los cambios que aceptas se ponen en tu plan, en tus días y en lo que se manda a tu reloj. Si no te convencen, «Ahora no» y todo sigue igual.' },
      { icono: 'anillos', titulo: 'La báscula de los domingos', texto: 'El domingo, el aviso te lo recuerda y en Hoy apuntas tu peso (y la cintura, si quieres). Con eso tu entrenador revisa tu semana. En Progreso verás cómo va tu peso.' }
    ]
  },
  {
    version: '2.2.0',
    fecha: '15 de diciembre de 2026',
    cambios: [
      { icono: 'porque', titulo: 'Menús con cantidades', texto: 'Cada plato dice qué lleva y cuánto: «Pechuga de pollo, 150 g». Son para 1 persona y en crudo, tal cual lo pesas antes de cocinar.' },
      { icono: 'anillos', titulo: 'Amigos, en la barra de abajo', texto: 'Tiene su propia pestaña. Si aún nadie comparte contigo, te lo dice; y abajo ves lo que compartes tú.' },
      { icono: 'ajustes', titulo: 'Lo que gasta Claude', texto: 'En Ajustes, el titular de la cuenta ve lo que lleva gastado el robot este mes, lo que le queda, quién lo ha gastado y en qué.' },
      { icono: 'reloj', titulo: 'El pádel, bien apuntado', texto: 'Tu reloj guarda el pádel con otro nombre y la app lo tomaba por un entreno extra. Ya cuenta como el pádel del plan. Y si el pádel está en tu calendario, ya no te avisa de que choca con él.' }
    ]
  },
  {
    version: '2.1.0',
    fecha: '15 de diciembre de 2026',
    cambios: [
      { icono: 'porque', titulo: 'Mi cocina', texto: 'Menús con tus calorías y macros de cada día, con tu desayuno de siempre dentro. Pídelos en la ficha de un día o en Semana → «Mi cocina», y saca la lista de la compra de los días que quieras.' },
      { icono: 'novedades', titulo: 'Impulso para más gente', texto: 'Quien entra por primera vez contesta una encuesta y el robot le crea su plan. Cada persona tiene su propia caja: su llave solo abre sus datos.' },
      { icono: 'anillos', titulo: 'Amigos', texto: 'Si alguien comparte sus carreras y su gym contigo, verás un botón nuevo arriba, junto a Ajustes. En Ajustes → Amigos decides lo tuyo.' },
      { icono: 'ajustes', titulo: 'Sugerencias', texto: 'En Ajustes puedes escribir lo que no se entiende, lo que falla o lo que te gustaría. Llega directo a quien hace la app.' }
    ]
  },
  {
    version: '2.0.2',
    fecha: '14 de diciembre de 2026',
    cambios: [
      { icono: 'novedades', titulo: 'Actualizar sin cerrar la app', texto: 'Cuando haya una versión nueva, arriba saldrá «Hay una versión nueva de Impulso». Pulsa «Actualizar» y listo: ya no hace falta cerrar la app.' }
    ]
  },
  {
    version: '2.0.1',
    fecha: '14 de diciembre de 2026',
    cambios: [
      { icono: 'reloj', titulo: 'Cuándo llega cada carrera al reloj', texto: 'Las carreras que quedan a más de una semana dicen qué día llegarán solas a tu reloj, por ejemplo «Llega a tu reloj el vie 18».' },
      { icono: 'porque', titulo: 'Toca «Lo que comes hoy»', texto: 'La tarjeta se despliega: ahí verás el menú del día cuando lo hayas creado. En la ficha de cada día, también.' }
    ]
  },
  {
    version: '2.0.0',
    fecha: '14 de diciembre de 2026',
    cambios: [
      { icono: 'diseno', titulo: 'Tu app se llama Impulso', texto: 'Logo nuevo, letra de dorsal y colores de deporte: negro, naranja, azul y amarillo. Y modo claro, que sigue el ajuste de tu iPhone.' },
      { icono: 'anillos', titulo: 'Tu logo late al abrir', texto: 'Mientras la app lee tus datos, la flecha da un empujón y un destello. Arriba, tus tres círculos: sesiones, racha y días al 10K.' },
      { icono: 'reloj', titulo: 'Tu carrera, en el reloj', texto: 'Cada carrera de los próximos 7 días dice «En tu reloj». Si cambia algo, pulsa «Enviar a Garmin» y el robot la manda al momento.' },
      { icono: 'botones', titulo: 'Hecho, Fallo y Pospuesto', texto: 'Al marcar Fallo te pregunta por qué. Con molestia toca descansar; con cansancio, el robot te propone algo más suave; si no tuviste tiempo, le busca otro hueco.' },
      { icono: 'semana', titulo: 'Progreso y Mi plan', texto: 'Tus entrenos desde el primer día, tus kilómetros y tus ritmos camino del 10K. Y tu plan entero dentro de la app.' },
      { icono: 'ajustes', titulo: 'Deshacer al recolocar', texto: 'Si aceptas o rechazas mover un entreno sin querer, en Ajustes → «Entrenos recolocados» lo deshaces y el robot vuelve a buscarle hueco.' },
      { icono: 'avisos', titulo: 'Avisos que se arreglan solos', texto: 'Si el iPhone cambia la dirección de los avisos, la app se la pasa sola al robot. Ya no hay que copiar nada en GitHub.' }
    ]
  },
  {
    version: '1.11.0',
    fecha: '14 de diciembre de 2026',
    cambios: [
      { icono: 'novedades', titulo: 'Aviso más corto', texto: 'La notificación de la mañana dice solo tu entreno de hoy y las calorías. Al tocarla se abre tu resumen: lo que toca, lo que hiciste ayer y la dieta del día.' },
      { icono: 'porque', titulo: 'Dieta con tus macros', texto: 'Cada día ves sus calorías y los gramos de proteína, hidratos y grasa. Si tu día cambia (un turno, un día con el bebé), la dieta cambia con él.' }
    ]
  },
  {
    version: '1.10.0',
    fecha: '13 de diciembre de 2026',
    cambios: [
      { icono: 'porque', titulo: 'Para no perder progreso', texto: 'Si un entreno se cae (tu turno, un día con el bebé, salir de noche o lo pospones), el robot busca un hueco que cumpla tus reglas y te lo propone en Hoy. Tú decides con un toque: «Aceptar» o «No, gracias».' },
      { icono: 'semana', titulo: 'Movidos, a la vista', texto: 'En Semana, lo que has movido sale tachado en su día con una flecha (→ sáb 19), y en su nuevo día con ↪.' }
    ]
  },
  {
    version: '1.9.0',
    fecha: '13 de diciembre de 2026',
    cambios: [
      { icono: 'semana', titulo: 'Cada día, entero', texto: 'En Semana, toca un día y se abre con todo: tu turno, cada sesión sin cortar, lo que registró tu reloj y las calorías de la dieta de ese día.' }
    ]
  },
  {
    version: '1.8.0',
    fecha: '13 de diciembre de 2026',
    cambios: [
      { icono: 'semana', titulo: 'Pasa de semana', texto: 'En Semana, usa las flechas ‹ › o desliza el dedo para ver la semana pasada, la que viene o cualquier otra hasta la carrera. Los domingos tienes un botón para ver ya la semana que empieza.' }
    ]
  },
  {
    version: '1.7.1',
    fecha: '9 de diciembre de 2026',
    cambios: [
      { icono: 'actualizar', titulo: 'Actualizar, más claro', texto: 'Al pulsar «Actualizar» ves por qué paso va el robot y, al acabar, qué ha traído tu Garmin: «Completado», «excedido en 1 km» o extra.' }
    ]
  },
  {
    version: '1.7.0',
    fecha: '9 de diciembre de 2026',
    cambios: [
      { icono: 'actualizar', titulo: 'Actualizar al momento', texto: 'Pulsa ⟳ junto a «Tu día» y el robot repasa en ese momento tu Garmin y vuestros calendarios. Tarda menos de un minuto.' }
    ]
  },
  {
    version: '1.6.0',
    fecha: '9 de diciembre de 2026',
    cambios: [
      { icono: 'anillos', titulo: 'Tu Garmin, dentro', texto: 'Lo que registras con el reloj se apunta solo: «Completado» si fue como decía el plan, o «Completado · excedido en 1 km» si no. Lo que no estaba en el plan sale como extra.' },
      { icono: 'porque', titulo: 'Tú dices cómo fue', texto: 'El reloj no sabe cómo te sentiste: en las sesiones de hoy puedes añadir «Me costó» o «Molestia».' }
    ]
  },
  {
    version: '1.5.0',
    fecha: '8 de diciembre de 2026',
    cambios: [
      { icono: 'semana', titulo: 'Hoy y Semana, con tus calendarios', texto: 'La app ya enseña tu turno de verdad, la guardia de tu pareja y si alguna sesión no entra o choca con algo. Lo mismo que dice el aviso.' },
      { icono: 'conexion', titulo: 'Al día cada 2 horas', texto: 'El robot repasa vuestros calendarios cada 2 horas. Si cambiáis algo en vuestro calendario, la app lo verá en poco tiempo.' }
    ]
  },
  {
    version: '1.4.1',
    fecha: '8 de diciembre de 2026',
    cambios: [
      { icono: 'porque', titulo: 'Avisos más claros', texto: 'El aviso te cuenta tu día con frases normales: qué turno tienes, qué ha cambiado respecto al plan y qué hacer si una sesión no entra.' }
    ]
  },
  {
    version: '1.4.0',
    fecha: '8 de diciembre de 2026',
    cambios: [
      { icono: 'novedades', titulo: 'Tu aviso, entero', texto: 'Toca el aviso de la mañana y se abre entero dentro de la app. Y en Hoy lo tienes siempre a mano.' },
      { icono: 'semana', titulo: 'Tu día según vuestros calendarios', texto: 'El aviso ya mira tus turnos, tus citas y la guardia de tu pareja. Si algo cambia el plan o una sesión choca, te lo dice.' }
    ]
  },
  {
    version: '1.3.2',
    fecha: '7 de diciembre de 2026',
    cambios: [
      { icono: 'semana', titulo: 'Pádel a su hora', texto: 'Los martes, pádel de 9:30 a 11:00, y las sesiones de cada día ordenadas por hora.' }
    ]
  },
  {
    version: '1.3.1',
    fecha: '7 de diciembre de 2026',
    cambios: [
      { icono: 'semana', titulo: 'Horas en cada sesión', texto: 'Gimnasio a las 12:30, carreras a las 17:00, tiradas a las 16:00 y a las 16:30 los días de noche. En Hoy, en Semana y en el aviso.' },
      { icono: 'novedades', titulo: 'Actualizaciones al momento', texto: 'La app comprueba si hay versión nueva cada vez que la abres.' }
    ]
  },
  {
    version: '1.3.0',
    fecha: '7 de diciembre de 2026',
    cambios: [
      { icono: 'semana', titulo: 'Tu semana', texto: 'Los 7 días de la semana, cada uno con el color de cómo es: noche, libre, festivo o con el bebé.' },
      { icono: 'botones', titulo: 'De un vistazo', texto: 'Qué toca cada día y una marca en los días que ya has cumplido.' }
    ]
  },
  {
    version: '1.2.0',
    fecha: '7 de diciembre de 2026',
    cambios: [
      { icono: 'conexion', titulo: 'Conectada a tu robot', texto: 'La app lee tu libreta: en Hoy ves tu turno y tus sesiones con su hora.' },
      { icono: 'botones', titulo: 'Apunta cómo fue', texto: 'Hecho, Me costó, Posponer o Molestia, con un toque. Queda en tu diario.' },
      { icono: 'anillos', titulo: 'Anillos de verdad', texto: 'Sesiones de la semana y días de racha, calculados con tu diario.' },
      { icono: 'porque', titulo: 'Por qué hoy', texto: 'Una explicación según tu turno: saliente, noche o día.' }
    ]
  },
  {
    version: '1.1.0',
    fecha: '7 de diciembre de 2026',
    cambios: [
      { icono: 'diseno', titulo: 'Diseño nuevo', texto: 'Colores, letra y anillos inspirados en las mejores apps de entrenamiento.' },
      { icono: 'barra', titulo: 'Barra flotante', texto: 'Las secciones ahora están en una barra de cristal abajo, como en el nuevo iPhone.' },
      { icono: 'ajustes', titulo: 'Avisos en Ajustes', texto: 'Desde Ajustes ves si tus avisos están activos y puedes rehacerlos.' },
      { icono: 'novedades', titulo: 'Ventana de novedades', texto: 'Con cada actualización verás aquí lo que ha aprendido tu robot.' }
    ]
  }
];
