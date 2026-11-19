# Registro de decisiones

Formato: fecha, decisión, motivo breve, dónde aplica. Lo más reciente va arriba. Estado "doc pendiente" = decidido pero el documento original de arquitectura o diseño todavía no lo refleja.

## 2026-11-19 (primer despliegue en la nube)

- Atlas M0 `Cluster0Patio` en Google Cloud, MongoDB 8.0.39 (cierra el "a verificar" de la versión). Usuarios `patio_api` (readWrite) y `patio_backup` (read) solo sobre la base `patio`. Acceso de red `0.0.0.0/0` (Cloud Run sin IP fija, riesgo aceptado, ver runbook). Los secretos viven en `~/patio-secrets` de la persona responsable, fuera del repo.
- API en Cloud Run, proyecto `patio-edu-906e31`, región `us-central1` (propuesta del runbook aceptada), servicio `patio-api`, máximo 5 instancias. Primer administrator creado con `create-admin` (cambio de contraseña obligatorio al primer ingreso).
- Juego y panel en Cloudflare Pages por subida directa con `wrangler pages deploy` (proyectos `patio-game` y `patio-panel`), sin conectar GitHub. Los despliegues los hace una persona desde su máquina hasta que se conecte el repo. Wrangler delega Pages a Workers: el proyecto se creó con `--force`. Riesgo: si Cloudflare retira Pages, migrar a Workers con assets.
- Pendiente: `TRUST_PROXY_HOPS` real (el `1` es provisorio), respaldo diario sin probar, presupuesto y alertas de Google Cloud.

## 2026-11-13 (juego conectado a la API, versión mínima de punta a punta)

- Sin dependencias nuevas de producción. Se suman `@patio/contracts` y `@patio/theme` (workspace) y `vitest` 5.1.0 (ya usado en el repo) como devDependency del juego. Del contrato el juego importa SOLO tipos (`import type`): los validadores usan ajv y eval, no entran al bundle. El cliente HTTP es `fetch` propio (`src/lib/api.ts`), con tiempo máximo de 15 s; sin red es `ApiError` con status 0. Proxy de `/v1` a 127.0.0.1:8080 en Vite; en producción `VITE_API_URL`.
- i18n del juego: catálogo propio `es-UY` y `en` en `src/i18n/texts.ts` (el tipo obliga a que `en` tenga todas las claves). No se eligió librería (sigue pendiente en doc 05). Idioma inicial por `navigator.language`, cambiable con un botón en las pantallas de entrada, guardado en el almacenamiento. Sin Perfil todavía, así que ahí no hay selector.
- Estilos: CSS plano con los tokens de `@patio/theme` (`--c-*`, `--t-*`) y `ThemeProvider` (modo `system`). Tailwind del juego queda para después (no se instaló). Los espacios y blancos táctiles de 48 dp siguen locales en `styles.css` hasta que el tema tenga token de espaciado (`--t-size-touch` del tema es 2,75 rem, el juego pide 3 rem).
- Términos: la casilla y el texto (`<details>`) van dentro de la pantalla de Registro, sin pantalla aparte. `termsVersion` = "1". El texto es provisional (redacción pendiente, doc 09).
- Código de recuperación: se muestra UNA vez. Se guarda solo hasta que la persona toca "Ya lo anoté" y entonces se borra; si cierra la app antes, se lo muestra de nuevo. La sesión guardada es `{playerId, token, nickname}`. No hay Perfil, así que después no se puede ver.
- Almacenamiento: interfaz asíncrona `KeyValueStorage` con implementación de `localStorage`; Preferences de Capacitor entra cambiando esa implementación. Claves `patio-session`, `patio-pending-recovery-code`, `patio-pending-results`, `patio-locale`.
- Cola de logros (`lib/result-queue.ts`): persistida, mismo `eventId` en cada reintento, espera 5 s duplicada hasta 60 s, sin aviso al jugador. 401 espera a la recuperación de sesión (si hay un desafío abierto, se atiende al cerrarlo). Cualquier otro 4xx se descarta (reintentar no lo arregla). El puntaje de la respuesta REEMPLAZA al local.
- `eventId`: UUID v4 con `getRandomValues` (no `randomUUID`, que no existe en http de la red local).
- Reloj: `syncServerTime` guarda la diferencia con `serverTime` de cada GET /day; `serverNowMs()` decide si pasó `dayEndsAt` al cerrar un desafío (entonces pide el día de nuevo). Se vuelve a pedir el día al volver a primer plano. No se muestra hora (doc 09, fin del día).
- Juguetes: puntos válidos precalculados en grilla (fuera de obstáculos, árboles y salida), baraja con PRNG mulberry32 sembrado con FNV-1a de `playerId + fecha`, distancia mínima 5 que se relaja si faltan puntos; el color sale del mismo PRNG. Se abren tocando el juguete en la escena o con la lista de botones "Juguete N" (alternativa de teclado y lector). Logrado = gris y más chico, el botón queda enfocable (`aria-disabled`) para devolver el foco. No hace falta acercarse para abrirlo.
- Mecánicas: `dragDrop` con piezas idénticas (arrastre con puntero; botones "Poner uno en / Sacar uno de" por contenedor como alternativa de teclado; las piezas van `aria-hidden`); `numberInput` con `input` de texto, `inputmode` numérico o decimal y coma o punto; `wordDrop` con dnd-kit (puntero y teclado) más un `select` por hueco. Se evalúa en cuanto se reparte todo o se completan los huecos. Mensaje de no logrado siempre "Probá otra estrategia." sin pistas. `schemaVersion` distinta de 1: aviso de actualizar.
- Cierre: al lograr el último juguete (o al entrar con todo logrado) se muestra "Terminaste tu recreo" con el puntaje y "Pasear por el patio". Sin set: "Vuelve pronto", sin hora.
- Escena: el bucle de R3F corre solo con la pantalla `yard`; con cualquier otra pantalla encima se pausa. El modo `?perf=1` carga un día fijo (`perf/perf-fixture.ts`) sin API.
- Verificación de punta a punta (Chrome headless + API + `db:seed`): ver el informe de la tarea. Sin axe-core (no está instalado en el repo).

## 2026-11-13 (panel, parte 2: Desafíos, Días, Reglas, Palabras prohibidas, Cuentas)

