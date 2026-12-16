---
title: Pipeline de bases de datos
description: Cómo se convierten, validan y publican cada mes las bases de partidas y de puzzles que ofrece Onyx.
---

Onyx ofrece bases de partidas y de puzzles listas para usar. Detrás hay un proceso ETL que toma los archivos que publican sus autores, los convierte al formato de Onyx, los comprueba y los publica con su versión, su fuente y su licencia.

## Visión general

| Base | Fuente | Partidas o puzzles | `.db3` | Descarga |
| --- | --- | --- | --- | --- |
| OTB Complete | [LumbrasGigaBase](https://lumbrasgigabase.com/) | 13 478 791 | 3369 MiB | 1166 MiB |
| Online Complete | [LumbrasGigaBase](https://lumbrasgigabase.com/) | 6 787 256 | 1681 MiB | 593 MiB |
| Correspondencia | [Ajedrez Data](https://ajedrezdata.com/) | 1 660 474 | 377 MiB | 120 MiB |
| Puzzles | [Lichess](https://database.lichess.org/#puzzles) | 6 217 718 | 1292 MiB | 350 MiB |

Son las versiones publicadas en diciembre de 2026. Todas pasan por los mismos pasos:

1. **Extraer:** leer el archivo del autor, sin copias intermedias.
2. **Transformar:** convertirlo a SQLite con el esquema y los índices que usa la app.
3. **Validar:** si una comprobación falla, no se publica nada.
4. **Comprimir** con `zstd` y confirmar que se recuperan los mismos bytes.
5. **Publicar** en GitHub Releases y actualizar el catálogo que lee la app.

## Dos caminos

### Partidas: una herramienta local

LumbrasGigaBase pide aceptar su licencia en cada descarga y comprueba que quien descarga es una persona. Onyx respeta ese control: el autor de Onyx baja los archivos a mano una vez al mes y un comando hace el resto.

El conversor es el mismo importador de PGN de la app, escrito en Rust, compilado como herramienta de consola. Así, una base del catálogo tiene las mismas partidas e índices que obtendrías al convertir ese PGN en Onyx. Lee el `.7z` en streaming: el PGN de la base OTB ocupa unos 12 GB y nunca llega a escribirse en disco.

### Puzzles: automático

Lichess publica sus puzzles con enlace directo y licencia CC0, así que un workflow de **GitHub Actions** se encarga de todo, dos veces al mes: la segunda es un reintento, y no hace nada si el mes ya está publicado. Tarda unos 12 minutos.

El conversor es un script de Python de un solo archivo, para no tener que compilar la app entera en cada ejecución.

## Validaciones

| Comprobación | Partidas | Puzzles |
| --- | --- | --- |
| Integridad de SQLite | Sí | Sí |
| Mínimo de registros esperado | Por base | 5,5 millones |
| Comparación con la versión anterior | Falla si falta más del 1 % | Falla si falta más del 1 % |
| Muestra reproducida jugada a jugada | Unas 20 000 partidas | Unas 5000 soluciones |
| El archivo comprimido restaura los mismos bytes | Sí | Sí |
| Tamaño por debajo del límite de GitHub (2 GiB) | Sí | Sí |

En las partidas se revisan además las referencias entre tablas, los índices y que la base lleve dentro su fuente y su licencia. En los puzzles, que no haya filas ilegibles ni falten columnas, señal de que el formato cambió.

## Manifiesto y versiones

Cada versión se identifica con el mes de la fuente, como `2026-12`. El manifiesto guarda, por base, la versión, los conteos, los tamaños, la fuente, las licencias y la suma SHA-256 del archivo que se descarga.

Esos mismos conteos son la referencia con la que se compara el mes siguiente. Se conservan la versión actual y la anterior.

La conversión de partidas es **reproducible**: repetirla con la misma entrada y la misma versión del pipeline da el mismo archivo, byte a byte. Se comprobó con la base de correspondencia.

## En la app

Onyx lee el catálogo, muestra la versión, la fuente y la licencia de cada base, y ofrece **Actualizar** cuando hay una más nueva.

La descarga se descomprime sobre la marcha, sin guardar el archivo comprimido. Solo cuando la suma SHA-256 coincide reemplaza a la base instalada; si algo falla, la que tenías queda intacta.

Cada versión numera de nuevo a sus jugadores y partidas. Antes de reemplazar la base, Onyx compara las dos versiones y mueve a los números nuevos las fichas, los análisis, los ejercicios y los tableros abiertos. Reconoce cada partida por sus jugadores, fecha y jugadas, aunque el autor haya corregido un nombre. En una prueba con dos versiones de la base OTB, encontró 5508 de las 5509 partidas de Magnus Carlsen. Lo que no aparece queda desvinculado, nunca apuntando a otra partida.

## Decisiones

- **SQLite comprimido con `zstd`, no un formato nuevo.** La app ya lee SQLite. Comprimida, cada base ocupa entre el 27 y el 36 % de su tamaño y ninguna necesita dividirse en partes.
- **GitHub Releases como almacén.** Es gratis, estable y calcula su propio SHA-256, que se compara antes de actualizar el catálogo. El destino está aislado en el código para poder añadir otro.
- **Un repositorio aparte para los datos.** Así las versiones de las bases no se mezclan con las de la app, que su actualizador consulta.
- **Catálogo nuevo en lugar de cambiar el antiguo.** Las versiones de Onyx que no saben abrir archivos comprimidos siguen leyendo la lista de siempre.
- **Puzzles numerados por su id de Lichess.** Numerarlos por orden de fila habría hecho que, tras cada actualización, tu progreso apuntara a otros puzzles.

## Límites y próximos pasos

- **La importación usa un solo hilo.** Es el paso más lento: convertir la base OTB tarda unos 34 minutos, y validarla y comprimirla, unos 10 más. Se puede paralelizar.
- **Las bases de partidas necesitan a una persona** para descargar los archivos de origen cada mes.
- **La base de correspondencia trae duplicados**, alrededor del 2 %, que ya venían en los archivos originales.

## Código y datos

- [Pipeline de partidas](https://github.com/ArguedasG/onyx-chess-lab/tree/main/src-tauri/src/db_pipeline), en el repositorio de Onyx.
- [onyx-chess-data](https://github.com/ArguedasG/onyx-chess-data): las bases publicadas, el conversor de puzzles y su workflow.
