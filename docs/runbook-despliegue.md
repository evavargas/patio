# Runbook de despliegue

Para la persona responsable. Nada de esto se ejecutó: el repo quedó listo y cada paso lo corrés vos. Contexto: `docs/context/10-infraestructura-y-despliegue.md`, `04-base-de-datos.md` (respaldo) y `11-seguridad-y-privacidad.md`.

Convenciones: `<...>` es un valor tuyo. Los secretos se generan en tu máquina y se guardan en un gestor de contraseñas. Nunca van al repo, a un chat ni a un log. "A verificar" marca lo que no se pudo confirmar.

## Límites verificados (fuente y fecha)

Consultados el 2026-11-18 en la documentación oficial.

| Servicio | Dato | Fuente |
| --- | --- | --- |
| Cloudflare Pages (plan gratuito) | 500 compilaciones por mes, 20.000 archivos por sitio, 25 MiB por archivo, 100 reglas en `_headers`, 2.100 en `_redirects`, 100 proyectos por cuenta, compilación con tope de 20 min | developers.cloudflare.com/pages/platform/limits |
| Cloudflare Pages | Imagen de compilación por defecto: Node 22.23.4 y pnpm 10.11.1. Se cambian con `NODE_VERSION` y `PNPM_VERSION` | developers.cloudflare.com/pages/configuration/build-image |
| Cloud Run (facturación por pedidos) | Gratis por mes: 180.000 vCPU-s, 360.000 GiB-s, 2 millones de pedidos. Es un descuento por gasto calculado a precios de Tier 1, compartido por cuenta de facturación | cloud.google.com/run/pricing |
| Cloud Run | `southamerica-east1` (São Paulo) es Tier 2, `us-central1` es Tier 1. Si el descuento alcanza igual en São Paulo: a verificar | cloud.google.com/run/pricing |
| Atlas Free (M0) | 500 conexiones, 100 operaciones por segundo, pausa tras 30 días sin conexiones | mongodb.com/docs/atlas/reference/free-shared-limitations |
| GitHub Actions | Artefactos y registros se conservan 90 días por defecto; se ajusta de 1 a 400 días en repos privados | docs.github.com (about-artifact-log-retention) |
| GitHub Actions | Los flujos programados se desactivan tras 60 días sin actividad en repos PÚBLICOS. En repos privados: a verificar | docs.github.com (events-that-trigger-workflows) |

A verificar, sin fuente todavía: cuota gratuita de Actions y de almacenamiento de artefactos del plan de tu cuenta; almacenamiento gratuito de Artifact Registry; límite diario de envíos de Gmail SMTP; que `mongodump` funcione contra M0 con la cuenta de solo lectura (el simulacro lo confirma); versión de MongoDB que ofrece M0 hoy (en local usamos 8.0.34).

## Decisiones propuestas (confirmalas antes de seguir)

1. Región de Cloud Run: `us-central1` (Tier 1, cuota gratuita completa). Cuesta algo de latencia hacia Uruguay (sin medir). São Paulo queda como alternativa si la latencia molesta, a cambio de gastar la cuota más rápido.
2. Secretos de la API: variables de entorno cargadas desde un archivo YAML fuera del repo. Mejora posible: Secret Manager (a verificar su cuota gratuita).
3. Respaldo en artefactos de GitHub con retención de 30 días. Los "últimos 30" salen por vencimiento. Riesgo: si el volcado cifrado pesa mucho, 30 copias pueden pasar la cuota de almacenamiento de tu plan (a verificar). Alternativas: Cloudflare R2 o Google Cloud Storage.
4. Atlas abierto a `0.0.0.0/0`. Cloud Run no tiene IP de salida fija. Fijarla exige conector VPC más Cloud NAT con IP reservada, que tiene costo. Riesgo aceptado: cualquiera que llegue al puerto puede intentar autenticarse. Se mitiga con una contraseña de base larga y aleatoria, cuentas de base con permisos mínimos y TLS (obligatorio en Atlas). Revisar si el proyecto deja de ser gratuito.

## 1. Preparar nombres y herramientas