- Sin dependencias nuevas. Todo con `<dialog>`, `<select>`, `<textarea>` y casillas nativas, y el calendario escrito a mano (tabla de botones, lunes primero, aritmética de `DayKey` en UTC en `features/day-sets/calendar.ts`). `react-day-picker` (shadcn Calendar) no se instaló.
- Días: SIN arrastre. Agregar, quitar y ordenar se hace con botones ("Agregar", "Subir", "Bajar", "Quitar", cada uno con la consigna en su etiqueta) y un anuncio `aria-live`. Cumple "todo arrastre tiene alternativa de teclado" porque no hay arrastre; dnd-kit para ordenar exigiría `@dnd-kit/sortable` (dependencia nueva). Propuesta: sumarlo si se pide arrastrar de verdad (doc 06 dice "se arrastran desafíos de la biblioteca al día").
- Días: "hoy" se deduce de `GET /stats/overview` (`to` + 1 día), como el selector del Resumen, para no tener reloj propio. Un set bloqueado (`lockedAt`) o de fecha pasada se muestra en solo lectura con el motivo en texto. Editar un set publicado y sin bloquear lo vuelve a borrador (comportamiento del servidor): la pantalla lo avisa y el botón pasa a "Guardar y publicar". Fuera de 3 a 5: aviso, no error. Filtros en la URL: `group` (`general` o id), `month` (AAAA-MM), `date`.
- Desafíos: formulario escrito a mano por mecánica (`features/challenges/challenge-form.ts`, funciones puras con prueba). Valida los límites de los schemas y, además, dos coherencias que el schema no pide: los huecos `{id}` del texto coinciden con los identificadores declarados, y cada palabra correcta está en el banco; en `targetCounts` hay un número por contenedor. El servidor vuelve a validar. Las imágenes de `dragDrop` se suman solas a `assets`. Filtros en la URL (`status`, `mechanic`, `family`, `difficulty`, `mine`, `edit`). Archivar pide confirmación y dice que no se puede desarchivar; no es una eliminación.
- Catálogo de assets: no existe `packages/assets`. El selector usa una lista local de 12 ids de ejemplo (`features/challenges/asset-catalog.ts`, nombres en `assets.*` del catálogo de textos). Los ids que ya trae un desafío y no están en la lista se muestran igual para no perderlos. Reemplazar por el manifiesto cuando exista.
- Reglas: la vista queda visible para los dos roles (doc 03: el moderator ve) y solo el administrator edita (`<fieldset disabled>` y sin botón). Límites por IP: tarjeta aparte, solo administrator. La zona horaria no está en `PanelRules` ni en `/limits`: se muestra una nota, no un campo.
- Palabras prohibidas: cada agregar o quitar es un `PUT` que reemplaza la lista (sube la versión). Quitar ofrece "Deshacer" en el aviso (repone la lista anterior; la versión sube otra vez).
- Cuentas: invitar por correo, reiniciar contraseña (el administrator escribe la temporal, 15 a 128), asignar grupos (un `PATCH /groups/:id` por cada grupo cuyo `ownerIds` cambia), activar o desactivar, eliminar con impacto. Las acciones solo aparecen para moderators (un administrator no se toca desde el panel). Crear moderator con contraseña (`POST /accounts`) no tiene pantalla: la invitación lo reemplaza.
- Arreglo de la parte 1: `DeletionImpactView` buscaba la clave de plural sin `count` y mostraba la clave cruda (`results: 5`); ahora usa `i18n.exists(clave, { count })`.
- Quedaron fuera de lint las aserciones de tipo (`assertionStyle: never`): los IDs con marca salen de los datos del servidor o de guardas de tipo (`isDayKey` local).

## 2026-11-12 (API completa del panel, invitaciones y datos dummy)

