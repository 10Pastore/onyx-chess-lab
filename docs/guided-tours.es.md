# Recorridos guiados (I-81)

Propuesta del 2026-12-11, implementada el mismo día en Táctica. Los textos se escriben en
español y se traducen al inglés. Las demás lenguas usan el texto en inglés, como el resto de la app.

## 1. Cómo funciona

- **Botón «?»:** pasa a ser un menú con dos opciones:
  - **«Recorrido por esta pantalla»**: abre las tarjetas que señalan cada parte.
  - **«Qué se puede hacer aquí»**: la ayuda escrita de ahora, que se queda como resumen.
- **Primera visita:** una tarjeta pequeña junto al «?» pregunta «¿Te enseño esta pantalla en un
  minuto?», con «Empezar» y «Ahora no». Nunca arranca sola, y sale una vez por pantalla.
- **Tarjeta de cada paso:**
  - Señala un elemento, que queda resaltado con un borde. El resto de la pantalla se oscurece un
    poco.
  - Lleva título, dos o tres frases, «3 de 7», «Atrás», «Siguiente» y «Saltar».
  - Escape la cierra y las flechas del teclado avanzan.
- **Pasos que no aplican:** si lo señalado no está en pantalla, el paso se salta. Pasa, por
  ejemplo, con las carpetas cuando no hay ninguna, o con el cronómetro si el set no lo usa.
  Cuando hace falta, la pantalla se desplaza hasta el elemento.
- **Qué se recuerda:** que el recorrido se vio o se saltó. «Volver a mostrar», en Ajustes ›
  Consejos de primer uso, vuelve a ofrecerlo.
- **Técnica:**
  - Un componente propio con Mantine, sin dependencias nuevas.
  - Cada elemento señalado lleva un atributo `data-tour="tactics.rating"`.
  - Los textos van en `tourContent.ts`, junto a `sectionHelpContent.ts`.
- **Extensión:** 7 pasos como máximo por pantalla. Lo que no quepa se queda en la ayuda escrita.

## 2. Táctica · panel principal

1. **`tactics.header` · «Táctica en un minuto»**
   Aquí entrenas táctica con sets de ejercicios. Cada set guarda su progreso, así que puedes dejarlo a medias y seguir otro día. Te enseño dónde está cada cosa.

2. **`tactics.progress` · «Tu nivel y tus fallos»**
   Tu Elo táctico funciona como el de Lichess: se mueve con el primer intento de cada puzzle del entrenador, según su rating; tus sets no lo cambian. Lo que fallas vuelve solo al «Repaso de tácticas falladas» hasta que lo dominas (apaga «Añadir fallos» si no lo quieres).

3. **`tactics.set-play` · «Dos formas de jugar un set»**
   «Continuar» sigue donde lo dejaste, a tu ritmo. «Rápido» juega los mismos ejercicios contra el reloj: Tormenta, Racha o Contrarreloj. No cambia el progreso del set y guarda tu récord en cada formato.

4. **`tactics.set-card` · «Todo sobre un set»**
   Los iconos de abajo muestran sus estadísticas, listan sus ejercicios y cambian su configuración: quién mueve primero, qué variantes cuentan y el cronómetro. En el menú ⋯ está «Entrenar fallados», para repetir solo los que aún fallas.

5. **`tactics.folders` · «Agrupa tus sets»**
   Una carpeta junta varios sets, como los capítulos de un libro. Cada set sigue con su propio progreso, y puedes entrenar la carpeta entera mezclando sus ejercicios.

6. **`tactics.puzzle-db` · «Millones de puzzles»**
   Con la base de Lichess tienes un entrenador de puzzles sin fin que mide tu Elo táctico. «Crear un set» hace uno a medida: por tema, nivel, número de piezas o longitud de la solución.

7. **`tactics.import` · «Tus propios ejercicios»**
   Importa un PGN como set, o una carpeta de PGN como carpeta: un set por archivo. Puedes repetir este recorrido cuando quieras desde el «?» de arriba.

## 3. Táctica · sesión de un set

Se ofrece la primera vez que se entra a un set; su «?» de la cabecera lo repite.

1. **`tactics-session.turn` · «Tu turno»**
   Aquí ves quién juega y qué buscar. Mueve en el tablero: Onyx comprueba cada jugada y, mientras la solución sigue, responde por el rival.

2. **`tactics-session.mode` · «Cómo jugar este set»**
   Ahora juegas a tu ritmo. Desde aquí cambias a Tormenta, Racha o Contrarreloj con los mismos ejercicios, sin perder tu progreso.

3. **`tactics-session.visual` · «Entrena la visualización»**
   «Sin piezas» oculta las piezas y Onyx lo recuerda para los siguientes ejercicios: mira la posición en «Normal» antes de cambiar. «A ciegas» muestra la posición de antes, sin la última jugada del rival (o sin toda la línea en los cursos de visualización), y juegas desde la posición que imaginas.

4. **`tactics-session.timer` · «Tu tiempo»**
   Mide cada ejercicio y, en Woodpecker, el ciclo entero. Páusalo cuando te levantes.

