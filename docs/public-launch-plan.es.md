# Plan de lanzamiento público — Onyx Chess Lab

> Documento de contexto y traspaso entre sesiones.
> Última actualización: 2026-12-16 (Etapa 5 terminada: OTB, Online, AJ-COR y puzzles publicadas en `ArguedasG/onyx-chess-data`; la app las descarga y actualiza desde la 0.32.0. Siguiente: videos cortos para la web → difusión → SignPath).

## 1. Contexto y restricciones del proyecto

- **Producto:** Onyx Chess Lab (`ArguedasG/onyx-chess-lab`), fork open-source (GPLv3) de En Croissant, orientado a estudio local-first, entrenamiento (táctica, aperturas FSRS, finales), lectura de libros PDF con reconocedor propio de diagramas ONNX, bots humanos con Maia 3 gestionada y preparación contra rivales.
- **Objetivo actual:** dejar la aplicación, su distribución y su documentación listas para compartirla con muchos más usuarios (comunidad/clubes) y presentarla como pieza sólida de portafolio de ingeniería de software, datos y ML.
- **Público:**
  - Primer lanzamiento amplio: un grupo de ajedrez de la ciudad del autor (~100 miembros, todos hispanohablantes).
  - Usuarios actuales: en su mayoría usan la app en inglés y ayudan a probarla desde antes de que exista la web.
  - Por eso la web y la documentación van **completas en español e inglés, con la misma prioridad**. Cómo se elige el idioma está en la Etapa 3.
- **Presupuesto y límites acordados:**
  - **\$0** en certificados de Apple (descartado pagar \$99/año por Apple Developer; macOS mantiene firma ad-hoc `"-"` y guía clara con `xattr -cr`).
  - **\$0** en firma de Windows usando **SignPath Foundation** (certificado gratuito para proyectos open-source; el certificado está a nombre de _SignPath Foundation_, no del autor).
  - **Sin ataduras de dominio pago:** la infraestructura interna de la app (actualizador, catálogo de descargas, bases) no debe depender de un dominio que pueda vencer. Un dominio barato solo se usa para la web.

---

## 2. Decisiones arquitectónicas ya cerradas

1. **Identificador y editor definitivos:**
   - `identifier`: `io.github.arguedasg.onyxchesslab` (estándar reverse-DNS de GitHub, permanente y gratuito).
   - `publisher`: `Gabriel Arguedas`; `authors` en `Cargo.toml`: `["Gabriel Arguedas", "Francisco Salgueiro <fgcdbs@gmail.com>"]` (conservando atribución GPLv3 en `README.md`, `LICENSE` y `About.tsx`).
2. **Estrategia de página web y dominio:**
   - Desplegar gratis primero en **GitHub Pages** (`arguedasg.github.io/onyx-chess-lab`) con **Astro (+ Starlight)**: cero cuentas nuevas ni tarjetas. _(Nota: Cloudflare actualmente orienta sitios nuevos hacia Workers Static Assets en lugar de Pages)._
   - La web vive en la carpeta **`website/`** de este mismo repositorio, con su propio workflow de Pages filtrado por ruta.
   - **Bilingüe completa ES + EN** con el i18n de Starlight. Ninguna página se publica en un solo idioma. La estructura de URLs está en la Etapa 3.
   - **Dominio comprado (2026-11-28):** `onyxchesslab.org` en Porkbun, conectado como dominio personalizado de Pages (GitHub redirige `github.io/onyx-chess-lab` con 301), sin tocar el `identifier` ni migrar carpetas de usuarios. La app no depende del dominio: catálogo, actualizador y avisos de versión siguen en GitHub. `astro.config.mjs` toma el origen y la ruta base de `actions/configure-pages`, así que el sitio sigue la configuración de Pages sin cambios en el código.
3. **Almacenamiento y pipeline de bases de datos:**
   - **No** migrar a DuckDB (Onyx mantiene su motor SQLite + índice `mmap` optimizado).
   - Desacoplar los JSON del catálogo (`databases.json`, `puzzle_databases.json`, `engines.json`) de `encroissant.org` hacia un host propio (manteniendo siempre el respaldo empaquetado en `src/data/catalog/`).
   - **URL permanente del catálogo:** las versiones publicadas de Onyx llevan la URL escrita en el código, así que debe ser una que no cambie nunca. Preferencia: `https://raw.githubusercontent.com/ArguedasG/onyx-chess-lab/main/...` (no depende de dominio ni de redirecciones). Si se usa la URL de Pages, hay que probar que el plugin HTTP de Tauri sigue la redirección 301 al dominio propio.
   - **Destino principal inicial de las bases (sin dominio propio):** **GitHub Releases en un repositorio dedicado de datos** (p. ej. `ArguedasG/onyx-chess-data`, **nunca** en `onyx-chess-lab` para no pisar `releases/latest` del actualizador de la app), usando `GITHUB_TOKEN`, compresión alta **`zstd` (`.db3.zst`)** —el crate `zstd` ya está en `Cargo.toml`— y borrando versiones viejas para conservar solo la actual y la anterior. GitHub limita cada archivo a 2 GiB. **Medido el 2026-12-13:** la base más grande (OTB, 13 M+ partidas) queda en 1160 MiB, así que no hace falta dividir en partes (detalle en la Etapa 5).
   - **Paso de publicación desacoplado + R2 futuro:** escribir el publisher sin acoplarlo al destino para que, cuando se compre `onyxchesslab.org`, se pueda añadir **Cloudflare R2** (compatible con S3, 10 GB gratis, egress ilimitado) como espejo con dominio propio _(nota: la URL gratuita `r2.dev` tiene límites agresivos y Cloudflare prohíbe usarla en producción; requiere dominio propio)_.
   - **Licencias de las fuentes:**
     - LumbrasGigaBase: base principal **[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)**; los datos de Lichess incluidos por separado, **[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)**. Redistribuir las versiones `.db3` convertidas es compatible si se hace sin fines comerciales, con atribución, y manteniendo CC BY-SA en lo derivado de Lichess. Escribir igualmente al autor por cortesía y para acordar cómo atribuirlo. La licencia ya es el permiso: si el autor no responde, se publica igual cumpliendo esas condiciones (ver la Etapa 5).
     - Lichess Puzzles: CC0.
     - La licencia y la atribución de cada base deben verse en la web y, si es posible, en el catálogo.
4. **Sincronización futura con En Croissant:**
   - Se siguen portando bugfixes y mejoras seleccionadas por commits/parches (solo la capa de bases diverge por DuckDB).

---

## 3. Trabajo completado

