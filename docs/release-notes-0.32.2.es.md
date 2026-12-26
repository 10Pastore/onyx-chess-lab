# Onyx Chess Lab 0.32.2

Correcciones de fallos reportados por usuarios en las partidas contra motores, el tablero, la importación de PGN y la ventana, y un botón para vaciar el repaso de tácticas falladas.

## Táctica

- «Vaciar repaso», en «Repaso de tácticas falladas», quita de una vez todas las tácticas pendientes, con confirmación. Tu Elo táctico, tus mejores resultados y tus sets se quedan como están.

## Jugar contra motores

- El «ELO solicitado al motor» funciona también con motores que escriben la opción con espacios, como Dragon de Komodo («UCI Elo» en vez de «UCI_Elo»). Antes Onyx no la enviaba y el motor jugaba con toda su fuerza.
- Al pasar a Maia o DSC y volver a otro motor, se recuperan su modo de búsqueda, su categoría y su Elo. Antes se quedaba en profundidad 1. También en el Generador de partidas modelo.
- Al configurar una partida en un panel estrecho, los formularios de blancas y negras se apilan, cada uno con su título. Antes, al elegir un motor para las negras, el suyo quedaba fuera de la vista.

## Tablero e importación

- El tablero ya no salta cuando el motor pasa de cargar a mostrar sus líneas, ni al terminar el análisis.
- El botón de cerrar del editor de posición responde en toda su superficie, y es un poco más grande.
- Al importar un PGN pegado como texto con «Guardar en una colección», la partida se guarda en tus archivos. Antes iba a una carpeta temporal.

## Ventana

- La pantalla completa ya no deja una franja negra abajo cuando la ventana estaba maximizada, y al salir vuelve a estarlo.
- F11 activa y desactiva la pantalla completa, y puedes cambiarlo en «Atajos de teclado».
- Los botones de minimizar y maximizar ya no se ven negros al pasar el ratón en el tema claro, y los menús de la barra superior siguen el tema de Onyx y no el del sistema.

Tus repertorios, estudios, libros, progreso de entrenamiento, bases, análisis, gemelos y ajustes se conservan.