1. Elegí el nombre de los dos proyectos de Pages, por ejemplo `patio-game` y `patio-panel`. Sus URLs serán `https://patio-game.pages.dev` y `https://patio-panel.pages.dev` si los nombres están libres. Las necesitás antes de desplegar la API (CORS).
2. Instalá y autenticá `gcloud` y `gh`. Docker local ya está.
3. Creá una carpeta FUERA del repo, por ejemplo `~/patio-secrets`, con permisos `chmod 700`.

## 2. MongoDB Atlas M0

1. Creá la cuenta y un proyecto. Creá un cluster Free (M0). Región cercana a la de Cloud Run (Atlas Free ofrece pocas regiones, a verificar). Anotá la versión de MongoDB que muestra el cluster: a verificar contra la 8.0.34 de local.
2. En Database Access creá DOS cuentas de base con contraseña autogenerada larga (Atlas la genera; evitá caracteres que obliguen a escapar la URI):
   - `patio_api`: rol `readWrite` solo sobre la base `patio`.
   - `patio_backup`: rol `read` solo sobre la base `patio` (solo lectura, distinta de la de la API).
3. En Network Access agregá `0.0.0.0/0` (ver decisión 4). Poné un comentario con la fecha y el motivo.
4. En Connect copiá la cadena `mongodb+srv://...` y guardala dos veces en el gestor de contraseñas: una con `patio_api` (será `MONGODB_URI`) y otra con `patio_backup` (será `BACKUP_MONGODB_URI`). Base de datos: `patio` (será `MONGODB_DB`).
5. Recordatorio: M0 se pausa tras 30 días sin conexiones. El respaldo diario cuenta como conexión, pero verificalo y no lo des por hecho.

## 3. Generar secretos

En tu máquina, uno por vez. Deben ser distintos entre sí (la API rechaza arrancar si `JWT_SECRET` y `RECOVERY_HMAC_SECRET` coinciden o miden menos de 32 caracteres).

```
openssl rand -base64 48    # JWT_SECRET
openssl rand -base64 48    # RECOVERY_HMAC_SECRET
openssl rand -base64 48    # BACKUP_ENCRYPTION_KEY (respaldo)
```

Gmail SMTP (invitaciones de moderator): en la cuenta de Gmail que enviará, activá la verificación en dos pasos y creá una contraseña de aplicación. Será `SMTP_PASSWORD`. Cambiar `RECOVERY_HMAC_SECRET` después de abrir invalida todos los códigos de recuperación: guardalo en dos lugares.

## 4. Variables de la API

Creá `~/patio-secrets/api.env.yaml` (formato de `--env-vars-file`, fuera del repo):

```
NODE_ENV: production
MONGODB_URI: "<cadena de patio_api>"
MONGODB_DB: patio
JWT_SECRET: "<generado>"
RECOVERY_HMAC_SECRET: "<generado>"
PANEL_URL: "https://patio-panel.pages.dev"
CORS_ORIGINS: "https://patio-panel.pages.dev,https://patio-game.pages.dev"
TRUST_PROXY_HOPS: "1"
SMTP_USER: "<cuenta de Gmail>"
SMTP_PASSWORD: "<contraseña de aplicación>"
SMTP_FROM: "<misma cuenta>"
```

Notas:

- `CORS_ORIGINS` son orígenes exactos, sin barra final ni ruta. Falta el origen de Capacitor (con `androidScheme: "https"` sería `https://localhost`): agregalo cuando se confirme en un dispositivo (punto 8 de la lista previa).
- `TRUST_PROXY_HOPS`: el `1` es un punto de partida, a verificar. Un valor equivocado deja el límite de intentos por IP burlable (si es menor) o agrupando a todos en una sola IP (si es mayor). Se prueba en la sección 11, punto 6.
- Opcionales con valor por defecto: `PORT` (Cloud Run lo inyecta), `DEFAULT_TIME_ZONE` (`America/Montevideo`), `SMTP_HOST` (`smtp.gmail.com`), `SMTP_PORT` (465), `RATE_LIMIT_*`.
- En producción la API NO arranca sin `MONGODB_URI`, `MONGODB_DB`, secretos de 32 o más caracteres distintos entre sí, `PANEL_URL` y los tres `SMTP_*`. Probado (ver "Qué se probó").

## 5. Construir y desplegar la API en Cloud Run