### Etapa 1 — Identidad propia, migración segura y limpieza pública (Completada)

- **Identidad y metadatos:**
  - `src-tauri/tauri.conf.json`: `identifier` → `io.github.arguedasg.onyxchesslab`, `publisher` → `Gabriel Arguedas`, y hook NSIS `bundle.windows.nsis.installerHooks = "windows/nsis-hooks.nsh"`.
  - `src-tauri/Cargo.toml`: `authors` actualizado con `Gabriel Arguedas` + atribución upstream.
  - `src-tauri/src/oauth.rs`: `client_id` de Lichess PKCE cambiado a `io.github.arguedasg.onyxchesslab`.
  - `src/utils/directories.ts`: eliminado el fallback automático a `Documentos/EnCroissant` para que instalaciones nuevas siempre creen `Documentos/Onyx Chess Lab` (las existentes conservan su `document-dir` guardado).
  - `scripts/audit-update-isolation.mjs`: auditoría ampliada para rechazar cualquier regreso a `org.encroissant.app` o `Francisco Salgueiro` en `tauri.conf.json`, `main.rs` u `oauth.rs`.
- **Migración automática al arranque (`org.encroissant.app` → `io.github.arguedasg.onyxchesslab`):**
  - `src-tauri/src/identifier_migration.rs` + `src-tauri/src/main.rs`: corre en `main()` **antes** de inicializar Tauri, logs, estado de ventana o WebView. Solo actúa si detecta marcadores exclusivos de Onyx (nunca toca instalaciones puras de En Croissant). Mueve atómicamente datos y WebView (con rollback si falla en Windows), reescribe rutas absolutas en JSON de datos y deja el estado en `.onyx-identifier-migration-v1.json`.
  - Ese archivo de estado es **permanente**: guarda las carpetas vieja y nueva, si `localStorage` ya se reescribió, si la carpeta era compartida con En Croissant y si ya se mostró el aviso. Lo expone el comando `get_identifier_migration`; `complete_identifier_migration` y `acknowledge_en_croissant_notice` lo actualizan.
  - `src/utils/identifierMigration.ts` + `src/index.tsx`: antes del primer render, reescribe rutas heredadas dentro de `localStorage` (`databases-dir`, `engines-dir`, `puzzles-dir`, `reference-database`, `puzzle-db`, `recent-files`, `tabs`, etc.) y marca la migración como completada.
  - `src-tauri/windows/nsis-hooks.nsh`: migra la clave de registro de Windows `HKCU\Software\Francisco Salgueiro\Onyx Chess Lab` → `HKCU\Software\Gabriel Arguedas\Onyx Chess Lab` en `MUI_CUSTOMFUNCTION_GUIINIT` (y respaldo en `NSIS_HOOK_PREINSTALL`), permitiendo desinstalar/actualizar `0.28.x` sin `NSIS Error: Error launching installer` y conservando carpetas personalizadas; limpia la clave vieja con `/ifempty` en `NSIS_HOOK_POSTINSTALL`.
- **Ajustes tras la revisión (2026-11-22):**
  - **Análisis de jugadores:** los ids de perfil son un hash de `nombre|rutaDeLaBase:playerId`, así que cambiaban al moverse la carpeta. `toLegacyDataPath` (en `identifierMigration.ts`) traduce las rutas de la carpeta nueva a su nombre antiguo antes del hash (`src/state/playerAnalysis.ts`): los perfiles ya analizados siguen enganchados a sus tarjetas y los nuevos quedan consistentes. Sin migración no cambia nada.
  - **Carpeta compartida con En Croissant:** hasta la 0.28 ambas apps usaban la misma carpeta, y al moverla En Croissant empieza vacío. Antes de mover nada, la migración detecta si En Croissant está instalado (rutas típicas por SO) o si hay un `.log` suyo en la carpeta de logs. En ese caso, `src/App.tsx` muestra **una sola vez** una notificación persistente (`Migration.EnCroissant.Title/Body` en EN/ES) explicando que los datos pasaron a Onyx y que no se borró nada.
- **Maia 3 tras la migración (sin duplicados y reparación en 1 clic):**
  - La migración borra el `.venv` reubicado (que incrusta rutas viejas en binarios/symlinks) manteniendo `onyx-managed-maia3.json` para disparar `needsRepair: true`.
  - `src-tauri/src/managed_engine.rs`: si falla reanudar durante una reparación, cae automáticamente a reinstalación limpia.
  - `src/utils/managedMaia.ts`, `src/utils/engineSetup.ts`, `src/components/engines/ManagedMaiaCard.tsx`: `isManagedMaia` reconoce también entradas heredadas sin campo `managed` por patrón de ruta `managed/maia3/.venv/.../maia3-5m` y colapsa cualquier duplicado al reparar.
  - `src/App.tsx`, `src/hooks/useRecommendedEngines.ts`, `src/components/engines/RecommendedEngines.tsx`, `src/components/engines/EnginesPage.tsx`: al arrancar, si `needsRepair` es `true`, abre directamente el diálogo de Motores recomendados con aviso claro y botón **Reparar Maia 3** en 1 clic; si se cierra, queda un banner visible arriba en **Motores**.
- **Limpieza pública:**
  - Eliminados `.github/FUNDING.yml` (apuntaba al Buy Me a Coffee de En Croissant) y la dependencia sin uso `posthog-js` (-36 paquetes).
  - Actualizados `CONTRIBUTING.md` y `.github/ISSUE_TEMPLATE/bug.yml` hacia `ArguedasG/onyx-chess-lab`.
- **Verificación:**
  - Tests: 9 tests Rust en `identifier_migration` (incluye carpeta solo de Onyx, log de En Croissant, En Croissant instalado y estados antiguos sin los campos nuevos), 11 en `managed_engine`, 5 en `identifierMigration.test.ts` (incluye que el id de un perfil de Análisis de jugadores no cambia tras mover la carpeta) y 5 en `managedMaia.test.ts`.
  - Prueba real en Windows: el autor validó la migración ejecutando el instalador NSIS **de forma normal** sobre una instalación existente.
  - **Pendiente:** la actualización desde la propia app (el actualizador ejecuta el instalador con `/P /UPDATE`), y la migración en macOS y Linux sobre una instalación real de 0.28.x (ver sección 5).

### Etapa 2 — Pulido técnico y multiplataforma (Completada y verificada)