- Decisión: se implementan todas las rutas de `/v1/panel` de doc 03 (lista en `apps/api/README.md`). Contratos primero: `schemas/panel.schema.json`, tipos generados, validadores y un ejemplo válido por forma (`examples/panel/`). Ninguna forma reutiliza DTO de `/v1`. `PanelPlayer` lleva `level` (solo panel); la prueba "ningún schema menciona level" excluye ese archivo.
- Módulos: nace `panel` (superficie HTTP, controladores delgados; nadie lo importa). `groups` pasa a depender de `auth` (genera el código de grupo con el alfabeto único de doc 01). `accounts` sigue dependiendo solo de `auth`: quitar al moderator de `ownerIds` lo orquesta `panel` (`DeletionsService`). `stats` usa el alcance de `groups` y lee las colecciones directo (subconjunto del mapa). Cambios en `API_MODULE_DEPS` y en `tools/lint-boundaries.test.ts`. Doc 02 actualizado.
- Servicio de alcance: `GroupsService.scopeFor(cuenta)` -> `GroupScope` (administrator: todo, incluido "sin grupo" y el set general; moderator: sus grupos, 1 lectura). Toda ruta del panel lo usa; `FORBIDDEN_SCOPE` 403 fuera de alcance. Una prueba parametrizada (ruta x rol: sin token, token de player, moderator ajeno, moderator dueño, administrator) cubre las 47 filas.
- Eliminaciones: solo administrator, `?confirm=true` (código nuevo `CONFIRMATION_REQUIRED`) y `GET .../deletion-impact`; línea de log `{event, by, kind, targetId}`. Repetibles.
- Invitación (propuestas): token de 32 bytes, se guarda el SHA-256, vence a los 7 días, una invitación vigente por correo (reinvitar reemplaza), aceptar responde 204 y no abre sesión, token inválido/vencido/usado = `INVITATION_INVALID` 404 (código nuevo). Límite por IP de aceptar = el de login. Colección `accountInvitations` con TTL.
- Correo: `nodemailer` 10.5.0 (MIT-0, sin dependencias, sin telemetría en el paquete; revisado en metadatos y búsqueda en sus fuentes) y `@types/nodemailer` 8.0.2 (MIT, solo desarrollo). Variables `SMTP_HOST` (smtp.gmail.com), `SMTP_PORT` (465), `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `PANEL_URL`; obligatorias en producción, en development/test sin SMTP el envío se omite; el enlace vuelve en la respuesta solo con `NODE_ENV=development`. El envío real por Gmail NO se probó (sin credenciales): solo con un transporte en memoria.
- Estadísticas sin `dailyStats` (propuesta): agregaciones directas con alcance, hasta ayer, rango máximo 92 días. Rankings: compromiso (días que entró, logros, desafíos disponibles) y avance (nivel y puntaje) por grupo, solo panel.
- Sets: el borrador guarda `challengeIds`; publicar copia a `items`; editar un set publicado sin bloquear lo devuelve a borrador; no se aceptan fechas pasadas; publicar exige al menos 1 desafío.
- `/limits` guarda en `settings/limits` pero los límites efectivos siguen saliendo de la configuración (ver open-questions).
- Seed: `pnpm db:seed` (solo `NODE_ENV=development`, base `patio_dev` local). Credenciales fijas de desarrollo en `apps/api/README.md`.
- `Clock` gana `timeZone` y `daysBetween`. Paginación por `_id` (propuesta).

## 2026-11-12 (base del panel: `apps/panel` y `packages/theme`)

- Dependencias del panel, versiones exactas, todas MIT salvo lo indicado, sin telemetría declarada (revisado en metadatos de npm, no el código): `react` y `react-dom` 19.3.1, `react-router` 8.5.1, `@tanstack/react-query` 5.107.1, `zustand` 5.1.0, `i18next` 27.1.1, `react-i18next` 18.0.1, `tailwindcss` y `@tailwindcss/vite` 4.3.5, `@radix-ui/react-dropdown-menu` 2.2.1, `@radix-ui/react-label` 2.1.17, `@radix-ui/react-slot` 1.5.0, `class-variance-authority` 0.7.1 (Apache-2.0), `clsx` 2.1.1, `tailwind-merge` 3.7.0, `lucide-react` 1.67.0 (ISC; se eligió esta y no la 1.72.0 porque pnpm frena versiones de menos de una semana). Dev: `vite` 8.3.8, `@vitejs/plugin-react` 6.3.0, `vitest` 5.1.0. Tema: `@fontsource/lexend` 5.3.0 (OFL-1.1, tipografía Lexend de Google Fonts empaquetada, sin pedidos externos).
- shadcn/ui: componentes copiados a mano (button, input, label, card, dropdown-menu, skeleton) y adaptados a los tokens; sin la CLI. Dialog, select y toasts se agregan cuando una vista los necesite.
- i18n: `i18next` + `react-i18next`, recursos JSON empaquetados, `es-UY` por defecto y `en`. El idioma se guarda en `localStorage` y `<html lang>` lo sigue. No se usa detector de idioma del navegador. El juego puede reusar la misma elección (propuesta).
- Sesión: access token en memoria; refresh token en `sessionStorage` (sin cookies, doc 03). Sobrevive a recargas y muere al cerrar la pestaña. Riesgo: XSS lo puede leer, por eso CSP estricta y sin HTML de terceros. Renovación única (single-flight) solo ante `INVALID_TOKEN`: un 401 `INVALID_CREDENTIALS` (contraseña actual mala al cambiarla) no dispara renovación.
- `@patio/contracts` se importa en el panel SOLO como tipos (`import type`). Sus validadores usan Ajv, que compila con `new Function` y la CSP del panel lo bloquea. Los formularios de mecánicas necesitarán validadores precompilados (ver open-questions).
- Temas: archivo `themes/<id>.json`; el generador produce `tokens.css` (variables por tema y modo), `tailwind.css` (preset de Tailwind v4 en CSS) y el registro. `themes:check` falla ante un token faltante o un par bajo AA. `theme-init.js` vive en `apps/panel/public`.
- Se sumó `eslint` para `apps/panel` y `packages/theme` (jsx-a11y, hooks, sin colores ni `px` literales en `.tsx` del panel, entre apps no hay imports).
- Pruebas mínimas por pedido: contraste del tema, cliente de API (renovación única y errores) y paridad de claves entre catálogos. Sin e2e ni axe todavía.

## 2026-11-11

- Sin pruebas de concurrencia por ahora. Se quitaron las existentes (registro al último lugar del grupo, logros simultáneos, acceso del día simultáneo, refresh simultáneo, recuperación simultánea y límite por IP simultáneo) y no se escriben nuevas. Motivo: hoy habrá unos dos usuarios, la prioridad es una versión usable y esas pruebas costaban tiempo y daban fallos intermitentes. Las garantías del diseño (operaciones atómicas, índices únicos, idempotencia) siguen en el código, pero ya no están verificadas bajo carga. Reabrir antes de abrir a niños o con más de unos pocos usuarios reales. Aplica: `12-pruebas-y-calidad.md`.
- Prioridad del proyecto: llegar a una versión usable aunque sea mínima antes que robustez para escala. Aplica a las decisiones de alcance de las próximas etapas.

- Autenticación del panel implementada en `accounts` (`/v1/panel/auth/login|refresh|logout|change-password` y `GET /me`) más `auth` (herramientas puras) y el comando `create-admin`. Detalle en `03-backend.md`, `04-base-de-datos.md` y `07-contratos-y-tipado.md`. No cambió el mapa de módulos (`accounts` ya dependía de `auth`; `rate-limit`, `database` y `platform` son transversales).
- Librerías: NINGUNA dependencia nueva. argon2id con `crypto.argon2` de Node (agregada en v24.7.0; el proyecto fija Node 24.18.0; implementación de OpenSSL, sin compilación nativa, sin telemetría, licencia de Node.js, MIT con componentes de terceros). JWT HS256 escrito con `node:crypto` (HMAC-SHA256 y `timingSafeEqual`, unas 50 líneas con pruebas de `alg: none`, otros algoritmos, manipulación y vencimiento) en vez de `jsonwebtoken` o `jose`: solo se necesita un algoritmo y un encabezado fijo, y se evita una dependencia. Se descartaron `argon2` y `@node-rs/argon2` (módulos nativos, prebuilds por plataforma en la imagen de Cloud Run) y `hash-wasm` (WASM, una dependencia que Node ya cubre). Riesgo: `crypto.argon2` es reciente y no se leyó una marca de estabilidad propia en la documentación de `v24.x`; si el despliegue usa otra versión de Node hay que revisar que exista (>= 24.7.0).
- Parámetros argon2id: m=19456 KiB, t=2, p=1, sal de 16 bytes, tag de 32. Fuente: OWASP Password Storage Cheat Sheet (configuración mínima equivalente, consultada el 2026-11-11). Costo en Cloud Run 512 MiB: sin medir (en un portátil, ~40 ms por hash; sin medir en Cloud Run). Los parámetros viajan dentro del hash PHC, así que se pueden subir sin migrar.
- Propuestas de esta tarea (doc 03 no las define): refresh token de 7 días con tope absoluto (no se extiende al rotar); access token con `iat` hasta 30 s en el futuro por desfase de relojes; contraseña nueva de 15 a 128 caracteres sin reglas de composición (ASVS 5.0 v6.2.1 y v6.2.9) y distinta de la actual; contraseñas normalizadas NFKC; `accounts.passwordChangedAt` para invalidar access tokens emitidos antes de un cambio; índices `refreshTokens.familyId` y `accountId`; cambio de contraseña limitado con el valor del login, por cuenta; el cambio de contraseña devuelve una sesión nueva; `logout` y `refresh` permitidos con `mustChangePassword` (no dan acceso a nada); login con cuenta inactiva y contraseña correcta responde `ACCOUNT_INACTIVE` 403.
- `JWT_SECRET` agregada a la configuración validada (misma regla que `RECOVERY_HMAC_SECRET` y además debe ser distinta de ella). `RATE_LIMIT_LOGIN_MAX|WINDOW_SECONDS` (10 y 900, sin medir). `Clock` gana `fromEpochSeconds`. El filtro de errores usa mensajes propios del panel bajo `/v1/panel/`.
- `GET /v1/day` y `POST /v1/results` implementados. Módulos nuevos `rules` (lectura de `settings/rules` y `computeLevel`, función pura), `day-sets` (resolución, bloqueo y acceso) y `results` (los dos controladores y el logro). Ya estaban en `API_MODULE_DEPS`, no cambió el mapa. `GET /v1/day` vive en `results` porque `day-sets` no puede importar `players` (guard y grupo). Sin dependencias nuevas. Detalle en `03-backend.md`, `04-base-de-datos.md` y `07-contratos-y-tipado.md`.
- Bloqueo del set: un solo `findOneAndUpdate` con pipeline `$ifNull` busca, bloquea si estaba vacío y devuelve el set ya bloqueado; se bloquea ANTES de insertar el acceso (invierte el orden de doc 03 para que nunca exista un acceso a un set editable).
- Logro sin transacciones: reserva `claimedAt` (propuesta, 60 s) para que un solo pedido aplique; el reintento con reserva vencida toma la reserva comparando y cambiando. `results` guarda `points`, `difficulty`, `family` (propuesta) para poder recalcular. Riesgo residual documentado en `03`.
- Contradicción entre doc 04 y doc 09 resuelta con una propuesta: doc 09 pide requisitos de nivel por dificultad Y familia ("3 de Resolver dificultad 3") pero doc 04 solo guarda conteos por dificultad y por familia separados. Se agrega `countsByDifficultyFamily` en `players`.
- Respuestas (propuesta): `GET /day` lleva `status` `available`|`noSet` (sin set: `items` vacío, `dayEndsAt` presente), `completedChallengeIds` y `score`. `POST /results` responde siempre 200 con `score` y `pointsEarned`. Estados: `DAY_ACCESS_NOT_FOUND`, `DAY_SET_NOT_FOUND` y `CHALLENGE_NOT_IN_SET` 404, `RESULT_DATE_NOT_ALLOWED` 409. Sin límite por IP en estos dos endpoints.
- `Clock` gana `dayKey`, `nextDay`, `previousDay`, `startOfDay`, `endOfDay` y `addMinutes` (la aritmética de fechas queda en el único archivo que puede leer la hora). Se quita el `as DayKey` de `today()` usando el validador.

- Registro de player `POST /v1/players` implementado (`membership`, `players`, `groups` de lectura, `rate-limit`, funciones puras de `auth`). Sin dependencias nuevas (usa `node:crypto` y el driver ya fijado). Detalle del flujo, orden de escritura y concurrencia en `03-backend.md` y `04-base-de-datos.md`.
- Módulo nuevo `rate-limit` (propuesta mía): doc 02 ubicaba los límites por IP en `platform`, pero necesitan MongoDB y `platform` no puede importar de `database` (que importa de `platform`) sin ciclo. Es transversal como `platform` y `database` (`TRANSVERSAL` en `eslint.config.js`), depende de database y platform. Regla nueva de lint: `auth` no importa `database` ni `rate-limit` (doc 02: `auth` sin base).
- `auth` no tiene módulo de Nest: son funciones puras (`alphabet.ts`, `credentials.ts`). Alfabeto en UN lugar: `ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"`, 23 letras (26 menos I, L, O) + 8 dígitos (2 a 9) = 31, el conteo de doc 01 cierra. Una prueba lo compara con el patrón de `PlayerId` del contrato. Generación con `crypto.randomInt` (sin sesgo), token con `crypto.randomBytes(32)` en base64url, SHA-256 del token y HMAC-SHA256 del código en hexadecimal.
- `RECOVERY_HMAC_SECRET` validada al arrancar igual que `MONGODB_URI`: valor falso fijo solo con `NODE_ENV` development o test, obligatoria en producción, mínimo 32 caracteres, nunca se imprime. Otras variables nuevas: `TRUST_PROXY_HOPS` (0 a 5, defecto 0) y `RATE_LIMIT_REGISTER_*` / `RATE_LIMIT_GROUP_CODE_*` (defectos de doc 03: 20 y 100 por hora, sin medir; cuando exista el panel los reemplaza `settings.limits`).
- IP del cliente: `req.ip` con `trust proxy` = número de saltos de confianza, apagado por defecto. Con 0, `X-Forwarded-For` se ignora. Propuesta para Cloud Run: 1 (supuesto sin verificar; con balanceador adelante serían más).
- Cuerpo del registro (propuesta): `nickname`, `termsVersion` (obligatoria: doc 09 exige casilla antes de jugar y guardar versión y fecha; no se valida que la versión exista porque los textos están por redactar), `groupCode?`. Sin bandera `termsAccepted` aparte: enviar la versión equivale a aceptar. `groupCode` en mayúsculas estrictas del alfabeto (un código mal formado es `VALIDATION_FAILED`, no `GROUP_NOT_FOUND`, y no toca la base ni el contador de códigos). Respuesta `201` con `playerId`, `token`, `recoveryCode`. Contrato en `schemas/player.schema.json`.
- Apodo: el schema acota a 64 solo el cuerpo; el máximo de 20 (por caracteres Unicode, no bytes) lo aplica el servidor con `NICKNAME_NOT_ALLOWED`, para que el cliente reciba un error de dominio. Se guarda recortado y sin otra transformación (texto plano). Se rechazan vacío y caracteres de control (propuesta mía, conservadora). Normalización: NFD, quitar marcas, minúsculas (la ñ pasa a n, más estricto). Comparación por palabra completa (separadores: todo lo que no es letra ni número); una entrada con varias palabras bloquea esa secuencia contigua. Se normalizan ambos lados al comparar, así que no importa si el panel guarda la lista normalizada o no.
- Orden de los límites: el de registro cuenta TODO pedido (incluso inválido) y va antes de validar; el de códigos inexistentes se consulta antes de buscar el grupo y solo suma con `GROUP_NOT_FOUND`. Si falta el JSON (cuerpo roto) el middleware responde 400 antes del controlador y no cuenta contra el límite.
- Estados HTTP (propuesta): `VALIDATION_FAILED` y `NICKNAME_NOT_ALLOWED` 400, `GROUP_NOT_FOUND` 404, `GROUP_INACTIVE` y `GROUP_FULL` 409, `RATE_LIMITED` 429. Mensajes fijos en la tabla del filtro de errores, nunca copiados del pedido.
- Concurrencia del cupo del grupo (mejora sobre doc 03, que lo aceptaba como no estricto): insertar y volver a contar; si hay más que `maxSize` el pedido se retira (borra jugador y fila) y responde `GROUP_FULL`. Garantía y riesgos en `03-backend.md`. El cupo se cuenta sobre `players`, no sobre `groupMemberships`.
- Índices de `players`, `groups`, `groupMemberships` y `rateLimits` creados al arrancar desde el `onModuleInit` de cada repositorio. `players.level` se guarda (doc 04) y no sale en ninguna respuesta.
- Las IP quedan en la clave de `rateLimits` (texto) hasta que vence la ventana (TTL). Riesgo asumido: es un dato personal temporal en la base. No hay IP en logs.