5. **`tactics-session.help` · «Si te atascas»**
   La pista marca algo en el tablero, y si la pulsas otra vez ves la jugada entera. Usar la pista o ver la solución cuenta como fallo, así que el ejercicio volverá en el repaso. «Analizar posición» la abre en el tablero, con el motor.

6. **`tactics-session.navigation` · «Moverte por el set»**
   Salta a cualquier ejercicio o vuelve al primero sin terminar; tu punto de reanudación no se pierde. Aquí también está el avance automático al siguiente.

## 4. Cambios de interfaz en Táctica (aprobados e implementados el 2026-12-11)

- T-1: «Revisar» de la tarjeta del set → «Ver ejercicios», para no confundirlo con «Repasar».
- T-2: «Abrir entrenador de bases» → «Entrenador de puzzles».
- T-3: Estadísticas, Ver ejercicios, Configurar y Borrar pasan a una fila de iconos con su
  nombre al pasar el ratón.
- T-4: fuera la línea «Progreso X % · Siguiente: N» de la tarjeta del set.
- T-5: «Sets disponibles» → «Tus sets».
- Formatos rápidos: menú «Cómo jugar este set» en la cabecera de la sesión y botón «Rápido» en la
  tarjeta del set, con el récord de cada formato.
- El deslizador de rating ya no desborda «Crear un set» ni los filtros del entrenador.

## 5. Entrenador de puzzles

El «?» está junto al título del panel, «Entrenador de puzzles».

1. **`puzzles.source` · «Elige qué puzzles salen»**
   Elige la base de puzzles y, en «Filtros», el rango de Elo («Mi nivel» lo centra en el tuyo), los temas, la calidad y la longitud de la solución. Ahí también están las opciones: dificultad progresiva, ocultar el Elo, pasar solo al siguiente o jugadas candidatas.

2. **`puzzles.modes` · «Cuatro formas de jugar»**
   «Libre» va a tu ritmo. «Contrarreloj» da el mismo tiempo a cada puzzle. «Tormenta» y «Racha» suben la dificultad solas y guardan tu récord. Solo «Libre» y «Contrarreloj» mueven tu Elo táctico, y solo cuenta el primer intento.

3. **`puzzles.turn` · «Tu puzzle»**
   Aquí ves quién juega y el Elo del puzzle. El rival hace la primera jugada y tú buscas la respuesta en el tablero.

4. **`puzzles.help` · «Si te atascas»**
   La pista primero marca la pieza y, si la pulsas otra vez, la jugada. Usarla o ver la solución cuenta como fallo, y el puzzle va al repaso de tácticas falladas.

5. **`puzzles.next` · «Guárdalo o analízalo»**
   El marcador guarda en uno de tus sets un puzzle que ya terminaste. La lupa lo abre en el tablero de análisis, con el motor.

6. **`puzzles.stats` · «Cómo vas»**
   Tu Elo táctico (con «?» mientras es provisional), tu precisión y cuántos llevas seguidos. Debajo, en «Esta sesión», puedes volver a cualquier puzzle de hoy.

Cambios de interfaz aprobados e implementados el 2026-12-11:

- P-1: el panel va en el orden de uso: base y filtros, modo, turno, Pista y Ver solución,
  «Siguiente puzzle», estadísticas y «Esta sesión».
- P-2: el engranaje pasa a ser un botón «Filtros» que resume lo activo. Borrar la base pasa a un
  menú «⋯», junto a «Descargar más bases».
- P-3: una sola tira de estadísticas (Mi Elo, Precisión, Seguidos y los tiempos si se registran);
  el Elo del puzzle va en el enunciado.
- P-4: la estadística «Racha» pasa a «Seguidos», para no confundirla con el modo.
- P-5: «ELO» → «Elo».
- P-6: «Borrar sesión» pasa a «Vaciar», junto a «Esta sesión».
- P-7: la pestaña y el panel se llaman «Entrenador de puzzles», y el turno sigue el estilo de la
  sesión de un set.

## 6. Tablero

El «?» está a la derecha de las pestañas Análisis, Base de datos e Información. Las marcas
`panel.notation` y `panel.footer` están en `RightColumn`, así que valen para cualquier pantalla con
tablero.

1. **`board.board` · «El tablero»**
   Mueve las piezas aquí y dibuja flechas o círculos arrastrando con clic derecho; Ctrl+L los borra. La barra de la izquierda es la evaluación: clic derecho o Z la ocultan.

2. **`board.engine` · «El motor»**
   El interruptor enciende el análisis. Los números son las líneas, los núcleos y la memoria; púlsalos para cambiarlos. Con «+» comparas con otro motor, y la espada (T) muestra qué amenaza el rival. La barra espaciadora juega la mejor jugada.

3. **`board.analysis` · «Análisis y revisión»**
   «Motores» muestra las líneas completas. «Revisión» analiza la partida entera: precisión de cada bando, errores y momentos clave.

4. **`board.database` · «¿Qué se juega aquí?»**
   Las jugadas y partidas que llegaron a esta posición, en tu base local, en Lichess o en partidas de maestros. Con una base local también ves los planes típicos y el informe de la apertura.