Cada comando cambia recursos en la nube: confirmalos antes. Los nombres entre `<>` son tuyos.

1. Proyecto y facturación: creá un proyecto de Google Cloud con facturación activa (Cloud Run lo exige). `gcloud config set project <proyecto>`.
2. Activá las APIs: `gcloud services enable run.googleapis.com artifactregistry.googleapis.com`.
3. Repositorio de imágenes: `gcloud artifacts repositories create patio --repository-format=docker --location=us-central1`. Costo de almacenamiento: a verificar.
4. Autenticá Docker: `gcloud auth configure-docker us-central1-docker.pkg.dev`.
5. Construí para amd64 (Cloud Run no ejecuta arm64 y tu Mac probablemente sea arm64), desde la raíz del repo:

```
docker build --platform linux/amd64 -f apps/api/Dockerfile -t us-central1-docker.pkg.dev/<proyecto>/patio/api:<version> .
docker push us-central1-docker.pkg.dev/<proyecto>/patio/api:<version>
```

6. Desplegá:

```
gcloud run deploy patio-api \
  --image us-central1-docker.pkg.dev/<proyecto>/patio/api:<version> \
  --region us-central1 \
  --allow-unauthenticated \
  --min-instances 0 --max-instances 5 \
  --memory 512Mi --cpu 1 --timeout 30 \
  --env-vars-file ~/patio-secrets/api.env.yaml
```

   `--allow-unauthenticated` es necesario porque el juego y el panel llaman directo a la API; la autenticación es la de la aplicación. `--max-instances 5` y `512Mi` vienen del doc 10 (a ajustar y medir).
7. Anotá la URL que imprime (`https://patio-api-....run.app`). Será `VITE_API_URL`.
8. Cuotas y alertas (el presupuesto NO corta el gasto):
   1. Facturación, Presupuestos y alertas: creá un presupuesto bajo (por ejemplo el mínimo que acepte) con alertas al 50, 90 y 100 por ciento.
   2. Mantené `--max-instances` bajo: es el tope real de gasto de cómputo.
   3. En Cloud Monitoring creá una alerta de pedidos o de uso de CPU de `patio-api` cercana a la cuota gratuita (180.000 vCPU-s por mes).
   4. Revisá en IAM y administración, Cuotas, las de Cloud Run de tu proyecto.
9. Confirmá que el archivo `api.env.yaml` no está en ningún repo y borralo cuando termines si no lo vas a reutilizar.

## 6. Primer administrator contra producción

`create-admin` pide la configuración completa de producción (usa `loadConfig`). Desde la raíz del repo, en una terminal interactiva (la contraseña se pide sin eco, 15 a 128 caracteres):

```
export NODE_ENV=production MONGODB_DB=patio   # y el resto de las variables de la sección 4
export MONGODB_URI='<cadena de patio_api>' JWT_SECRET='...' RECOVERY_HMAC_SECRET='...'
export PANEL_URL='...' SMTP_USER='...' SMTP_PASSWORD='...' SMTP_FROM='...'
pnpm --filter @patio/api create-admin
```

Usá `export` con un espacio inicial o desactivá el historial de la terminal para que los secretos no queden guardados. No uses `PATIO_ADMIN_PASSWORD` en la línea de comandos (queda en el historial). La cuenta queda con cambio de contraseña obligatorio al iniciar sesión. Cerrá la terminal al terminar.

No existe todavía el comando de carga inicial de reglas y palabras (doc 04). Hasta que exista, esas cargas se hacen desde el panel con la cuenta administrator.

## 7. Cloudflare Pages (juego y panel)

Para cada app, en Workers y Pages, Crear, Pages, Conectar a Git (repo privado de GitHub). Dos proyectos del mismo repo.

| Campo | Panel | Juego |
| --- | --- | --- |
| Nombre | `patio-panel` | `patio-game` |
| Directorio raíz | (vacío: raíz del repo) | (vacío) |
| Comando de compilación | `pnpm install --frozen-lockfile && pnpm --filter @patio/panel build` | `pnpm install --frozen-lockfile && pnpm --filter @patio/game build` |
| Directorio de salida | `apps/panel/dist` | `apps/game/dist` |

Variables de entorno (producción y vista previa):