- La validación de la prueba de rendimiento 3D en dispositivo real (Redmi Note 9 Pro) se saltea por ahora y el desarrollo sigue con el stack web. El plan B (Unity) queda sin evaluar con datos. Motivo: la persona responsable prefiere avanzar. Aplica: `05-juego-frontend.md`. Riesgo asumido: si el rendimiento resulta insuficiente, se descubre más tarde y cuesta más cambiar.
- Versiones fijadas para la prueba (exactas): react y react-dom 19.3.1, three 0.187.0, @react-three/fiber 9.8.2, @react-three/rapier 2.2.0, @dnd-kit/core 6.3.1, zustand 5.1.0, vite 8.3.8, @vitejs/plugin-react 6.3.0, typescript 7.0.2. `@react-three/drei` se quitó por no usarse. Capacitor 8.6.0 verificado en npm pero aún no agregado.

- Contratos, primera parte (`packages/contracts`) confirmada: `config` de `wordDrop` = `template` con huecos `{id}`, `blanks[{id, correct}]` y `words[]`; `dragDrop` con `equalShare` y `targetCounts` (clasificación y orden se agregan después, aditivo); límites de texto 300 (enunciado), 200 (expresión y plantilla), 40 (palabra); `difficulty` mínimo 1 sin máximo; `PlayerId` de 12 caracteres del alfabeto de 31 símbolos; demás IDs como strings opacos de 1 a 64; objetos permisivos (sin `additionalProperties: false`) para tolerar cambios aditivos. Aplica: `07-contratos-y-tipado.md`.
- La respuesta correcta viaja en `config` hasta el juego y no se consume ni se muestra. Un solo modelo de datos, sin versión "sin solución" para el cliente. Motivo: el cliente evalúa el logro (ver `02`, principio 3).
- Catálogo de códigos de error ampliado de 6 a 28 (solo agregados): cuentas, desafíos y sets, jugadores, autenticación, límites, validación, logro fuera de fecha, versión de schema no soportada y error interno. Aplica: `packages/contracts/schemas/error.schema.json`.