5. **`panel.notation` · «La partida»**
   Pulsa una jugada para ir a ella. Los iconos de arriba ocultan las jugadas, cambian a vista de tabla y muestran u ocultan comentarios y variantes. «!?» abre la barra para anotar jugadas.

6. **`board.actions` · «Guárdala o sigue con ella»**
   Guarda la partida, edita la posición o sigue jugando desde aquí. En «⋯» están exportar, crear un repertorio desde aquí, añadirla a un estudio y más.

7. **`panel.footer` · «Muévete por la partida»**
   Las flechas avanzan y retroceden (también con ← y →) y la de los lados gira el tablero. Cada panel se pliega con su flecha y se agranda con doble clic en su título.

Cambios de interfaz aprobados e implementados el 2026-12-11:

- B-1: la columna junto a la notación deja a la vista Guardar, Editar posición y Jugar desde aquí
  (y Deshacer jugada en las partidas). El resto va al menú «⋯», al final, con texto y en grupos:
  archivo, «Esta posición» y «Añadir a».
- B-2 (a revisar por el autor): las subpestañas verticales de Análisis pasan a una barra arriba,
  como la de Base de datos. «Logs» pasa a «Registro».
- B-3: el «Reporte» de la partida pasa a «Revisión» («Revisar partida»), para no confundirlo con
  el «Informe» de la apertura.
- B-4: el resultado al final de la notación y «Deshacer jugada» ya se traducen.
- B-5: la flecha que vuelve a mostrar la barra de evaluación explica qué hace y su tecla.
- B-6: la amenaza del rival usa una espada; la diana queda para Práctica.

## 7. Aperturas · biblioteca y repertorio

Dos recorridos: `openings` en la biblioteca de repertorios y `openings-repertoire` en la página de
cada repertorio. «Gestionar repertorios» y el panel de Práctica del tablero quedan para la
siguiente ronda.

Biblioteca:

1. **`openings.header` · «Tus repertorios»**
   Aquí están tus repertorios de apertura. Cada uno se divide en secciones (una variante, un sistema) con las líneas que entrenas.

2. **`openings.new` · «Empieza uno»**
   Créalo vacío, importa un PGN o deja que Onyx lo genere con las estadísticas de partidas (Lichess o tus bases), comprobando cada jugada con el motor.

3. **`openings.progress` · «Cómo vas»**
   El tramo claro son las líneas aprendidas; el oscuro, las que ya practicaste al menos una vez.

4. **`openings.actions` · «Aprender, repasar, entrenar»**
   «Aprender» enseña líneas nuevas, unas pocas cada vez: primero las ves y luego las juegas de memoria. «Repasar» trae las que tocan hoy, y es lo que las mantiene en tu memoria. «Entrenar» practica las aprendidas cuando quieras; en su flecha está el «Repaso continuo», que no acaba y te lleva a las jugadas que más fallas.

5. **`openings.explore` · «Entra al repertorio»**
   Abre sus secciones y las herramientas para buscar una jugada o ver qué respuestas del rival no cubres.

6. **`openings.manage` · «Ordena tus repertorios»**
   Crea secciones, importa más partidas, elige qué líneas se entrenan y mira qué posiciones te cuestan más.

Página del repertorio:

1. **`openings-repertoire.actions` · «Todo el repertorio»**
   Aprender, Repasar y Entrenar funcionan igual que en la biblioteca, pero con todas las secciones juntas.

2. **`openings-repertoire.tools` · «Encuentra y completa»**
   «Buscar una jugada» la localiza en todas las secciones, entrenadas o no. «Comprobar cobertura» lista las respuestas del rival que tu repertorio no contesta, de más a menos frecuentes; desde ahí puedes generar las tuyas.

3. **`openings-repertoire.progress` · «Cómo vas»**
   Lo mismo que en la biblioteca, para este repertorio.

4. **`openings-repertoire.section` · «Cada sección por separado»**
   Cada sección tiene sus propios botones. «Ver líneas» muestra cada línea completa y su estado: nueva, aprendida, toca repasar o en pausa.

5. **`openings-repertoire.more` · «Exportar y gestionar»**
   Exporta el repertorio a PGN o ve a gestionarlo.

Cambios de interfaz aprobados e implementados el 2026-12-11:

- A-1: una sola barra de progreso con dos tramos (practicadas y aprendidas sin practicar), en la
  biblioteca, el repertorio y cada sección.
- A-2: solo se rellena el botón del siguiente paso: Repasar si toca, si no Aprender si quedan
  líneas nuevas, si no Entrenar.
- A-3: el libro con degradado pasa a un rey; el fondo sigue indicando el bando (ver sección 8).
- A-4: «Nuevo repertorio ▾» con crear vacío, importar PGN y generar con estadísticas (abre el
  generador desde la posición inicial). «Gestionar» queda aparte.
- A-5: la cabecera del repertorio deja Aprender, Repasar, Entrenar y «⋯» (Exportar, Gestionar);
  «Buscar una jugada» y «Comprobar cobertura» van en su fila bajo el título.