- **Avisos de actualización in-app para macOS y Linux:**
  - `src/utils/appUpdater.ts`, `src/components/AppUpdater.tsx`, `src-tauri/capabilities/main.json`: en macOS y Linux consulta `https://api.github.com/repos/ArguedasG/onyx-chess-lab/releases/latest`, filtra drafts/prereleases y valida la URL oficial, muestra las notas en EN/ES en el mismo modal del actualizador y abre la página de descarga con un clic. Windows mantiene intacto su flujo firmado con `downloadAndInstall`.
  - Traducciones sincronizadas en `src/translation/en-US.json` y `src/translation/es-ES.json`; 5 tests en `src/utils/appUpdater.test.ts`.
  - En la revisión se quitó un bloque duplicado de `appUpdater.ts` (constantes, tipo y `parseManualReleaseUpdate` repetidos) que impedía compilar.
- **Revisión multiplataforma:**
  - Verificados `secureLichessTokens.ts` (Lichess persiste en `localStorage` en macOS/Linux sin depender de DPAPI), `engine/process.rs` (`start_kill` al salir) y `sound.rs` (servidor local de audio Linux).
  - Pruebas reales: dos testers en macOS confirmaron que todo funciona; Linux se probó en una VM hace un tiempo.
  - Actualizados `README.md` y `.github/workflows/release.yml` para reflejar estas pruebas en macOS (Apple Silicon e Intel) y Linux x64 y los nuevos avisos de actualización.
- **Limpieza de tooling y compilación:**
  - `vite.config.ts`: excluidos `.claude/**`, `dist/**` y `src-tauri/**` de Vitest.
  - `src-tauri/src/db/search.rs` y `src-tauri/src/db/search_index.rs`: marcados `#[cfg(test)]` los 3 helpers solo usados en tests → **0 warnings** en compilación Rust.
- **Verificación final:** `pnpm lint:ci` aprobado, `pnpm test` **108/108 archivos (638/638 tests)** aprobados, `cargo test` **232** en verde, `cargo build` con **0 warnings** y clippy limpio en la migración. _(Los cambios de Etapa 2 y de la revisión quedaron en el working tree listos para commit y release `v0.29.0`)._

---

### Entre etapas — versiones 0.30.0 y 0.31.0 (fuera de este plan)

- **0.30.0:** bots y gemelos más humanos con la instalación Completa (DSC-79M y Maia 3 79M), bots hasta 3000 y «Fortalezas y debilidades» de las cuentas propias en Preparación. Detalle en `docs/human-models-plan.es.md` y en las notas de la versión.
- **0.31.0:** recorridos guiados en todas las pantallas, interfaz más clara sección por sección y generador de repertorios con tamaños y tiempo estimado. Detalle en `docs/guided-tours.es.md` y en las notas de la versión.

---

## 4. Siguientes etapas por realizar

### Etapa 3 — Página Web + Desacoplar el Catálogo de descargas

- **Cerrada (2026-11-25):** sitio publicado en https://arguedasg.github.io/onyx-chess-lab/ y catálogo propio activo desde la 0.29.2.
- **Avance (2026-11-24): primera versión del sitio.**
  - Hecho en `website/` (ver `website/README.md`):
    - Astro 6 + Starlight 0.40 (Astro 7 exige Node ≥ 22.23.4).
    - Portada y página de descarga hechas a mano en los dos idiomas.
    - 20 páginas de documentación en español y en inglés: introducción, primeros pasos, instalación por SO, guías (bases, motores, análisis, entrenamiento, estudios, jugadores y preparación, libros, bots y torneos, partidas modelo), recursos, arquitectura, bots humanos (cómo se construyeron y calibraron), privacidad, política de firma y créditos.
    - Raíz `/` que elige el idioma, `hreflang`, imagen para redes y workflow `.github/workflows/website.yml`.
  - Diseño (cuarta propuesta, aceptada como base el 2026-11-25): la paleta exacta de la app (Mantine oscuro `#1a1b1e`, azul por defecto), tipografía Geist, íconos Tabler, sin resplandores ni pastillas. Hero con la captura de análisis entera, metadatos como etiquetas PGN (`[Version "…"]`), secciones numeradas como jugadas, listas con filetes y un tablero muy tenue de fondo en el hero. Cinco capturas reales (`analysis`, `database`, `training`, `preparation`, `books`) con los valores por defecto: tema oscuro, piezas maestro, tablero gray.
  - Raíz del repo: `website/**` excluido de oxlint, oxfmt y Vitest.
  - **Catálogo desacoplado (2026-11-25):**
    - Las listas viven en `catalog/` (`databases.json`, `puzzle_databases.json`, `engines.json`, con un README que prohíbe moverlas) y la app las lee de `https://raw.githubusercontent.com/ArguedasG/onyx-chess-lab/main/catalog` (`CATALOG_URL` en `src/utils/http.ts`, permitido en `capabilities/main.json`). `encroissant.org` sigue permitido para las descargas hasta la Etapa 5.
    - Cambio de comportamiento: la lista viva **reemplaza** a la empaquetada en vez de mezclarse con ella, para que quitar o corregir un enlace en `main` tenga efecto. La copia de `src/data/catalog/` solo se usa sin conexión (y sin caché) o si la lista viva no tiene nada utilizable. La caché local pasa a `catalog-cache-v2:` para no reutilizar listas de En Croissant.
    - El catálogo de motores ya no manda `?os=…&bmi2=…` (era un filtro del servidor de En Croissant); la app filtra igual que antes.
    - Pruebas: `src/utils/catalog.test.ts` comprueba la elección entre lista viva y empaquetada y que `catalog/` tenga entradas válidas (bases `.db3` y Stockfish para cada sistema y CPU).
  - **Revisión de textos (2026-11-25):** inglés unificado en ortografía estadounidense, como la app; introducción, primeros pasos y portada enlazan las guías; privacidad y arquitectura explican el catálogo en GitHub.
  - **Cierre (2026-11-25):**
    - `catalog/` en `main` (responde 200) y release 0.29.2 publicada como _latest_, la primera que lo lee.
    - GitHub Pages activado con GitHub Actions; el entorno `github-pages` admite `main` y las etiquetas `v*`, así que cada release publicada vuelve a desplegar el sitio con la versión nueva.
    - MFA activo en la cuenta de GitHub.
    - Queda como mantenimiento continuo: releer los textos y añadir capturas a las guías cuando haga falta.