## Prototipo visual (Stitch)

Detalle en `docs/design/prototipo-pantallas.md`. Sin fecha a pedido de la persona responsable.

- Al terminar el día el player camina libre por el patio: sin límite de tiempo forzado, sin salida forzada, juguetes apagados y sin interacción, mensaje amable de que puede seguir practicando la próxima vez, sin chip de hora. Motivo: no hay interacción nueva y forzar el cierre es contraproducente. Aplica: `09-juego-contenido-y-bienestar.md`, `05-juego-frontend.md`.
- Salir de un desafío sin responder solo lo cierra: no cambia el estado ni los logros y se puede reabrir.
- El perfil incluye tema, sonido, idioma y botón "ver tutorial". El juego tiene tutorial de primera vez, pantalla de carga y patio con juguetes apagados.
- Los moderators son invitados por correo; la pantalla de registro del panel es "aceptar invitación".
- El panel reutiliza paleta y fuente del juego (sistema de diseño "Patio Uruguayo Sunset", Lexend) en un proyecto de Stitch aparte. Los textos del prototipo son provisorios y los revisa la persona responsable.
- La invitación por correo a moderators entra al MVP y usa Gmail SMTP. Sustituye el "después del MVP" anterior. Es la excepción a "sin correo" de `02-arquitectura-general.md`.
- El panel muestra rankings y nivel de los players a moderators y administrators. El juego no los muestra al player. Se mantiene lo de `06-panel-frontend.md`.
- El juego Y el panel usan i18n (librería de internacionalización) para escalar. Idiomas: español `es-UY` (por defecto) e inglés. Selector de idioma en el perfil del juego y en el menú de la cuenta del panel. Sustituye "catálogo propio sin librería de i18n" y "panel todo en español". Falta elegir la librería.
- Gmail SMTP queda confirmado para el correo de invitación. La contraseña de aplicación de 16 caracteres va solo en `.env` (ignorado por git) y en los secretos del despliegue. `.env.example` lleva solo nombres de variables con valores vacíos, nunca el valor real.
- La pantalla "Moderación y Actividad" del panel en Stitch se borra y no se implementa (muestra datos por player y marcas de hora que no se pidieron).
- Los tamaños en dp de la referencia mobile y las medidas del panel son PROPUESTAS, no decisiones.

## 2026-10-06 (últimas respuestas)

- El JUGADOR puede elegir entre temas (además del modo). Motivo: necesidad de personalización que no interfiere con el plan pedagógico. Aplica: `08-tema-y-accesibilidad.md`. Estado: doc pendiente (arquitectura 19.5 y pendientes decían "solo modo").
- La escena 3D NO cambia con el modo oscuro ni con el tema. Estado: doc pendiente de cierre.
- Entrada alternativa a caminar (lista de desafíos como botones): FUERA de alcance, no se persigue. Estado: doc pendiente (arquitectura 19.6 y sección 24).
- Estilos del juego: Tailwind, con el mismo preset de tokens que el panel. Estado: doc pendiente de cierre.
- Fuentes tipográficas: autoalojadas, sin CDN. La familia y su licencia siguen pendientes.
- Se arma el harness de desarrollo (este material). No se desarrolla todavía.

## 2026-10-06 (tema y accesibilidad)

- Tema configurable como archivos de datos con modo claro y oscuro, en `packages/theme`, para juego y panel. Modo `light`/`dark`/`system` con escucha de `prefers-color-scheme`. Accesibilidad WCAG 2.2 AA con ARIA solo si hace falta.
- Persistencia de tema y modo en el dispositivo (no en el servidor en el MVP).

## 2026-10-06 (back y estructura)

- Un solo repositorio privado, monorepo con pnpm workspaces.
- Nomenclatura técnica unificada: `player` / `moderator` / `administrator` (ver `01-nomenclatura.md`). Renombres: `users` -> `accounts`, `admin` -> `panel`, `moderation` -> `word-filter`.
- Módulos sin ciclos: `membership` une `players` y `groups`; `groups` no conoce a `players`; `auth` es independiente y puro (sin base); `accounts` solo para cuentas del panel e independiente de `players`.
- El administrador puede eliminar jugadores, grupos, sets y moderadores, de forma definitiva y con confirmación. No puede eliminarse a sí mismo ni al último administrador activo. Sin papelera.
- El jugador no puede cambiar de grupo: solo unirse si no tiene. Moderadores y administrador lo mueven.
- Un desafío repetido suma puntos como cualquier otro, una vez por set por jugador (índice único {playerId, daySetId, challengeId}). Se eliminó el campo `counted`.
- Tolerancia de medianoche: 30 minutos por defecto, editable por el administrador (en `rules`).
- Límite de registro por IP: 20 por hora, con cantidad y ventana configurables desde el panel (`settings.limits`).
- Lista de palabras prohibidas: la agrega y quita el administrador desde el panel en cualquier momento. Arranca vacía.
- Respaldo: automático con GitHub Actions. Dónde guardarlo sigue abierto.
- CORS y Capacitor: lista exacta `CORS_ORIGINS`, `server.androidScheme: "https"` explícito, sin HTTP nativo de Capacitor. Confirmar en dispositivo real.