| Variable | Valor | Para |
| --- | --- | --- |
| `NODE_VERSION` | `24.18.0` | ambos (el repo exige esa versión, la imagen trae otra) |
| `PNPM_VERSION` | `12.10.1` | ambos (a verificar que Pages acepte esa versión) |
| `VITE_API_URL` | URL de Cloud Run del paso 5.7, sin barra final | ambos |

Cómo se arma la CSP del panel: `apps/panel/public/_headers` trae el marcador `API_ORIGIN`. Al compilar, `apps/panel/vite.config.ts` lo reemplaza por el origen de `VITE_API_URL`. En Pages (`CF_PAGES=1`) la compilación FALLA si `VITE_API_URL` falta o no es una URL, para no publicar un panel con la API bloqueada. Compilar en local sin `VITE_API_URL` solo avisa.

El juego tiene `_headers` sin CSP todavía: falta medir qué necesita three.js y Rapier antes de fijarla. Ambos llevan `_redirects` con la regla de aplicación de una página (`/* /index.html 200`); Pages ya aplica ese comportamiento si no hay `404.html`, la regla lo deja explícito.

Para cuidar las 500 compilaciones por mes, configurá "Build watch paths" en cada proyecto (panel: `apps/panel/*`, `packages/*`, `pnpm-lock.yaml`; juego: `apps/game/*`, `packages/*`, `pnpm-lock.yaml`).

Sin dominio propio: las URLs son `pages.dev` y `run.app`, que no comparten cookies. Por eso la autenticación usa tokens. Si más adelante hay dominio, hay que revisar CORS, `PANEL_URL` y la CSP.

## 8. CORS (cierre del ciclo)

1. Si las URLs reales de Pages difieren de las supuestas, actualizá `PANEL_URL` y `CORS_ORIGINS` en `api.env.yaml` y redesplegá con `gcloud run services update patio-api --region us-central1 --env-vars-file ~/patio-secrets/api.env.yaml`.
2. Recompilá los dos proyectos de Pages si cambiaste `VITE_API_URL`.

## 9. Respaldo diario

El flujo `.github/workflows/backup.yml` ya está en el repo. Falta activarlo.

1. En el repo de GitHub, Settings, Secrets and variables, Actions: creá `BACKUP_MONGODB_URI` (cuenta `patio_backup`, con `/patio` en la ruta de la URI o el nombre de base según tu cadena) y `BACKUP_ENCRYPTION_KEY`. Con CLI: `gh secret set BACKUP_MONGODB_URI` y `gh secret set BACKUP_ENCRYPTION_KEY` (pegás el valor al pedirlo, no lo pasés por la línea de comandos).
2. Hacé `push` de los flujos (con tu aprobación) y lanzá una corrida manual: `gh workflow run backup.yml`, o desde la pestaña Actions.
3. Confirmá que sale un artefacto `patio-backup-<id>` con extensión `.archive.gz.gpg` y que su retención es de 30 días.
4. Las fallas llegan por correo a la persona que editó por última vez el cron del flujo (comportamiento a verificar). Confirmá que tus notificaciones de Actions están activas.
5. El flujo cron corre a las 03:17 de Montevideo (06:17 UTC). Si el repo es privado, el apagado por inactividad de 60 días está documentado solo para repos públicos (a verificar para privados).

## 10. Simulacro de restauración (obligatorio antes de abrir)

Usá el skill `backup-restore-drill`. Resumen con comandos (en tu máquina, base distinta, NUNCA sobre producción):

1. Descargá el artefacto más reciente (`gh run download <id>`).
2. Descifrá: `gpg --batch --pinentry-mode loopback --passphrase "<clave>" --decrypt patio-AAAAMMDD.archive.gz.gpg > restore.archive.gz` (pedí la clave en una terminal limpia; no queda en el repo).
3. Restaurá en Mongo local: `pnpm db:up`, luego `docker run --rm -i mongo:8.0.38 mongorestore --host host.docker.internal --archive --gzip --nsFrom 'patio.*' --nsTo 'patio_drill.*' < restore.archive.gz`.
4. Verificá conteos por colección, índices únicos y TTL recreados, y consultas clave (jugador por `tokenHash`, set por `{date, groupId}`, resultado por `eventId`). Medí el tiempo.
5. Borrá `patio_drill`, el archivo descifrado y registrá fecha y resultado en `docs/memory/decisions.md`.