- **Pendiente (después de la Etapa 5 y antes de la difusión):** grabar videos cortos que muestren funciones concretas, para la portada y las guías.
- **Objetivo:** tener el sitio oficial de Onyx listo para compartir con usuarios nuevos y para el portafolio, alojar la política de firma exigida por SignPath y dejar de depender de `encroissant.org` como catálogo primario.
- **Stack:** **Astro + Starlight** en `website/`, desplegado gratis en **GitHub Pages** (`arguedasg.github.io/onyx-chess-lab`, con `base: "/onyx-chess-lab"`), sin cuentas nuevas ni tarjeta.
- **Idiomas:** todo el sitio en **español e inglés**, con el mismo contenido en ambos: landing, descarga, guías, tutoriales, sección técnica, recursos y política de firma. Cada página nueva se escribe en los dos idiomas antes de publicarse.
  - **Decidido (2026-11-24):** URLs simétricas `/es/...` y `/en/...`, sin idioma en la raíz. La raíz (`/`) es una página mínima que redirige según el idioma del navegador (`es-*` → `/es/`, cualquier otro → `/en/`) y recuerda la elección manual en `localStorage`. Sin JavaScript, muestra dos enlaces.
  - "Por defecto" solo decide tres cosas: qué ve quien no habla ni español ni inglés (inglés), qué página indexan los buscadores como `x-default` (inglés) y de qué idioma se rellenan las traducciones que falten (ninguna, porque todo se publica en los dos).
  - El selector de idioma de Starlight sigue en cada página. Los enlaces compartidos apuntan directo al idioma (`/es/` en el grupo local, `/en/` en Reddit o el portafolio).
- **Secciones clave de la web:**
  1. **Landing + descarga inteligente:**
     - Detecta el SO del visitante y ofrece el archivo correcto (Windows x64, macOS Apple Silicon, macOS Intel, Linux AppImage/`.deb`).
     - En macOS el navegador no distingue de forma fiable Apple Silicon de Intel (Safari siempre informa "Intel"): mostrar los dos botones y recomendar Apple Silicon.
     - Resolver la última versión **al construir el sitio** (workflow que se dispara con `release: published`) y usar la API `releases/latest` desde el navegador solo como respaldo (la API sin autenticar permite 60 consultas por hora por IP).
  2. **Guías de instalación claras por SO:** macOS (comando `xattr -cr` con botón de copiar y pasos de Privacidad y seguridad), Windows (SmartScreen hasta tener SignPath) y Linux (`chmod +x` / `libfuse2t64` / `.deb`).
  3. **Tour de funcionalidades (posicionamiento en tres capas, ver abajo).**
  4. **Documentación y tutoriales de uso.**
  5. **Sección técnica / "Cómo está hecho" (Portafolio):** arquitectura Tauri + Rust, entrenamiento sintético del modelo ONNX `diagram-squares-1.2.0`, índice `mmap` para bases de ~10 M+ partidas y diseño del pipeline de bases.
  6. **Recursos gratuitos recomendados:** links directos a LumbrasGigaBase, Lichess Puzzles, Stockfish y colecciones PGN libres, con su licencia y atribución, e instrucciones breves para importarlos en Onyx.
  7. **Política de firma (Signing Policy):** página pública requerida por SignPath Foundation (quién aprueba, builds reproducibles en CI, privacidad/sin telemetría).
- **Posicionamiento del sitio:**
  - Onyx se presenta primero como **un programa de ajedrez completo para el escritorio** (bases, motores, análisis), y desde ahí como el lugar donde el análisis se convierte en entrenamiento y preparación. Las funciones llamativas (libros, Maia, partidas modelo) son la tercera capa, no la portada.
  - **Diferenciación** (sin nombrar a nadie): no vender "gestor de bases y motores", que es lo mínimo de cualquier GUI, sino el **flujo conectado**: _analiza → detecta → entrena → prepara_. Cualquier posición (de una partida, un libro, un rival o un estudio) pasa a táctica, repertorio o finales en un par de clics.
  - **Lema propuesto:**
    - ES: _"Tu laboratorio de ajedrez: bases de datos, motores y análisis, con el entrenamiento y la preparación integrados."_
    - EN: _"Your chess lab: databases, engines and analysis, with training and preparation built in."_
  - **Capa 1 — Lo esencial, bien hecho:** bases locales de millones de partidas con búsqueda por posición exacta y parcial (índice `mmap`, rápido con 10 M+), importar PGN y descargar bases recomendadas, motores UCI con instalación guiada de Stockfish, análisis de partidas, informes de aperturas y estudios con capítulos PGN.
  - **Capa 2 — Del análisis al entrenamiento:** táctica (Storm, Streak, Countdown, tablero a ciegas), repertorios de aperturas con repetición espaciada y finales, alimentados desde tus propias partidas, estudios y posiciones.
  - **Capa 3 — Herramientas avanzadas:** análisis de jugadores y preparación contra rivales, bots humanos con Maia 3, libros PDF junto al tablero con reconocimiento local de diagramas, explorador de planes y generación de partidas modelo.
  - **Rasgos transversales:** local-first (sin cuenta ni telemetría), gratis y open-source (GPLv3), Windows/macOS/Linux, completamente en español e inglés.
  - La mención "fork de En Croissant" no va en la portada, pero sí en el pie de página o en "Acerca de" y en la sección técnica (atribución GPLv3 y honestidad del portafolio).
- **Desacoplar el catálogo en Onyx:**
  - **Qué es y qué no es:** el catálogo son solo las _listas_ (JSON) de bases, puzzles y motores que Onyx muestra para descargar. Desacoplarlo cambia de dónde se lee la lista, no de dónde se descargan los archivos. **Para el usuario no cambia nada:** ve las mismas entradas y descarga igual que hoy. Los `.db3` de `db.encroissant.org` siguen disponibles (comprobado el 2026-11-24: Gigabase 2025-06, Caissabase y Lichess Puzzles 2026 responden 200).
  - **Cómo funciona hoy:** `src/utils/catalog.ts` descarga la lista viva de `encroissant.org`, la mezcla con la copia empaquetada en `src/data/catalog/` y descarta entradas `.duckdb`. Si el servidor cae, queda la copia empaquetada.
  - **Por qué hacerlo ya:** a partir de la versión que lo incluya, la lista vendrá de este repo. En la Etapa 5, cambiar un enlace será editar un JSON en `main`, sin publicar una versión: todas las instalaciones con esa versión o una posterior lo verán. Las versiones anteriores seguirán leyendo `encroissant.org` más su copia empaquetada.
  - **Tareas:**
    - Publicar `databases.json`, `puzzle_databases.json` y `engines.json` en una URL permanente propia (ver decisión 2.3; preferencia `raw.githubusercontent.com`).
    - Actualizar `CATALOG_URL` en `src/utils/http.ts` y `src-tauri/capabilities/main.json` para consultar el catálogo propio de Onyx, **conservando siempre el respaldo incluido en `src/data/catalog/`**.
    - Los `downloadLink` de las bases (Gigabase 2025-06, Caissabase, AJ-COR, AJ-OTB, mb-3) y el de Lc0 CUDA siguen apuntando a `db.encroissant.org`. Mantener `encroissant.org` en `capabilities/main.json` hasta que la Etapa 5 los reemplace.
  - **Riesgo independiente de esta tarea:** En Croissant puede retirar los `.db3` en cualquier momento, ahora que usa DuckDB. Si pasa, las descargas fallan en todas las versiones, desacoplado o no. El desacople es lo que permite arreglarlo sin una versión nueva. Si se caen antes de la Etapa 5, adelantar el alojamiento de las bases.