## 2026-11-11 (esqueleto de apps/api)

- Dependencias de `apps/api`, versiones exactas, todas sin telemetría: `@nestjs/common|core|platform-express|testing` 12.4.2 (MIT), `reflect-metadata` 0.2.2 y `rxjs` 7.8.2 (Apache-2.0), `@types/express` 5.0.6 (MIT, solo tipos). Sin helmet ni supertest: cabeceras a mano y pruebas con `fetch`.
- TypeScript 7.0.2 emite metadatos de decoradores con `experimentalDecorators` y `emitDecoratorMetadata`, así que NestJS compila con `tsc`. Los proveedores usan `@Inject(...)` explícito para no depender de eso en vitest.
- `@patio/contracts` se consume sin build: `tsc` lo trata como biblioteca externa (no lo emite) y Node 24 lo carga quitando tipos porque el symlink resuelve a `packages/contracts/src`, fuera de `node_modules`. Límite: en la imagen de despliegue el paquete no puede quedar bajo `node_modules` (Node se niega a quitar tipos ahí). Resolver en el paso de despliegue (propuesta: build de contracts a `dist`).
- Código de error nuevo `ROUTE_NOT_FOUND` (404 de ruta inexistente), aditivo. Otros 4xx sin código propio responden `VALIDATION_FAILED`.
- Contrato nuevo `HealthResponse` (`{ status: "ok" }`) para `GET /v1/healthz`. Tolera campos nuevos.

## 2026-11-11 (MongoDB local con Docker)

- Decisión: Mongo local con Docker para desarrollo y pruebas, Atlas M0 para despliegue. Reemplaza `mongodb-memory-server` de la propuesta de doc 12.
- Versiones exactas: imagen oficial `mongo:8.0.34` (SSPL, es el servidor y corre en Docker, no se enlaza al código; sin free monitoring: 8.0 ya no lo trae). Driver `mongodb` 7.8.0 (Apache-2.0, sin telemetría; transitivas: `bson` y `mongodb-connection-string-url` Apache-2.0, `@mongodb-js/saslprep`, `whatwg-url`, `tr46`, `punycode` MIT, `webidl-conversions` BSD-2-Clause). Compose v5.3.1, Docker 29.6.2.
- La línea 8.0 es la que SUPONGO que ofrece Atlas M0 (sin verificar contra la consola de Atlas). El driver 7.x admite servidores 4.2+ (según su documentación). Confirmar antes de desplegar.
- Compose: proyecto `patio`, contenedor `patio-mongo`, volumen con nombre `patio-mongo-data`, puerto `127.0.0.1:27017` (estaba libre). Sin autenticación porque solo escucha en loopback y no hay datos reales; con credenciales fijas no ganaríamos nada y habría que guardarlas en el repo. `pnpm db:down` no borra el volumen.
- Módulo `database` (conexión, cierre ordenado, ping al arrancar) es transversal como `platform` y se agrega al mapa. Supuesto mío: doc 02 no lo listaba. En `eslint.config.js` entra en `API_MODULE_DEPS` y en la lista de transversales.
- `MONGODB_URI` y `MONGODB_DB` se validan al arrancar. El valor por defecto local rige solo con `NODE_ENV=development|test`; en producción o con `NODE_ENV` ausente se exigen (falla cerrado). Mensajes de error nombran la variable, no el valor.
- `GET /v1/banned-words` guarda la lista en `settings` (`_id: "bannedWords"`, doc 04), no en una colección `bannedWords` aparte. Contrato `BannedWordsResponse { version >= 0, words[] }`; ETag `"banned-words-v<version>"` y `Cache-Control: public, max-age=60`. Sin documento = versión 0.
- Pruebas de integración: base `patio_test_<aleatorio>` por archivo, borrada al terminar; si Mongo no responde fallan con instrucción de correr `pnpm db:up`.

## 2026-11-11 (ESLint)

- ESLint 9.39.5 con flat config (`eslint.config.js` en la raíz). Se eligió la línea 9 y no la 10.14.0 porque `eslint-plugin-jsx-a11y` 6.10.2 declara peer solo hasta ESLint 9. Versiones exactas, todas MIT, sin telemetría declarada (revisado en metadatos de npm, no el código): `eslint` y `@eslint/js` 9.39.5, `typescript-eslint` 8.72.2, `globals` 17.14.0, `eslint-plugin-react-hooks` 7.1.1, `eslint-plugin-jsx-a11y` 6.10.2, `eslint-plugin-import-x` 4.18.1.
- `typescript-eslint` 8.72.2 declara peer `typescript >=4.8.4 <6.1.0`: NO soporta TypeScript 7. `typescript` 6.0.3 exacto es devDependency SOLO de la raíz y solo para lint. Las apps y paquetes siguen con 7.0.2 para tsc, build y typecheck. Es TEMPORAL hasta que typescript-eslint soporte TS 7 (pendiente en `open-questions.md`). Las reglas son sin información de tipos (`strict`, no `strictTypeChecked`).
- Reglas: sin `any`, `enum`, `!` ni `as` (solo `as const`), `dangerouslySetInnerHTML` prohibido, `Date.now()`, `new Date()` sin argumentos y `performance.now()` prohibidos fuera de `apps/game/src/clock.ts` y `apps/api/src/platform/clock.ts`. jsx-a11y y reglas de hooks solo en `apps/game`.
- Límites: `import-x/no-cycle` y `import-x/no-restricted-paths` (paquetes no importan de apps, entre apps no hay imports, mapa de módulos del back del doc 02 con `platform` como transversal, supuesto mío). Al agregar un módulo del back se edita `API_MODULE_DEPS` en `eslint.config.js`. La prueba de límites vive en `tools/` (paquete `@patio/tools`, solo pruebas).
- `Clock` del back gana `monotonicMs()` para medir duraciones (antes `app.ts` llamaba a `performance.now()`). Dos desactivaciones justificadas en una línea: el `as DayKey` de `Clock.today()` y el `tabIndex` de la región con scroll de `PerfPanel`.

## 2026-11-11 (recuperar y GET /v1/me)