- A-6: las tarjetas de sección pierden el icono de carpeta y el contador repetido.

## 8. Aperturas · Gestionar y Práctica

`openings-manage` en «Gestionar repertorios» (abre el primer repertorio si están todos cerrados) y
`openings-practice` en el panel de Práctica del tablero: el «?» de las pestañas ofrece este
recorrido cuando la pestaña Práctica está abierta, y despliega el panel si estaba plegado.

Gestionar:

1. **`openings-manage.list` · «Tus repertorios»**
   Abre uno para ver sus secciones y líneas. Arrastra secciones y líneas para ordenarlas.

2. **`openings-manage.repertoire` · «Haz crecer el repertorio»**
   Añade secciones o importa partidas de un PGN. «Posiciones difíciles para mí» muestra dónde es más fácil que alguien de tu nivel se equivoque (con Stockfish y Maia). En «⋯» están consolidar secciones, exportar, editar y eliminar.

3. **`openings-manage.section` · «Cada sección»**
   «Editar y analizar» la abre en el tablero. Puedes añadir líneas o practicarla. En «⋯» la configuras (qué ramas se entrenan) o importas un PGN solo en ella.

4. **`openings-manage.new` · «Empieza otro»**
   Créalo vacío, importa un PGN o genéralo con estadísticas.

5. **`openings-manage.options` · «Cómo entrenas»**
   Cuántas líneas nuevas por sesión, cuántas veces de memoria para darla por aprendida, la pausa entre jugadas, si aceptar buenas jugadas fuera del repertorio y si preguntarte la dificultad al acabar cada línea.

Práctica:

1. **`practice.train` · «Juega tu repertorio»**
   Tú juegas tu bando y el rival responde solo. Si te atascas, «Mostrar jugada» te la enseña, pero cuenta como fallo.

2. **`practice.summary` · «Cómo vas»**
   Cuántas posiciones has practicado, cuántas tocan repasar y cuántas son nuevas, más los aciertos, la precisión y la racha de la sesión.

3. **`practice.play` · «Al terminar una línea»**
   Te pregunta qué tal te salió, y con eso Onyx decide cuándo vuelve a pedírtela. Puedes hacer que lo calcule solo en Gestionar › Opciones de entrenamiento.

4. **`practice.build` · «¿Qué te falta?»**
   Compara tu repertorio con una base de referencia: qué juega el rival en cada posición, cuántas respuestas cubres y dónde está el hueco más grande.

5. **`practice.more` · «Más opciones»**
   Ver todas las posiciones, el historial de intentos o reiniciar el progreso del repertorio.

Cambios de interfaz aprobados e implementados el 2026-12-11:

- G-1: orden de la página: «Mis repertorios» con su lista, la tarjeta «Nuevo repertorio» (Vacío ·
  Desde un PGN · Generado) y las opciones de entrenamiento en su propia tarjeta. Antes la lista
  salía encima de su título. El menú de la biblioteca abre la pestaña que toca (`#create`,
  `#import`).
- G-2: cada repertorio deja a la vista Añadir sección, Importar y Posiciones difíciles para mí;
  el resto va en «⋯», con Eliminar aparte y en rojo.
- G-3: cada sección deja Editar y analizar, Añadir línea y Practicar; «⋯» con Importar PGN,
  Configurar y Eliminar.
- G-4: «Dif.» → «Dificultad».
- PR-1: «Más opciones» con todas las posiciones, el historial de intentos y Reiniciar progreso.
- PR-2: el resumen dice Practicadas · Por repasar · Nuevas, como la biblioteca.
- PR-3: el «?» del tablero ofrece el recorrido de Práctica en esa pestaña.

Además, las tarjetas de la biblioteca mantienen su fondo con degradado (azul para blancas, oscuro
para negras) y el libro pasa a ser un rey; el generador abierto fuera del tablero empieza desde la
posición inicial y ofrece «Empezar desde otra posición».

## 9. Jugadores

Cuatro recorridos: `players` en el «?» de la columna izquierda, y `player-analysis`,
`player-preparation` y `player-training` en un «?» pequeño al final de la barra de pestañas de la
ficha, que solo aparece en esas tres pestañas. La invitación de cada pestaña espera a que se haya
visto el recorrido general (`inviteAfter`), para que nunca salgan dos a la vez.

Jugadores:

1. **`players.search` · «Busca a cualquiera»**
   Escribe un nombre para buscarlo en tus bases locales.

2. **`players.online` · «O tráelo de internet»**
   Descarga las partidas de cualquier usuario de esas webs y crea su ficha.

3. **`players.list` · «Tus fichas»**
   Tus cuentas salen arriba. Las fichas guardadas se agrupan en rivales, alumnos y otros.

4. **`players.card` · «La ficha»**
   Guárdala para no tener que buscarla otra vez. En «Ficha ⋯» editas sus notas, unes varias cuentas del mismo jugador, añades partidas o enlazas su perfil FIDE.

