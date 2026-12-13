# Onyx Chess Lab 0.31.0

Recorridos guiados en todas las pantallas y una interfaz más clara sección por sección, un generador de repertorios con tamaños y estimación de tiempo, aviso al cerrar con pestañas sin guardar, rivales más humanos en Finales, gemelos de élite más fieles y varias correcciones.

## Recorridos guiados

- El «?» de cada pantalla ofrece ahora «Recorrido por esta pantalla»: unas tarjetas señalan cada parte, con «Atrás», «Siguiente» y «Saltar» (Escape lo cierra y las flechas avanzan). La ayuda escrita sigue en «¿Qué puedo hacer aquí?».
- La primera vez que entras en una pantalla, una tarjeta junto al «?» te ofrece el recorrido; nunca arranca solo. «Volver a mostrar», en Ajustes › Consejos de primer uso, lo ofrece de nuevo.
- Hay recorrido en Inicio, Táctica, el Entrenador de puzzles, el Tablero, Aperturas y Práctica, Jugadores (y cada herramienta de la ficha), Bases de datos, Libros, Finales, Jugar, Torneos, Estudios, Archivos, Motores y el Generador de partidas modelo. Archivos, Motores y Cuentas tienen además ayuda escrita.

## Inicio y Tablero

- Al cerrar Onyx con pestañas sin guardar, pregunta «¿Guardar antes de salir?», con «Guardar y salir» o «Salir sin guardar».
- Junto a la notación quedan a la vista Guardar, Editar posición y Jugar desde aquí (y Deshacer jugada en las partidas); lo demás pasa al menú «⋯», con texto y en grupos.
- Las subpestañas de Análisis van en una barra arriba, «Logs» pasa a «Registro» y el «Reporte» de la partida a «Revisión». La amenaza del rival usa una espada, y el resultado y «Deshacer jugada» ya se traducen.
- Corrección: el análisis ya no se queda cargando al recorrer una partida deprisa.
- En Primeros pasos, «Instala los motores» explica que con la instalación Completa los bots usan DSC.

## Táctica y puzzles

- Formatos rápidos: el menú «Cómo jugar este set» de la sesión y el botón «Rápido» de la tarjeta, con el récord de cada formato.
- La tarjeta del set dice «Ver ejercicios» en vez de «Revisar» y reúne Estadísticas, Ver ejercicios, Configurar y Borrar en una fila de iconos; «Sets disponibles» pasa a «Tus sets».
- El Entrenador de puzzles ordena su panel por uso, tiene un botón «Filtros» que resume lo activo y una sola tira de estadísticas; «Racha» pasa a «Seguidos» y «Borrar sesión» a «Vaciar».
- El deslizador de rating ya no desborda «Crear un set» ni los filtros.

## Aperturas

- Una sola barra de progreso con practicadas y aprendidas, y solo se resalta el siguiente paso: Repasar, Aprender o Entrenar.
- «Nuevo repertorio ▾» reúne crear vacío, importar PGN y generar con estadísticas. Gestionar y Práctica muestran a la vista las acciones de uso diario y llevan el resto a «⋯».
- Generador de repertorios: tamaños A lo ancho, Equilibrado (recomendado), A lo largo y Completo, con las posiciones y el tiempo estimados antes de empezar y un aviso si el límite corta líneas. Los ajustes avanzados se agrupan en «Qué cubre» y «Motor y fiabilidad», con el rango de cada valor, y el resultado muestra la cobertura.
- «Buscar una jugada» muestra cómo sigue la línea tras cada resultado.

## Jugadores y gemelos

- Los filtros de la ficha y de Análisis van en un botón «Filtros» que resume lo elegido. Una línea separa las pestañas para conocer al jugador de las herramientas, y en Preparación «Preparar líneas ▾» reúne Líneas y Sorpresas.
- Conversión y defensa juega contra el bot humano del catálogo más cercano al rival de esa partida, con DSC si está instalado y si no con Maia 3.
- Los gemelos de jugadores sobre el tablero usan la escala FIDE de DSC, que los predice mejor. El autoajuste comprueba cada partida con un ajuste hecho sin ella y puede seguir más allá del barrido; con DSC, el rating del rival ya no se topa en 2600.
- El editor del gemelo muestra una tabla por rating con la primera opción y la probabilidad de la jugada real, y explica cuál decide.

## Jugar, bots y Finales

- Los bots de nivel bajo abandonan antes su repertorio, cada partida en un punto distinto: uno de 800 juega de media unas dos jugadas de teoría.
- En Jugar, «Configurar jugadores a mano» se ve como botón, las mediciones de calibración quedan plegadas y los colores se traducen.
- Finales: el rival «Práctico · bot humano o gemelo» es un bot del catálogo o un gemelo guardado, que defiende con su nivel y su estilo, con DSC si está instalado y si no con Maia 3.
- La portada de Entrenamiento describe cada área y cuenta sets y repertorios en plural.
- En el Generador de partidas modelo, la concurrencia y los presupuestos de CPU y memoria de los lotes quedan plegados.

## Bases de datos, Libros, Estudios, Archivos y Motores

- Bases de datos: botón «Añadir base» con pestañas «Descargar» y «Desde un PGN», insignia «Referencia», panel derecho ordenado por uso con «Explorar partidas» como acción principal, búsqueda con «Jugador» y «Rival (opcional)», y columnas y textos traducidos.
- Libros: «Olvidar el estilo de este libro (N)» y la insignia «En una pestaña».
- Estudios: la cabecera deja «Papelera» y «Nuevo estudio»; las copias de seguridad pasan a «⋯».
- Archivos: botón «Importar PGN» y un «+» con Nuevo archivo y Nueva carpeta. Motores: botón «Añadir motor». Cuentas tiene título y ayuda.

Tus repertorios, estudios, libros, progreso de entrenamiento, bases, análisis, gemelos y ajustes se conservan.