- Recuperar, guard del player y `GET /v1/me` viven en `players` (doc 02: "recuperación ... y guard por token del jugador"). No toca grupo, así que no va en `membership`. `players` pasa a usar `rate-limit` (transversal); `API_MODULE_DEPS` no cambia.
- Contrato: `RecoverPlayerResponse` { playerId, token, nickname } (lo mínimo para volver a armar la sesión de doc 05: ID, token, apodo; el código ya lo tiene el cliente). `MeResponse` { nickname, score }: doc 05 pone en el perfil apodo y puntaje; los juguetes logrados llegan con `GET /day`. Sin grupo ni nivel. Propuesta mía, aditivo después.
- Códigos de error y estados (propuesta): `RECOVERY_CODE_INVALID` 404; `INVALID_TOKEN` 401 (doc 05: un 401 lleva a Recuperar).
- Límite de recuperación: 100 por hora por IP (valor de doc 03, sin medir), `RATE_LIMIT_RECOVER_MAX|WINDOW_SECONDS`. Cuenta todo pedido. No se agrega límite por código de entrada: doc 03 no lo menciona, y permitiría a un tercero bloquear el código ajeno.
- Un solo update atómico por HMAC cambia el hash del token (no hay estado intermedio con dos tokens válidos). No se actualiza `lastActiveAt` (lo hace `GET /day`).
- Guard: busca por SHA-256 del token y además compara en tiempo constante (`timingSafeEqual`). La comparación extra es defensa en profundidad: el índice ya busca por hash.
- Respuestas de recuperar y de `/me`: `Cache-Control: private, no-store`.

## 2026-11-12 (panel, parte 1: Resumen, Jugadores, Grupos, Rankings)

- Dependencias nuevas del panel, exactas, MIT, sin telemetría declarada (metadatos de npm): `@tanstack/react-table` 8.21.3 (se eligió la línea 8 y no la 9.3.1 que es `latest`: API distinta y menos conocida; cambiar es una decisión aparte), `recharts` 3.10.1 (peer React 16 a 19), `@dnd-kit/core` 6.3.1. No se agregaron `@dnd-kit/sortable` ni utilities.
- Sin Radix Dialog, Select, Tabs ni sonner: Radix Dialog (react-remove-scroll) y sonner inyectan etiquetas `<style>` que la CSP estricta (`style-src 'self'`) no permite. Se usan `<dialog>` nativo con `showModal()`, `<select>` y `<input type=checkbox>` nativos, y un aviso propio (Zustand, región `aria-live`). Badge y Table son componentes propios.
- El panel NO importa los validadores de `@patio/contracts` (usan ajv, que compila con `new Function` y rompe la CSP sin `unsafe-eval`): solo `import type`. Los formularios validan a mano los mismos límites del schema (nombre 1 a 60, capacidad 1 a 50, apodo hasta 64). Habrá que resolverlo (validadores precompilados) antes de los formularios de mecánicas.
- Gráficos: Recharts con colores `var(--c-data-N)`, valor escrito sobre cada barra, resumen en texto y tabla equivalente (`<details>`). El SVG va `aria-hidden`. Sin patrones SVG (la leyenda de Recharts no los resuelve). El Resumen se carga con `React.lazy` para sacar Recharts del bundle inicial.
- Selector de fechas: el máximo es el `to` que devuelve el servidor (ayer), así el panel no necesita reloj propio. El formateo de fechas vive en `lib/format.ts`.
- Jugadores: filtros en la URL (`group`, `level`, `inactive`, `player`); paginación por cursor con "Cargar más" (`useInfiniteQuery`).
- Grupos: dnd-kit con asa propia por tarjeta, sensores de puntero, táctil y teclado (flechas izquierda y derecha saltan de columna), "Mover a..." en cada tarjeta, selección múltiple, actualización optimista con restauración y "Deshacer" que manda el movimiento inverso. Cada columna carga hasta 100 jugadores.

## 2026-11-13 (juego: pantalla Perfil)

- Perfil es un estado `profile` del store, accesible solo desde el patio con el botón "Mi perfil" del HUD. Pausa la escena (como el resto de pantallas). Al abrir el foco va al h1; al volver, al botón (`focusProfileButton`, que el HUD consume una vez).
- Contenido: apodo y puntaje de `GET /v1/me` (mientras llega o si falla, se usan el apodo de la sesión y el puntaje de `GET /day`), tres botones de modo con ícono y texto (`aria-pressed`), selector de tema solo si `THEMES.length > 1`, idioma es-UY/en. Sin nivel, ranking, metas ni código de recuperación (no se vuelve a mostrar; ver open-questions).
- Persistencia: el idioma usa `webStorage` (clave `patio-locale`). Tema y modo los persiste `ThemeProvider` de `@patio/theme` con `localStorage` directo (mismas claves que `theme-init.js`), no con `webStorage`. Con Capacitor hay que decidir si el proveedor recibe un almacenamiento inyectable.

## Despliegue preparado (2026-11-18, nada ejecutado hacia afuera)

- Imagen de la API (`apps/api/Dockerfile`, contexto la raíz del repo): cuatro etapas, Node 24.18.0 slim, pnpm vía corepack, cuenta `node`, `NODE_ENV=production` en la imagen, escucha en `PORT`. Conserva la estructura del workspace en lugar de `pnpm deploy`: `@patio/contracts` se ejecuta como TypeScript con el soporte nativo de Node, que no lo hace bajo `node_modules`. Cloud Run exige `--platform linux/amd64` al construir desde un Mac arm64.
- CI (`.github/workflows/ci.yml`): lint, tipos, `themes:check`, pruebas con servicio `mongo:8.0.34`, build de las apps y build de la imagen (sin publicarla). Faltan axe y e2e porque no existen. Acciones por etiqueta mayor (`@v7`; últimas versiones leídas de la API de GitHub el 2026-11-18); fijarlas por SHA queda pendiente.
- Respaldo (`.github/workflows/backup.yml`, propuesta pendiente de confirmar): 06:17 UTC (03:17 Montevideo), `mongodump` desde la imagen `mongo:8.0.34`, cifrado `gpg` simétrico AES256, artefacto con retención de 30 días. Secretos `BACKUP_MONGODB_URI` y `BACKUP_ENCRYPTION_KEY` por nombre.
- CSP del panel: `public/_headers` conserva el marcador `API_ORIGIN` y un plugin de `apps/panel/vite.config.ts` lo reemplaza por el origen de `VITE_API_URL`; con `CF_PAGES=1` la compilación falla si falta. Ambas apps llevan `_redirects` de aplicación de una página. En Pages hay que fijar `NODE_VERSION` y `PNPM_VERSION`.
- Atlas abierto a `0.0.0.0/0` por falta de IP fija en Cloud Run; protegen contraseñas largas y cuentas de base con permisos mínimos. Runbook: `docs/runbook-despliegue.md`.
- La API en producción rechaza arrancar sin `MONGODB_URI`, `MONGODB_DB`, secretos de 32 o más caracteres distintos entre sí, `PANEL_URL` y `SMTP_*` (probado en el contenedor). El seed se niega fuera de `NODE_ENV=development` contra Mongo local (probado en la imagen).