## 11. Verificación posterior al despliegue

1. `curl -i https://<api>/v1/healthz` responde 200 con `{"status":"ok"}`.
2. Preflight desde el panel: `curl -i -X OPTIONS https://<api>/v1/panel/session -H "Origin: https://patio-panel.pages.dev" -H "Access-Control-Request-Method: POST"` (ajustá la ruta a una real) devuelve el origen permitido. Con otro origen NO lo devuelve.
3. Cabeceras del panel: `curl -I https://patio-panel.pages.dev/` muestra `Content-Security-Policy` con `connect-src 'self' https://<api>` y sin `API_ORIGIN`.
4. En el navegador, panel: iniciar sesión con el administrator, cambiar contraseña, abrir cada vista, y mirar la consola sin errores de CSP. La CSP usa `style-src 'self'`: si algún componente usa estilos en línea habrá bloqueos (a verificar en navegador).
5. Juego: registrar un jugador y cargar el set del día.
6. `TRUST_PROXY_HOPS`: hacé 11 intentos de login fallidos desde una IP, cada uno con una cabecera `X-Forwarded-For` inventada distinta. Si el intento 11 devuelve 429, el valor es correcto. Si no, el valor es bajo (la cabecera falsa manda). Si ya el primer intento afecta a todos los clientes, es alto. Ajustá y repetí.
7. Logs: en Cloud Run, Registros: confirmá que no aparecen URIs ni secretos.
8. Cold start: medí la primera respuesta tras 15 minutos sin tráfico (sin medir).

## 12. Lista previa a abrir a jugadores (doc 10)

| Punto | Estado |
| --- | --- |
| 1. Restauración de respaldo probada con `mongorestore` | Pendiente (sección 10) |
| 2. Lista de palabras prohibidas cargada | Pendiente |
| 3. Valores reales de dificultades, niveles y reglas | Pendiente |
| 4. Términos y política de privacidad redactados | Pendiente |
| 5. Cuotas y alertas fijadas en Cloud Run | Pendiente (paso 5.8) |
| 6. Prueba de carga con 50 y 500 jugadores | Pendiente. Ojo con las 100 ops/s de Atlas M0 |
| 7. Prueba de rendimiento 3D en dispositivos reales | Pendiente |
| 8. Origen real de Capacitor confirmado contra CORS en un dispositivo | Pendiente |

## Reversión

- API: `gcloud run services update-traffic patio-api --region us-central1 --to-revisions <revision-anterior>=100`. Las revisiones se listan con `gcloud run revisions list --service patio-api --region us-central1`. Los cambios de `/v1` son solo aditivos, así que una revisión anterior sigue siendo compatible con los datos.
- Estáticos: en Pages, Deployments, "Rollback to this deployment" sobre el despliegue anterior.
- Variables: guardá la versión anterior de `api.env.yaml` antes de cambiarla.
- Respaldo: deshabilitar el flujo desde la pestaña Actions. Los secretos se borran desde Settings.
- Apagado total: `gcloud run services delete patio-api --region us-central1`, borrar los proyectos de Pages, y en Atlas bajar o eliminar el cluster. Hacé un respaldo antes.

## Qué se probó y qué no (al 2026-11-18)

Probado en local: la imagen construye con `docker build`; sin variables de producción el contenedor sale con código 1 nombrando las variables que faltan (sin imprimir valores); con variables de prueba arranca contra el Mongo local y responde 200 en `/v1/healthz`; corre con la cuenta `node` (no root); el seed dentro de la imagen de producción se niega a correr; la compilación del panel reemplaza `API_ORIGIN` y falla con `CF_PAGES=1` sin `VITE_API_URL`.

No probado: `gcloud`, Artifact Registry, Cloud Run, Atlas, Pages, CORS real, `TRUST_PROXY_HOPS` real, los flujos de GitHub Actions (nunca corrieron), el cifrado con `gpg` del respaldo (no hay `gpg` en esta máquina; en `ubuntu-latest` debería estar, a verificar), `mongodump` contra M0, la CSP en un navegador y la compilación `linux/amd64` de la imagen.