5. **`players.tabs` · «Conócelo y prepárate»**
   Resumen, Partidas, Aperturas y Rivales cuentan cómo juega. Análisis lo estudia con el motor; Preparación te ayuda a jugarle, y Entrenamiento convierte tus errores en ejercicios.

6. **`players.filters` · «Qué partidas cuentan»**
   Elige ritmos, periodo, color o solo las últimas partidas. Todas las pestañas usan esta selección, salvo Análisis, que tiene la suya.

Análisis:

1. **`player-analysis.generate` · «Empieza aquí»**
   Calcula el perfil del jugador con sus partidas: resultados frente a lo esperado por rating, aperturas y hallazgos. En «⋯» guardas versiones para compararlas más adelante, o lo exportas.

2. **`player-analysis.filters` · «Qué partidas analiza»**
   Son propios de esta pestaña, porque cada análisis se guarda con los suyos.

3. **`player-analysis.sections` · «Lo que encontró»**
   Resultados, Por apertura y Hallazgos, cada hallazgo con la partida que lo demuestra.

4. **`player-analysis.engine` · «Más a fondo»**
   Analiza con el motor una muestra de partidas (ritmos, cuántas y cuánto tiempo por posición). Eso alimenta los errores y las fugas de Entrenamiento.

Preparación:

1. **`player-preparation.nav` · «Seis maneras de prepararte»**
   Cómo jugarle, Repertorio probable, Posiciones clave, Estructuras, Contra mi repertorio y Bot gemelo.

2. **`player-preparation.howTo` · «Dónde flojea»**
   Líneas, estructuras y tipos de partida donde puntúa por debajo de lo que predice su rating.

3. **`player-preparation.book` · «Qué juega»**
   Sus jugadas con cada color y cómo le van. Mueve las piezas para probar cualquier línea.

4. **`player-preparation.twin` · «Juega contra él»**
   Un bot que imita su repertorio, su nivel y su tiempo de reflexión.

5. **`player-preparation.prepare` · «Llega preparado»**
   Genera líneas contra su repertorio real, o busca sorpresas que casi nunca ha visto.

Entrenamiento:

1. **`player-training.queue` · «Tus errores, como ejercicios»**
   Los errores de las partidas analizadas vuelven con repaso espaciado hasta que encuentres una jugada mejor.

2. **`player-training.diagnosis` · «Qué entrenar primero»**
   Cada punto lleva su evidencia y un paso concreto.

3. **`player-training.practice` · «Rejuega tus posiciones»**
   Posiciones donde ibas claramente mejor (o peor), para jugarlas de nuevo contra un bot humano (DSC o Maia) al nivel de aquel rival.

4. **`player-training.leaks` · «Dónde regalas puntos»**
   Tus errores por categorías, los más costosos primero. Todo esto sale de las partidas que analizaste con el motor en Análisis.

Cambios de interfaz aprobados e implementados el 2026-12-12:

- J-1: los filtros de la ficha (ritmos, periodo, color, últimas N) van en un botón «Filtros» que
  resume lo elegido, con «Quitar filtros»; al lado se ve siempre cuántas partidas cuentan. Los de
  Análisis (fechas, color, Elo rival, ritmo) usan el mismo botón.
- J-2: una línea separa las pestañas para conocer al jugador (Resumen, Partidas, Aperturas,
  Rivales) de las herramientas (Análisis, Preparación, Entrenamiento).
- J-3: dentro de Análisis, «Resumen» → «Resultados» y «Aperturas» → «Por apertura».
- J-4: en Preparación, «Preparar líneas ▾» reúne «Líneas contra este rival» y «Sorpresas contra
  este rival»; «Más» queda con Exportar preparación.
- J-5: «?» por pestaña (ver arriba).

Además, Conversión y defensa juega contra el bot humano del catálogo más cercano al rating del
rival de esa partida, con DSC si está instalado (a su rating calibrado) y Maia 3 si no, como el
rival práctico del entrenador de finales. El botón dice «Jugar contra bot humano N» y la sección
muestra qué modelo juega.

## 10. Bases de datos

`databases` en el «?» de la lista (si no hay ninguna base seleccionada, selecciona la primera para
enseñar el panel derecho) y `database` en el «?» nuevo de la vista de una base.

Lista:

1. **`databases.add` · «Consigue partidas»**
   Lo más sencillo es descargar una de las bases que ofrece Onyx, ya preparadas. También puedes convertir tus propios PGN; una base puede tener millones de partidas.

2. **`databases.list` · «Tus bases»**
   Un clic muestra sus datos y opciones a la derecha; un doble clic la abre.

3. **`databases.reference` · «La que usa el tablero»**
   La base de referencia es la que consulta la pestaña Base de datos del tablero mientras analizas. También se marca con la estrella de la tarjeta.

4. **`databases.explore` · «Ábrela»**
   Busca partidas por jugador, rival, Elo, resultado o fechas, y mira sus jugadores y torneos.

5. **`databases.maintenance` · «Mantenla limpia»**
   Añade partidas de otro PGN, expórtala, revisa su calidad, quita partidas repetidas o vacías y une a un jugador que sale con dos nombres.

Una base:

1. **`database.tabs` · «Partidas, jugadores y torneos»**
   Cada jugador tiene su ficha completa, la misma que en Jugadores, y cada torneo su clasificación.

2. **`database.search` · «Busca partidas»**
   Escribe un jugador y, si quieres, su rival. El círculo de cada campo decide con qué color juega. En «Filtros» están el Elo, el resultado y las fechas.

3. **`database.table` · «Ábrelas»**
   Un clic muestra la partida al lado; un doble clic la abre en el tablero para analizarla.

4. **`database.preview` · «Un vistazo»**
   Recorre la partida sin salir de aquí, ábrela para analizarla o bórrala de la base.

El primer paso recomienda descargar las bases que ofrece Onyx. Está escrito para seguir valiendo
cuando llegue el pipeline de bases actualizadas (previsto en aproximadamente un mes); entonces
conviene revisar el catálogo de «Descargar» y, si cambia el nombre, este texto.

Cambios de interfaz aprobados e implementados el 2026-12-12:

- D-1: botón «Añadir base» con texto; en el diálogo, pestañas «Descargar» y «Desde un PGN».
- D-2: la estrella de la tarjeta tiene tooltip («Usar en el tablero») y la base de referencia
  lleva la insignia «Referencia», también en el panel.
- D-3: panel derecho por uso: nombre y cifras, «Explorar partidas» como botón principal, «Uso»
  (referencia e indexada, con su explicación a la vista), Partidas (añadir de un PGN, exportar) y
  Mantenimiento plegado, nombre y descripción, y «Eliminar base» aparte, abajo.
- D-4: búsqueda de partidas con campos «Jugador» y «Rival (opcional)», selector de color traducido
  con tooltip, y los filtros tras un botón «Filtros · N».
- D-5: columnas de las tablas, «Sin Elo», «No se encontraron partidas», el progreso de conversión
  y «Desconocido» traducidos.
- D-6: «?» con recorrido en la lista y en la vista de una base.

La ayuda escrita de la sección se actualizó con los nombres nuevos.

## 11. Libros

`books` en el «?» de la biblioteca y `book` en un «?» nuevo en la barra del lector. Junto a un
libro, la invitación del tablero espera a que se haya visto la del lector (`inviteAfter`).

Biblioteca:

1. **`books.add` · «Añade tus PDF»**
   Pulsa aquí o arrastra los PDF a la ventana. Onyx solo recuerda dónde están: no los copia ni los cambia.

2. **`books.continue` · «Sigue donde lo dejaste»**
   El último libro que abriste, en la página en la que ibas.

3. **`books.grid` · «Tu biblioteca»**
   Abre cualquier libro con un clic. Si moviste el archivo, «⋯ › Localizar el archivo» lo vuelve a encontrar.

Lector:

1. **`book.page` · «Doble clic en un diagrama»**
   Lo monta en el tablero, listo para analizar. También puedes hacer doble clic en una jugada del texto para jugar la línea hasta ella, aunque eso aún está en pruebas y no funciona en todos los libros.

2. **`book.diagrams` · «Encuentra los diagramas»**
   Marca los diagramas de las páginas que ves: verde, seguro; naranja, conviene revisarlo. Con las flechas saltas al anterior o al siguiente.

3. **`book.bar` · «Corrige y mejora»**
   Te dice a quién le toca y de qué página es. Si una pieza está mal, corrígela en el tablero y guárdala: se abrirá así la próxima vez, y Onyx aprende cómo dibuja las piezas ese libro, así que cada corrección mejora las lecturas siguientes.

4. **`book.tools` · «Lee cómodo»**
   Selecciona texto o usa la mano para moverte, salta a una página y ajusta el zoom (también con Ctrl + rueda).

5. **`book.more` · «Más opciones»**
   Cierra el libro, u olvida el estilo aprendido si las lecturas empeoran.

Los diagramas funcionan muy bien y mejoran mucho con las correcciones; la lectura de jugadas del
texto sigue en pruebas (casi no ha servido en los libros del autor), así que el recorrido, la
pista del lector y la ayuda escrita la presentan como «en pruebas».

Cambios de interfaz aprobados e implementados el 2026-12-12:

- L-1: «?» con recorrido dentro del lector.
- L-2: «Olvidar lo aprendido (N)» → «Olvidar el estilo de este libro (N)»; la confirmación
  conserva su explicación.
- L-3: la insignia «Abierto» de las portadas → «En una pestaña».

## 12. Entrenamiento · portada y Finales

`endgames` en el «?» de Finales; si está abierta otra vista, el recorrido vuelve a «Por tema».
El último paso apunta otra vez a los temas, porque la pregunta del resultado sale en una ventana al
abrir una posición.

1. **`endgames.opponent` · «Contra quién juegas»**
   La defensa perfecta (tablas de finales y Stockfish) para aprender la técnica, o un bot humano o gemelo (DSC o Maia) para practicar como en una partida.

2. **`endgames.views` · «Tres maneras de entrenar»**
   Por tema, tus sets importados y mates básicos.

3. **`endgames.themes` · «Elige un tema»**
   Cada tema agrupa posiciones de un tipo de final, con cuántas has completado. Ábrelo para ver sus posiciones.