### Etapa 4 — Firma gratuita de Windows con SignPath Foundation (\$0)

- **Requisitos cumplidos:** licencia GPLv3 (OSI), repo público sin código propietario, releases públicos, CI automatizado en GitHub Actions, página del proyecto y política de firma pública (alojadas en la web de Etapa 3).
- **Decisión (2026-11-28, confirmada el 2026-12-13): la solicitud a SignPath es lo último del plan.** Va después de la primera difusión (Etapa 6), cuando haya una comunidad activa que citar como reputación.
  - SignPath Foundation exige, para programas ejecutables, una reputación verificable ("we cannot sign binaries based on source code that nobody knows"). Con el repo recién publicado (1 estrella, 0 forks) el rechazo es probable, y no hay mecanismo de apelación.
  - Nada depende de la firma: la Etapa 5 sigue sin ella, el workflow queda apagado y las versiones salen sin firma Authenticode, como hasta ahora. El actualizador sigue protegido por minisign.
  - Costo aceptado mientras tanto: aviso de SmartScreen (editor "Desconocido") para usuarios nuevos de Windows, posible bloqueo por Smart App Control en algunos Windows 11, más falsos positivos de antivirus y equipos administrados que no permiten instalar. La guía de instalación de Windows ya explica cómo continuar.
  - Cuando haya difusión: enviar la solicitud citando esos enlaces en el campo _Reputation_. Las respuestas del formulario quedaron preparadas en la sesión del 2026-11-28 (nombre, URLs del dominio, tagline, descripción, Individual, GitHub Actions). No citar el contador de descargas de GitHub: incluye las consultas automáticas del actualizador.
  - La página de descargas ya enlaza a la "Code signing policy" (requisito de SignPath para la _Download URL_).