## 2026-11-19 (juego: cámara orbital por arrastre)

- Arrastrar la escena (Pointer Events; mouse con botón izquierdo o un dedo) gira la cámara alrededor del alien: yaw completo, pitch acotado a 0,1 a 0,95 rad (~6 a 54 grados, ni desde el suelo ni cenital), distancia fija, sin zoom. Decidido con la persona responsable: NO click-para-caminar y NO giro con el mouse sin apretar (rompe móvil, accesibilidad y el HUD).
- Umbral de 6 px: por debajo no se captura el puntero, así un toque corto sigue abriendo la caja (R3F `onClick`); recién al pasar el umbral se hace `setPointerCapture`. El joystick captura su propio puntero, por eso joystick y cámara funcionan con dos dedos. Los eventos se ignoran si `screen !== 'yard'`.
- Alternativa de teclado (WCAG 2.2): Q/E giran, R/F inclinan. Texto en el catálogo es-UY/en (`moveHint`).
- El movimiento (flechas, WASD, joystick) es relativo al yaw suavizado de la cámara; el guion `?perf=1` queda en ejes de mundo para que el circuito sea el mismo. Estado de cámara en `cameraState` (referencias), mutado en `useFrame`; inercia ligera, directo con `prefers-reduced-motion`.
- Se corrigió el HUD: `.hud-top` y `.hud-bottom` tenían `pointer-events: auto` y tapaban franjas enteras de la escena; ahora solo los controles reciben toques.
- Verificado en Chrome headless (SwiftShader) por CDP con mouse y touch emulado. Sin medir en dispositivo real (táctil físico, inercia, fps).

## Decisiones anteriores (resumen)

- Sin modo offline. Sin consentimiento parental: solo casilla de términos. ID aleatorio generado por la app, apodo libre con filtro, guardado en el servidor.
- Código de grupo opcional; el jugador entra directo sin aprobación. Todos empiezan en nivel 0. El jugador no ve el nivel.
- Resultados solo "logrado" o "no logrado". Tres mecánicas cerradas: arrastrar objetos, entrada numérica, arrastrar palabras.
- Movimiento libre con salto en el patio 3D al atardecer. Juguetes aleatorios por desafío. Android primero, iOS al final. V2: compañeros en vivo (Colyseus, Oracle).
- Stack: React + TypeScript + Vite, three.js con React Three Fiber, Rapier, Capacitor, NestJS, MongoDB Atlas M0, shadcn/ui, JSON Schema como contrato.
- Hosting gratuito: Cloudflare Pages + Cloud Run + Atlas M0 (+ Oracle en V2). Plan B de motor: Unity si falla la prueba de rendimiento 3D.
- Métricas por cierre diario perezoso: sin tiempo real, sin servicio externo para métricas, sin tarea programada para métricas.
- Límite por IP. Día de 24 h con cierre 00:00 America/Montevideo. Tokens, no cookies (sin dominio propio). Rankings visibles para moderador y administrador. Porcentaje de aprobación = jugadores del grupo que completaron el desafío sobre los miembros del grupo.

## 2026-11-19 (juego: escena del patio fiel a Stitch, alien como jugador)

- El jugador es el GLB del alien (`apps/game/src/assets/alien.glb`, res 0.5), cargado con `GLTFLoader` de three vía `useLoader` y animado con `AnimationMixer` (Idle quieto, Walk al moverse, Jump en el aire a 1,8x; Wave sin usar). Sin dependencias nuevas. El cuerpo gira suavizado hacia donde camina. Colisionador: cápsula invisible de 1,3 m (medio alto 0,65, radio 0,4) con el controlador cinemático de Rapier; el alien mide ~1,5 m con antenas. Registro de origen en `src/assets/ASSETS.md`.
- Escenario sin modelos externos: toda la geometría estática (suelo, edificio, veredas, muros, aro, hamacas, casas con teja, arbusto, poste) se arma con color por vértice en UNA malla (`scene/geo.ts`, `yard-model.ts`); árboles (redondo y eucalipto) con dos mallas instanciadas; asfalto con textura de canvas (parches, rayuela numerada, líneas de cancha); cielo como textura de fondo en pantalla; una luz direccional cálida con una sola sombra (2048, PCF suave) y luz hemisférica; `flat` (sin tone mapping) para que la paleta se vea como se diseñó.
- Juguetes: cajas de cartón instanciadas; pendiente = abierta con halo y destellos aditivos (`Points`, se animan solo con buffers, quietos con `prefers-reduced-motion`), lograda = cerrada y apagada. El PRNG `hash(playerId + fecha)` sigue igual pero ahora elige sobre una zona fija del asfalto (`PLAY_AREA`) fuera de la rayuela y de los obstáculos. `variant` pasó de color a un tinte sutil del cartón.
- Cámara: tercera persona en 3/4, baja, con suavizado (directa con `prefers-reduced-motion`), mirando 3 m por delante del personaje para dejar ~30 % libre abajo. Limita la x para no salir del patio.
- Presupuesto medido en Chrome headless con SwiftShader (SOLO conteos, los fps no valen): 84 draw calls (sombras incluidas) y ~26 mil triángulos con el guion `?perf=1`. El alien aporta ~35 mallas y vuelve a contar en el pase de sombras. Sin medir en dispositivo.

## 2026-11-19 (panel: Select de shadcn sobre Radix y CSP)

- Los `<select>` nativos del panel pasan a `components/ui/select.tsx` (shadcn sobre `@radix-ui/react-select` 2.4.1 exacta, licencia MIT, sin telemetría, verificado con `npm view`). API con `options` y `onValueChange`; el valor vacío se mapea a un centinela porque Radix no admite `value=""`. Menú en modo `popper` anclado debajo del campo y con el ancho del campo. Ícono `ChevronDown` de lucide.
- CSP sin `'unsafe-inline'`: Radix Select inyecta dos `<style>` en línea. `style-src` los admite por hash sha256 (`public/_headers`): (1) ocultar la barra del menú, derivable del código de Radix y verificado por `src/csp.test.ts`; (2) el bloqueo de scroll de react-remove-scroll con compensación de barra 0px, tomado del contenido observado en Chrome. Límite conocido: con barras de desplazamiento clásicas (compensación > 0px) el hash (2) no coincide y el navegador lo bloquea; solo se pierde el bloqueo de scroll de fondo y queda un aviso en consola. Al actualizar Radix, recalcular los hashes.
- `input[type=date]`: mismo estilo que el resto de inputs más reglas en `index.css` para alinear el texto y el ícono del calendario nativo. Sin librería de calendario.