4. **`endgames.random` · «Sin pensarlo»**
   Onyx elige una de las posiciones que estás viendo.

5. **`endgames.themes` · «Primero, adivina»**
   Al abrir una posición, te pregunta el resultado con juego perfecto: así entrenas la valoración, no solo la técnica. Después la analizas, la entrenas o la juegas.

Cambios aprobados e implementados el 2026-12-12:

- E-1: portada de Entrenamiento con insignias traducidas y en plural («N sets», «N repertorios»
  en Aperturas) y descripciones que dicen qué hay en cada área.
- E-2: recorrido de Finales.

La ruta `/training/library` (biblioteca de entrenamiento antigua) no se enlaza desde ningún sitio;
se deja como está, por si se decide borrarla.

## 13. Jugar y Torneos

`play` en un «?» nuevo en la cabecera del panel de la partida (solo al configurar una partida, fuera
del generador y de los torneos; si está abierta la configuración a mano, vuelve a la del bot) y
`tournaments` en el «?» de la portada de Torneos.

Jugar:

1. **`play.opponent` · «Elige contra quién juegas»**
   Bots humanos de todos los niveles, cada uno con su carácter y su repertorio. Juegan con DSC si está instalado, y si no con Maia 3. Para jugar contra el gemelo de un jugador, ábrelo desde su ficha en Jugadores.

2. **`play.clock` · «El reloj»**
   Elige un ritmo. Con «Tiempo de reflexión humano» (en «Opciones avanzadas»), el bot piensa como una persona según su reloj.

3. **`play.help` · «Juega con red»**
   Te avisa cuando una jugada es claramente mejor que las demás y, si quieres, te da pistas: primero la pieza y luego la jugada.

4. **`play.rated` · «¿Cuenta para tu rating?»**
   Las partidas puntuables cambian tu rating en ese ritmo; las amistosas no. Deshacer una jugada convierte la partida en amistosa.

5. **`play.color` · «Los detalles»**
   Elige color. En «Opciones avanzadas» están tu nombre, el motor y el libro de aperturas. Si prefieres montarlo todo a mano (motor contra motor, dos personas…), usa «Configurar jugadores a mano».

6. **`play.history` · «Tus partidas contra bots»**
   Cada partida queda guardada, con tu resultado contra cada bot.

Torneos:

1. **`tournaments.calendar` · «Torneos listos»**
   Uno diario, uno semanal y uno mensual, creados en tu ordenador según la fecha. Pulsa «Inscribirme».

2. **`tournaments.templates` · «Empieza un torneo»**
   Cada plantilla te arma el cuadro: todos a tu nivel, tú de favorito, un gigante entre los jugadores…

3. **`tournaments.options` · «A tu medida»**
   Formato (suizo, todos contra todos o eliminatoria), ritmo, bots y si tus partidas cuentan para tu rating.

4. **`tournaments.list` · «Síguelos»**
   Dentro de cada uno ves tu puesto, la clasificación y las rondas. Desde «Mis partidas» juegas la siguiente o analizas las anteriores; las partidas entre bots se simulan al instante.

Cambios aprobados e implementados el 2026-12-12:

- Ju-1: «White · Random · Black» de la configuración a mano y «White / Black» del registro de
  motores, traducidos.
- Ju-2: «Mediciones de calibración» queda plegada al final; el historial de partidas contra bots
  sigue a la vista.
- Ju-3: «?» con recorrido en el panel de la partida.
- Además, «Configurar jugadores a mano» tiene borde (variante `default`) para que se vea como botón.

## 14. Estudios y Archivos

`studies` en el «?» de Estudios y `files` en un «?» nuevo en la cabecera de Archivos. Importar es un
diálogo claro: sin cambios ni recorrido.

Estudios:

1. **`studies.library` · «Tus estudios»**
   Cada estudio agrupa capítulos; cada capítulo es una partida editable con tus análisis.

2. **`studies.chapters` · «Añade capítulos»**
   En blanco, importados de un archivo PGN o de un texto pegado. «Abrir capítulo» lo lleva al tablero, y tus cambios se guardan con un historial al que puedes volver.

3. **`studies.training` · «Entrénalo»**
   Convierte los capítulos que marques en táctica, en un repertorio de aperturas o en posiciones de final para practicar.

4. **`studies.safety` · «Sin miedo a perder nada»**
   Lo que borras va a la papelera, y la copia de seguridad de «⋯» guarda toda la biblioteca en un archivo.

Archivos:

1. **`files.tree` · «Tus archivos PGN»**
   Los archivos de tu carpeta de documentos, filtrables por tipo (partida, repertorio, torneo, puzzle…). También puedes arrastrar PGN a la ventana.

2. **`files.actions` · «Importa o crea»**
   Importa PGN, o crea archivos y carpetas nuevos con «+».

3. **`files.preview` · «Ábrelo»**
   Al seleccionar un archivo ves sus partidas. Ábrelo en el tablero o, con «Usar en…», conviértelo en un estudio, un repertorio o un set de táctica o de finales.