- **Avance (2026-11-28): workflow preparado, apagado hasta la aprobación.**
  - La política de firma de la web ya cumple lo que pide SignPath Foundation: título "Code signing policy", la frase "Free code signing provided by SignPath.io, certificate by SignPath Foundation", roles (autores, revisores, aprobadores), aprobación manual por versión y la sección de privacidad.
  - `.github/workflows/release.yml` (todo condicionado a la variable `SIGNPATH_ORGANIZATION_ID`; sin ella, las versiones salen sin firmar como hasta ahora):
    - En la pata de Windows, después de `tauri-action`: sube el instalador sin firmar como artefacto (`windows-installer-unsigned`), envía la solicitud con `signpath/github-action-submit-signing-request@v3` y espera hasta **1 hora** la aprobación manual. Luego regenera el `.sig` de minisign sobre el instalador firmado (`pnpm tauri signer sign`) y guarda ambos como `windows-installer-signed`.
    - Job nuevo `publish-signed-windows` (Ubuntu, después de todas las plataformas para que ninguna reescriba `latest.json` con la firma vieja): reemplaza en el borrador el instalador y su `.sig`, y corrige la firma de las entradas de Windows de `latest.json`. Falla si no encuentra la entrada.
    - Si la solicitud no se aprueba a tiempo, la pata de Windows falla, el job final no corre y el borrador conserva el instalador sin firmar (se puede publicar así o relanzar el job).
    - Acciones fijadas por SHA, como el resto del workflow. El job `release` gana el permiso `actions: read`, que SignPath necesita para leer el job y el artefacto.
  - **Decisión (tarea 4):** por ahora se firma **solo el instalador**. Firmar también el `.exe` interno obliga a firmar antes de empaquetar (`bundle.windows.signCommand`), con una segunda aprobación por versión. Se revisa si Smart App Control da problemas reales.
  - **Pendiente (lo hace el autor):**
    1. Solicitar el programa en [signpath.org/apply](https://signpath.org/apply), **después de la primera difusión** (ver la decisión de arriba). El dominio `onyxchesslab.org` ya está conectado y es la página del proyecto.
    2. Tras la aprobación, en SignPath: añadir el sistema de build de confianza _GitHub.com_ (Trusted Build Systems → Add predefined) y enlazarlo al proyecto; instalar la [GitHub App de SignPath](https://github.com/apps/signpath) en el repo; crear el proyecto (slug `onyx-chess-lab`) y la política de firma (slug `release-signing`) con aprobación manual; activar MFA en la cuenta de SignPath.
    3. Configuración de artefactos (comprobar en el editor de SignPath; la raíz es `zip-file` porque `upload-artifact` sube un ZIP):
       ```xml
       <?xml version="1.0" encoding="utf-8"?>
       <artifact-configuration xmlns="http://signpath.io/artifact-configuration/v1">
         <zip-file>
           <pe-file path="*-setup.exe" product-name="Onyx Chess Lab">
             <authenticode-sign />
           </pe-file>
         </zip-file>
       </artifact-configuration>
       ```
    4. En GitHub (_Settings → Secrets and variables → Actions_): secreto `SIGNPATH_API_TOKEN` (token de un usuario con permiso de _submitter_) y variable `SIGNPATH_ORGANIZATION_ID`. Si los slugs son otros, variables `SIGNPATH_PROJECT_SLUG` y `SIGNPATH_SIGNING_POLICY_SLUG`.
    5. Primera versión firmada: aprobar la solicitud en SignPath durante el build, comprobar en el borrador que el instalador muestra la firma (Propiedades → Firmas digitales) y probar la actualización desde la app con la versión anterior instalada. Después, quitar el aviso "no está activa" de la política de firma y actualizar la guía de instalación de Windows.
- **Tareas:**
  1. Enviar solicitud a [signpath.org](https://signpath.org/) para el programa gratuito de open-source (se requiere MFA en GitHub).
  2. Integrar el paso de firma de SignPath en `.github/workflows/release.yml` para el instalador Windows NSIS (con aprobación manual por release).
  3. **Mantener válido el actualizador:** `tauri-action` genera la firma minisign (`.sig`) y `latest.json` sobre el instalador **sin** firmar. Si SignPath lo firma después, el archivo cambia y el actualizador lo rechaza. Tras firmar, regenerar la firma con `tauri signer sign` y reconstruir `latest.json` antes de publicar el release.
  4. Decidir si se firma también el ejecutable de la app que va dentro del instalador (relevante para Smart App Control), lo que exige firmar antes de empaquetar.
  5. Medir el efecto en Windows SmartScreen en instalaciones limpias. Funciona por reputación, así que el aviso puede tardar en desaparecer; Windows mostrará como editor a _SignPath Foundation_.

### Etapa 5 — Pipeline mensual de bases de datos (GitHub Releases + `zstd`, preparado para espejo R2)

- **Estado:** terminada. Empezó el 2026-12-13 y sale a los usuarios en la 0.32.0. Solo queda el correo de cortesía al autor de Lumbras (tarea 1).
- **Por qué:** En Croissant pasó a DuckDB. Sus `.db3` en `db.encroissant.org` siguen respondiendo, pero pueden desaparecer en cualquier momento. Onyx necesita generar y alojar sus propias bases.
- **Objetivo:** ofrecer bases `.db3` actualizadas cada mes con un pipeline reproducible, validado y desacoplado del destino de publicación.
- **Bases, por prioridad:**
  1. **Lumbra's Gigabase OTB Complete:** 13 M+ partidas, todas las OTB en un solo PGN.
  2. **Lumbra's Gigabase Online Complete:** partidas online. Es una fuente separada de la OTB, así que aporta partidas que no están en ella.
  3. **Lichess Puzzles** (CC0).
  - **Fuera de la primera versión (decidido el 2026-12-14): OTB Elite – Trusted Identity.** Es un subconjunto de la OTB Complete: solo partidas donde la identidad de ambos jugadores es fuerte o confirmada. No añade partidas y sumaría ~400 MiB y más trabajo cada mes. Se puede añadir después sin cambiar el diseño.
- **Fuente de Lumbras (revisada el 2026-12-13):**
  - Página: https://lumbrasgigabase.com/en/download-area-en/. Versiones mensuales; la actual es la 2026-12-01.
  - Solo ofrece `.7z` con PGN (o bases de Scid si4/si5): OTB Complete 2,58 GB, Online Complete 1,43 GB, Trusted Identity 1,16 GB.
  - Cada descarga pasa por una ventana de aceptación de licencias y una comprobación contra descargas automáticas. **No se puede descargar desde CI, y no se debe intentar esquivar esa comprobación.**
- **Diseño acordado:**
  - **Bases de Lumbras: semiautomático y local.** El autor descarga los `.7z` a mano cada mes y un solo comando en su PC hace el resto.
  - **Puzzles: automático.** Un workflow mensual de GitHub Actions descarga el CSV de `database.lichess.org` (descarga directa), lo convierte, lo valida y lo publica.
  - **Conversor:** reutiliza el importador de Onyx (`convert_pgn` en `src-tauri/src/db/mod.rs`, hoy atado a `AppHandle`) como programa de consola. Lee el PGN directamente del `.7z` en streaming con 7-Zip, porque el disco va justo (G: ~19 GB libres, C: ~11 GB) y extraer el PGN de la OTB ocuparía ~10–12 GB. Con streaming, el pico mensual queda en unos 8 GB.
  - **Índice de búsqueda:** el `.ecsi` no se publica. Onyx lo genera en la máquina del usuario la primera vez que busca, como hoy.
  - **Reconstrucción completa cada mes, no incremental:** es reproducible y recoge las correcciones que Lumbras haga a partidas viejas.
- **Medición de compresión (2026-12-13):** zstd nivel 19, ventana larga 2^27 y 8 hilos, con el crate `zstd` 0.13 (el mismo de Onyx), sobre las bases de noviembre del autor:

  | Base                 | `.db3`   | `.db3.zst` | Proporción | Tiempo  |
  | -------------------- | -------- | ---------- | ---------- | ------- |
  | OTB Complete (13 M+) | 3360 MiB | 1160 MiB   | 34,5 %     | 6,2 min |
  | Online Complete      | 1681 MiB | 593 MiB    | 35,3 %     | 3,4 min |
  | Lichess Puzzles      | 1118 MiB | 304 MiB    | 27,2 %     | 3,2 min |
  - Todas quedan muy por debajo del límite de 2 GiB por archivo de GitHub; la OTB tendría que crecer ~75 % para llegar. **No hace falta dividir en partes.** La validación del pipeline falla si un archivo se acerca al límite.
  - Una versión mensual completa ocupa ~2 GiB en Releases. Con la actual y la anterior, ~4 GiB, gratis.
  - Una muestra de los primeros 512 MB de la OTB daba 48 %: al inicio del archivo están las partidas, que Onyx ya guarda codificadas de forma compacta. Los índices del final se comprimen mucho mejor.
  - **Tiempo de conversión PGN → `.db3` (muestra del 2026-12-14):** se midió con el subcomando `db-pipeline` sobre los primeros 512 MiB de la OTB de diciembre, cuyo PGN completo ocupa 11 852 MiB. La importación fue de 499 160 partidas en 63 s (~7900 partidas/s, 8,1 MiB/s de PGN), los índices tardaron 3 s y la base salió de 140 MiB, con `quick_check` correcto. 7-Zip por sí solo descomprime a ~160 MiB/s, así que el cuello de botella es el importador (un solo hilo), no la lectura del `.7z`. **Estimación para la OTB completa: ~25 min de importación y ~27–35 min en total.**
  - **Corrida completa (2026-12-14), OTB de diciembre:** 13 478 791 partidas, 860 774 jugadores, 298 640 eventos y 105 646 sitios. La importación tardó 31 min 39 s (~7100 partidas/s, 6,2 MiB/s de PGN), los índices 1 min 51 s y el total **33 min 31 s**. La base salió de 3369 MiB y pasa `quick_check`. El ritmo bajó de ~7900 a ~7100 partidas/s a medida que crecía la base, así que la importación fue más lenta de lo estimado. Este tiempo es la referencia para medir si conviene paralelizar el importador.

- **Licencia si el autor de Lumbras no responde:** CC BY-NC 4.0 (y CC BY-SA 4.0 para los datos de Lichess) ya permite redistribuir sin pedir permiso, siempre que se cumpla lo siguiente:
  - atribución, con enlace a Lumbras y a la licencia;
  - indicar el cambio: conversión de PGN a `.db3` hecha por Onyx;
  - uso no comercial: Onyx es gratis y sin anuncios;
  - mantener CC BY-SA en lo derivado de Lichess.

  El correo es cortesía y la vía para pedir un enlace directo que permita automatizar la descarga.

- **Compatibilidad con versiones viejas de Onyx:** las bases `.db3.zst` van en un catálogo con **nombre nuevo** (p. ej. `catalog/databases-v2.json`), que solo leen las versiones con soporte `.zst`. Así las versiones viejas no descargan un archivo que no saben abrir. El `databases.json` actual queda como está para ellas mientras `db.encroissant.org` responda.
- **Proceso mensual (lo hace el autor, ~10 min de atención):**
  1. Cuando salga la versión mensual de Lumbras, descargar OTB Complete y Online Complete, aceptando la licencia.
  2. `node scripts/databases.mjs build --downloads <carpeta> --out <carpeta de salida> --version <AAAA-MM>`. Convierte, valida (conteos contra el mes anterior, integridad, tamaño y SHA-256) y comprime las dos bases; borra los `.db3` intermedios. ~1 h de máquina. Usar siempre la misma carpeta de salida: su `manifest.json` es la versión anterior con la que se compara.
  3. `node scripts/databases.mjs publish --out <carpeta de salida>` muestra qué subiría y qué borraría; con `--yes` lo hace y actualiza los catálogos.
  4. Hacer commit y push de `catalog/databases-v2.json` y su copia en `src/data/catalog/` (eso es lo que hace visible la versión a los usuarios). Borrar los `.7z` y los `.db3.zst` viejos.
- **Tareas:**
  1. Escribir al autor de LumbrasGigaBase: cortesía, atribución y enlace directo. Lo envía el autor; el borrador ya está hecho.
  2. ~~Medir el tamaño de cada base comprimida con `zstd`~~ **Hecho (2026-12-13):** ver la tabla de arriba.
  3. ~~Programa de consola del pipeline~~ **Hecho (2026-12-15).** Subcomando `db-pipeline`, detrás del feature de Cargo del mismo nombre, que las versiones de la app no activan. Código en `src-tauri/src/db_pipeline.rs` y `src-tauri/src/db_pipeline/`:
     - `convert <entrada>... <salida.db3> --base <id> --version <AAAA-MM>`: importa el `.7z` en streaming y guarda título, fuente y licencia dentro de la base. Con varias entradas (una base y sus actualizaciones) las une en una sola base.
     - `validate <base.db3> --base <id> --version <AAAA-MM>`: integridad, referencias, metadatos, conteos, índices, ~20 000 partidas de muestra reproducidas jugada a jugada, mínimo de partidas por base y comparación con la versión anterior. Falla si se pierde más del 1 % de las partidas, salvo con `--allow-shrink`.
     - `package <base.db3> <carpeta> --base <id> --version <AAAA-MM>`: valida, comprime a `<id>-<versión>.db3.zst`, lo descomprime para confirmar que es idéntico y actualiza `manifest.json` (versión, conteos, tamaños, SHA-256, fuente y licencias). Falla si el archivo pasa de 1900 MiB.
     - Bases definidas en `db_pipeline/bases.rs`: `lumbras-otb`, `lumbras-online` y `aj-cor`.
     - **Prueba con la OTB de diciembre:** todas las comprobaciones pasan. Validación 1 min 58 s, compresión 7 min 32 s, verificación 11 s; 3369 → 1166 MiB (34,6 %). Sumando la conversión, la OTB toma ~43 min de máquina.
     - **Online de diciembre:** 6 787 256 partidas; la más reciente con fecha completa es del 2026-09-26. Conversión 18 min, compresión 3 min 20 s; 1681 → 593 MiB (35,3 %). Todas las comprobaciones pasan.
     - **AJ-COR:** se publica en dos partes, unidas en una sola base: [AJ-CORR-000](https://ajedrezdata.com/databases/corr/correspondence-database-aj-corr-000/) (abril de 2023) y su actualización [AJ-CORR-001](https://ajedrezdata.com/databases/corr/correspondence-database-aj-corr-001/) (agosto de 2024). 1 660 474 partidas; 377 → 120 MiB. La unión no crea duplicados; hay ~33 750 (2 %) que ya venían en los archivos del autor. El pipeline rechaza la base si falta alguna de las dos partes.
  4. ~~Soporte en la app~~ **Hecho (2026-12-15).** Sale a los usuarios en la próxima versión normal.
     - Comando `download_database` (`src-tauri/src/fs.rs`): descomprime mientras descarga, sin guardar el `.zst`; verifica el SHA-256 y que sea SQLite, y solo entonces reemplaza el archivo. Si algo falla, la base instalada queda intacta.
     - Catálogo nuevo `catalog/databases-v2.json`, con copia empaquetada en la app y solo las tres bases propias. El de puzzles vive en el repo de datos (tarea 6).
     - La ventana de descargas muestra versión, tamaño de la descarga, fuente y licencias, y ofrece **Actualizar** cuando el catálogo tiene una versión más nueva. Avisa que se pierden las partidas añadidas a esa base.
     - Arreglado de paso: si una descarga de base o de puzzles fallaba, la app no avisaba y el botón se quedaba en «Descargando».
     - Probado con la OTB real desde un servidor local y con la Online desde GitHub Releases (593 MiB en 74 s): las bases quedan idénticas a las originales. Falta verlo en la ventana de la app.
  5. ~~Repositorio dedicado de datos~~ **Hecho (2026-12-16):** [ArguedasG/onyx-chess-data](https://github.com/ArguedasG/onyx-chess-data), público, separado de `onyx-chess-lab` para no pisar `releases/latest` del actualizador.
     - Una release por base y versión (`lumbras-otb-2026-12`), con créditos, licencia y SHA-256 en sus notas. Se conservan la versión actual y la anterior.
     - `scripts/databases.mjs` publica con `gh` y comprueba el SHA-256 que calcula GitHub antes de escribir los catálogos. El destino está aislado en una función, para añadir R2 después.
  6. ~~Conversor de puzzles y su workflow mensual~~ **Hecho (2026-12-16).** Todo vive en `onyx-chess-data` y no necesita atención del autor:
     - `puzzles/build.py` (Python, con tests): CSV de Lichess → `.db3` con el esquema que lee `src-tauri/src/puzzle.rs`. Comprueba integridad, mínimo de puzzles y temas, filas ilegibles, conteo contra la versión anterior (falla si se pierde más del 1 %), ~5000 soluciones reproducidas jugada a jugada y que el `.zst` restaure los mismos bytes.
     - `.github/workflows/lichess-puzzles.yml`: corre los días 5 y 12 de cada mes (el segundo es un reintento y no hace nada si el mes ya está publicado). Publica la release, comprueba el SHA-256, actualiza el catálogo y conserva la versión actual y la anterior. También se puede lanzar a mano, sin publicar por defecto.
     - El catálogo de puzzles es `catalog/puzzle_databases.json` **del repo de datos** (`PUZZLE_CATALOG_URL` en `src/utils/http.ts`), porque el workflow no puede escribir en `onyx-chess-lab`. Antes de cada versión de la app, copiarlo a `src/data/catalog/puzzle_databases.json`.
     - **Números estables:** cada puzzle se numera con su id de Lichess en base 62, no por orden de fila. Así el progreso y los conjuntos guardados siguen apuntando al mismo puzzle después de actualizar. La base vieja numeraba por fila, así que sus números no coinciden con los nuevos; las dos pueden convivir, porque son archivos distintos.
     - La app muestra versión, tamaño, fuente y licencia de los puzzles y ofrece **Actualizar**.
     - **Diciembre de 2026:** 6 217 718 puzzles, 73 temas, 0 filas ilegibles; 1292 → 350 MiB, ~12 min en Actions. Descargada de GitHub con el código de la app en 39 s, idéntica. Sacar 100 puzzles tarda entre 0,08 y 0,7 s según el filtro. Falta verlo en la ventana de la app.
  7. Decidir qué pasa con las bases del catálogo que no se regeneran (Caissabase, AJ-COR, AJ-OTB, mb-3). **Regla acordada (2026-12-14):** se alojan una sola vez tal cual si su licencia permite redistribuirlas; si no, se retiran del catálogo nuevo. Ninguna entrada debe seguir dependiendo de `db.encroissant.org` al cerrar esta etapa. Revisión de licencias (2026-12-14):
     - **Caissabase 2024:** sin licencia verificable. `caissabase.co.uk` ya redirige a un sitio ajeno al ajedrez, así que el proyecto parece abandonado. **Se retira.**
     - **MillionBase (mb-3):** sin licencia verificable. El proyecto dejó de actualizarse y su página de descarga conocida (rebel13.nl) da error. **Se retira.**
     - **Ajedrez Data, AJ-COR y AJ-OTB** (Mario Lacunza, https://ajedrezdata.com/): el autor declara las partidas de dominio público, quita los comentarios y libera sus bases. No hay una licencia formal tipo Creative Commons. Última versión: agosto de 2024 (AJ-OTB-001 y AJ-CORR-001), en PGN. **Se pueden alojar.** Convertirlas con el pipeline desde su PGN, en lugar de copiar el `.db3` de En Croissant, deja el proceso reproducible.
       - **AJ-COR** es la única base de partidas por correspondencia del catálogo: aporta contenido que no está en Lumbras.
       - **AJ-OTB** está casi entera dentro de Lumbras OTB Complete, que es más grande y se actualiza cada mes. **Se retira por redundante** (decidido el 2026-12-14).
  8. ~~Documentar el pipeline en la web~~ **Hecho (2026-12-16):** página `technical/data-pipeline` en español e inglés, enlazada desde la arquitectura y la guía de bases. Hacer push de la web junto con la versión de la app que trae el catálogo nuevo: la guía ya describe el botón **Actualizar**.
  9. _(Opcional, futuro)_ Conectar **Cloudflare R2** como espejo con el dominio propio (compatible con S3, 10 GB gratis, egress ilimitado), cambiando solo el paso de publicación.

### Etapa 6 — Difusión pública y futuro opcional (Cloud / IA)

- Compartir Onyx en comunidades una vez lista la Etapa 5 y los videos cortos de la web (con pequeños ciclos intermedios de bugfixes y mejoras). La firma de Windows **no** es requisito: la difusión sale con el instalador sin firmar y la guía de SmartScreen.
  - primero el grupo de ajedrez local (hispanohablante);
  - después TEC, clubes, Discord y Reddit.
- **Después de la primera difusión:** enviar la solicitud a SignPath Foundation (Etapa 4) citando esas publicaciones como reputación. Orden: Etapa 5 → videos cortos de la web → difusión sin firma → SignPath.
- Evaluar servicios opcionales en la nube o IA paga únicamente si existe masa crítica real de usuarios y demanda validada (la app local continúa 100 % libre bajo GPLv3).

---

## 5. Para retomar en el próximo chat

1. **Etapa 5 (pipeline de bases): terminada, en la 0.32.0.** Queda:
   - enviar el correo al autor de LumbrasGigaBase (tarea 1; el borrador ya está hecho, lo envía el autor);
   - ~~ver la ventana de descargas nueva en la app e instalar una base desde ella~~ (hecho por el autor con la Gigabase);
   - instalar también los puzzles desde su ventana y resolver algunos. Con esto las bases ya no dependen de `db.encroissant.org`; queda una compilación de Lc0 en `engines.json`;
   - comprobar hacia el 5 de enero de 2027 que el workflow de puzzles corrió solo;
   - opcional: paralelizar el importador, que es el paso más lento (~32 min en la OTB);
   - decidido el 2026-12-14: Trusted Identity queda fuera, y Caissabase, mb-3 y AJ-OTB se retiran. AJ-COR se aloja, convertida desde su PGN (tarea 7).
   - **actualizar una base renumera jugadores y partidas (2026-12-16), arreglado y pendiente de ver en la app:** `download_database` compara la versión instalada con la nueva (`src-tauri/src/db/relink.rs`) y `src/state/databaseLinks.ts` mueve fichas, análisis, «Mis errores», ejercicios y tableros abiertos. Debe salir en la misma versión que el catálogo nuevo;
   - **reportes de Med_Riad (2026-12-16), arreglados y pendientes de ver en la app:** un mate en una línea de análisis cambiaba el resultado de la partida; importar sobre un tablero ya abierto no mostraba la partida; reiniciar el progreso de un set o carpeta de Táctica; borrar partidas desde Jugadores (y que «Actualizar» no las traiga de vuelta); textos con `&#x2F;` en lugar de `/`.
2. **Después de la Etapa 5:** videos cortos de funciones para la web; luego la difusión y, al final, SignPath.
3. **Probar en la app** el nuevo "Ver solución" de Táctica (se reproduce en el tablero principal), que solo está cubierto por tests.
4. **Pendientes del dominio en Porkbun:** 2FA, renovación automática, bloqueo de transferencia y, si se quiere, reenvío de correo.