Cambios aprobados e implementados el 2026-12-12:

- Es-1: en la cabecera de Estudios quedan «Papelera (N)» y «Nuevo estudio»; «Copia de seguridad» y
  «Restaurar copia» pasan a un «⋯».
- Ar-1: en Archivos, un botón «Importar PGN» y un «+» con «Nuevo archivo» y «Nueva carpeta», en vez
  de tres iconos sueltos. Se traduce también «N elementos» de las carpetas.
- Ar-2: ayuda escrita de Archivos (qué es frente a Bases de datos y Estudios) y su recorrido.

## 15. Motores, Cuentas, Ajustes y Generador de partidas modelo

`engines` en un «?» nuevo en la cabecera de Motores (con ayuda escrita) y `generator` en el «?» del
panel del Generador (el mismo sitio que `play`, pero solo en el generador). Cuentas tiene ahora
cabecera con título y «?» solo con ayuda escrita. Ajustes queda sin cambios: el buscador y las
pestañas ya resuelven lo difícil.

Motores:

1. **`engines.model` · «Cómo juegan los bots»**
   Los bots humanos juegan con DSC si tienes la instalación Completa, y si no con Maia 3. «Automático» elige el más realista que tengas; los gemelos eligen el suyo en su perfil.

2. **`engines.list` · «Tus motores»**
   Stockfish y tus otros motores de análisis. Con «Añadir motor» añades uno recomendado o cualquier motor UCI de tu ordenador.

3. **`engines.settings` · «Ajústalo»**
   Nombre, número de líneas y configuración de búsqueda y avanzada (hilos, memoria…) del motor elegido. Si dudas, deja los valores por defecto.

Generador de partidas modelo:

1. **`generator.start` · «Desde dónde empieza»**
   Desde la posición del tablero (tras las jugadas del PGN de origen, si las hay). «Editar tablero / FEN» la cambia.

2. **`generator.players` · «Quién juega»**
   Motores o bots humanos en cada color. La semilla fija el azar de cada jugador, para poder repetir una partida.

3. **`generator.batch` · «Muchas partidas de una vez»**
   Genera varias partidas en segundo plano desde esta posición, alternando colores y con aperturas variadas si quieres, para comparar bots o motores. Los recursos (hilos, memoria) están plegados: los valores por defecto sirven casi siempre.

4. **`generator.history` · «Tus experimentos»**
   Cada lote queda guardado: ábrelo, exporta el PGN o guarda las partidas que te interesen.

Cambios aprobados e implementados el 2026-12-12:

- Mo-1: el «+» suelto de Motores pasa a ser el botón «Añadir motor».
- Mo-2: ayuda escrita de Motores (motores de análisis frente al modelo humano) y su recorrido.
- Cu-1: cabecera «Cuentas» con ayuda escrita (para qué sirve conectar una cuenta, el inicio de sesión
  de Lichess para su explorador y que el análisis está en Jugadores).
- Ge-1: en la ejecución por lotes, la concurrencia, los reintentos y los presupuestos de CPU y
  memoria quedan dentro de «Planificación y presupuestos de recursos», plegado.
- Ge-2: recorrido del Generador. «Torneos de bots» no tiene paso propio: su botón ya dice lo que
  hace.

## 16. Inicio

`home` en un «?» nuevo en la cabecera de Inicio, junto a «Al abrir Onyx». Es la primera invitación
que ve un usuario nuevo. El paso de Primeros pasos se salta si esa guía está oculta; el de la barra
lateral apunta a la lista de secciones (`Sidebar.tsx`).

1. **`home.firstSteps` · «Prepara Onyx»**
   Cuatro pasos para tenerlo todo: motores, una base de partidas, puzzles y tu cuenta. Puedes hacerlos ahora o después desde cada sección.

2. **`home.board` · «Empieza aquí»**
   Abre el tablero para analizar con el motor y el explorador, o importa una partida en PGN o una posición en FEN.

3. **`home.play` · «Juega una partida»**
   Contra bots que juegan como personas, contra un motor o contra otra persona, con reloj.

4. **`home.everything` · «Todo lo demás»**
   Entrenamiento, Jugadores, Torneos, Estudios, Bases de datos, Libros… Cada pantalla tiene su propio «?» con su explicación.

5. **`home.sidebar` · «Siempre a mano»**
   Desde aquí vas a cualquier sección y vuelves a Inicio cuando quieras.

Cambios aprobados e implementados el 2026-12-13:

- In-1 e In-2: «?» con recorrido en Inicio.
- In-3: el paso «Instala los motores» de Primeros pasos menciona que, con la instalación Completa,
  los bots usan DSC.

Pendiente de decidir: reducir los colores de Inicio (hoy cada sección tiene el suyo).

Con esto todas las pantallas previstas tienen ayuda y, donde hacía falta, recorrido.

## 17. Pantallas nuevas

Cada pantalla nueva necesita:

- su `TourId` en `src/state/hints.ts`;
- sus pasos en `tourContent.ts`;
- los atributos `data-tour` en sus elementos;
- `tour="…"` en su `SectionHelp`.
