# Soluciones Oficina — PoC Microfrontends

PoC de una arquitectura de **microfrontends con Angular 18 y Module Federation**, orquestada en un monorepo **Nx**. Un shell (host) carga dinámicamente dos microfrontends remotos (`mf-cuentas` y `mf-gestion`), controla el acceso por grupos LDAP/AD y comparte librerías de dominio, datos y UI.

---

## Tabla de contenido

1. [Stack tecnológico](#stack-tecnológico)
2. [Arquitectura](#arquitectura)
3. [Estructura del repositorio](#estructura-del-repositorio)
4. [Librerías compartidas](#librerías-compartidas)
5. [Control de acceso por grupos](#control-de-acceso-por-grupos)
6. [Comunicación entre microfrontends](#comunicación-entre-microfrontends)
7. [Requisitos previos](#requisitos-previos)
8. [Instalación y desarrollo local](#instalación-y-desarrollo-local)
9. [Comandos útiles](#comandos-útiles)
10. [Guía de despliegue](#guía-de-despliegue)
11. [Cómo agregar un nuevo microfrontend](#cómo-agregar-un-nuevo-microfrontend)
12. [Convenciones del equipo](#convenciones-del-equipo)
13. [Troubleshooting](#troubleshooting)

---

## Stack tecnológico

| Herramienta | Versión | Rol |
|---|---|---|
| Angular | 22 | Framework de UI (standalone components + signals) |
| Nx | 23.1 | Monorepo, orquestación de builds y caché |
| Module Federation | `@nx/module-federation` 23.1 / `@module-federation/enhanced` 2.8 | Carga dinámica de microfrontends en runtime |
| Webpack | vía `@nx/angular:webpack-browser` | Bundler con configuración custom por app |
| Jest | 30 | Pruebas unitarias |
| ESLint 9 + Prettier | — | Linting y formato |
| TypeScript | ~6.0 | Requisito de Angular 22 |
| Node.js | 24 (imagen de build) | Runtime de tooling |
| Nginx | 1.27-alpine | Servidor estático en contenedores |
| Podman / Docker Compose | — | Contenerización y orquestación local |

## Arquitectura

```mermaid
graph TB
    subgraph Shell["shell (host) — :4200"]
        Router["Router + guards por grupo"]
        Home["HomeComponent (menú de módulos)"]
    end

    subgraph Remotes["Microfrontends remotos"]
        Cuentas["mf-cuentas — :4201<br/>expone ./Routes"]
        Gestion["mf-gestion — :4202<br/>expone ./Routes"]
    end

    subgraph Libs["Librerías compartidas (libs/)"]
        Core["@soluciones-oficina/core<br/>ChannelBus · SessionStore · SessionTimer · ErrorModalStore"]
        Data["@soluciones-oficina/data-access<br/>ApiService · interceptores · environments · mocks"]
        UI["@soluciones-oficina/ui<br/>so-button · so-modal-error · so-stepper · estilos"]
    end

    Router -- "loadChildren → remoteEntry.mjs" --> Cuentas
    Router -- "loadChildren → remoteEntry.mjs" --> Gestion
    Shell --> Libs
    Cuentas --> Libs
    Gestion --> Libs
```

### Cómo funciona

- **`shell`** es la aplicación host. Renderiza el layout, el menú de módulos habilitados según los grupos del usuario, y define las rutas top-level. Cuando el usuario navega a `/cuentas` o `/gestion`, el shell descarga en runtime el `remoteEntry.mjs` del microfrontend correspondiente y monta sus rutas con `loadChildren`.
- **`mf-cuentas`** y **`mf-gestion`** son remotos independientes: cada uno expone sus rutas vía Module Federation (`exposes: { './Routes': ... }`) y puede desarrollarse, construirse y desplegarse por separado.
- Las rutas remotas están tipadas en `tsconfig.base.json` (`mf-cuentas/Routes`, `mf-gestion/Routes`), por lo que el shell tiene autocompletado y type-checking sin acoplarse al build de los remotos.
- En **desarrollo**, Nx resuelve los remotos automáticamente con el dev-server de Module Federation. En **producción**, `apps/shell/webpack.prod.config.ts` fija las URLs de los remotos (hoy: `http://localhost:4201` y `http://localhost:4202`, los puertos publicados por `compose.yaml`).

## Estructura del repositorio

```
soluciones-oficina/
├── apps/
│   ├── shell/                      # Host: layout, menú, rutas top-level, guards
│   │   ├── module-federation.config.ts   # Declara los remotos: mf-cuentas, mf-gestion
│   │   ├── webpack.config.ts             # Config MF para desarrollo
│   │   ├── webpack.prod.config.ts        # URLs de remotos en producción
│   │   └── src/app/
│   │       ├── app.routes.ts             # Rutas + grupoGuard + SO_APP_ID por módulo
│   │       ├── guards/grupo.guard.ts     # Guard de acceso por grupo LDAP/AD
│   │       └── home/                     # Página de inicio (menú de módulos)
│   ├── mf-cuentas/                 # Remoto: Productos de Ahorro
│   │   ├── module-federation.config.ts   # exposes: './Routes'
│   │   └── src/app/remote-entry/         # Componente y rutas expuestas
│   └── mf-gestion/                 # Remoto: Gestión de Oficinas (misma estructura)
├── libs/
│   ├── core/                       # Lógica transversal (bus, sesión, errores)
│   ├── data-access/                # Acceso a datos (API, interceptores, mocks)
│   └── ui/                         # Design system (componentes so-*, estilos, imágenes)
├── podman/nginx.conf               # Config Nginx para los contenedores
├── Dockerfile                      # Build multi-stage parametrizado por APP
├── compose.yaml                    # Orquestación: shell + 2 remotos
├── nx.json                         # Configuración de Nx (caché, targets)
└── tsconfig.base.json              # Paths de las libs y de las rutas remotas
```

## Librerías compartidas

### `@soluciones-oficina/core` (`libs/core`)

| Módulo | Descripción |
|---|---|
| `ChannelBus` | Bus de eventos shell ↔ microfrontends basado en `CustomEvent` sobre `window`. Es la **única** vía de comunicación cruzada permitida (prohibido `window.parent` o globales). Valida que todo canal siga el patrón `so.<mf>.<evento>` y soporta suscripción con comodines (`so.cuentas.*`, `so.*.error`). |
| `SessionStore` | Estado de sesión con signals: usuario y grupos. El catálogo de módulos del menú lo inyecta el shell vía `SO_MODULOS` (orquestación, no shared kernel). |
| `SessionTimer` | Cuenta regresiva de sesión (duración real del banco: 1h17m, configurable para demo). Expone signals `remainingMs`, `expiringSoon` (≤5 min) y `expired`. |
| `ErrorModalStore` | Estado compartido para el modal de error global. |

### `@soluciones-oficina/data-access` (`libs/data-access`)

| Módulo | Descripción |
|---|---|
| `ApiService` | Cliente HTTP tipado con el contrato estándar `SoApiResponse<T>` (`{ codigo, mensaje, data }`). La URL base se inyecta con el token `SO_API_BASE_URL`. |
| `SO_APP_ID` | Token que identifica al microfrontend actual (`cuentas`, `gestion`, `shell`); el shell lo provee por ruta. |
| `codigo-response.interceptor` | Interceptor que evalúa el campo `codigo` de las respuestas (`0` = OK, `99` = error). |
| `environments/` | `environment.ts` (local, `apiBaseUrl: http://localhost:3000/api`) y `environment.cert.ts` (certificación). |
| `mocks/` | Eliminados de esta lib: los mocks de dominio viven en cada microfrontend (`apps/mf-*/src/app/mocks/`). |

### `@soluciones-oficina/ui` (`libs/ui`)

Design system compartido: componentes `so-button`, `so-modal-error`, `so-stepper`, hojas de estilo (`_tokens.css`, `estilosV2.css`) e imágenes. El shell incluye los estilos globalmente y publica las imágenes en `assets/imgs`.

## Control de acceso por grupos

El acceso a cada módulo se controla con grupos LDAP/AD:

- El catálogo `MODULOS_DISPONIBLES` vive en `apps/shell/src/app/config/modulos.ts` y se inyecta al `SessionStore` con el token `SO_MODULOS`. Cada módulo declara su grupo requerido: `cuentas` → `ASESOR_CUENTAS`, `gestion` → `GESTION`.
- El menú del shell solo muestra los módulos cuyos grupos posee el usuario (`modulosHabilitados`).
- Las rutas están protegidas con `grupoGuard('<GRUPO>')`: si el usuario no tiene el grupo, se le redirige a `/`.
- Para simular perfiles en la demo existe `SessionStore.loginMock(grupos)`.

## Comunicación entre microfrontends

Toda la comunicación cruzada pasa por el `ChannelBus`:

```typescript
import { ChannelBus } from '@soluciones-oficina/core';

// Publicar (el canal DEBE seguir el patrón so.<mf>.<evento>)
ChannelBus.publish('so.cuentas.solicitudCreada', { id: 123 });

// Suscribirse (canal exacto o con comodín). Devuelve función de desuscripción.
const unsubscribe = ChannelBus.subscribe('so.cuentas.*', (msg) => {
  console.log(msg.channel, msg.payload, msg.timestamp);
});
```

Reglas:

- Nombres de canal: `so.<mf>.<evento>` (ej. `so.gestion.error`). El bus lanza error si no cumple el patrón.
- Prohibido comunicarse vía `window.parent`, variables globales o `localStorage` compartido.

## Requisitos previos

| Herramienta | Versión mínima | Notas |
|---|---|---|
| Node.js | 24.x | Igual a la imagen de build de los contenedores (Angular 22 exige Node ^22.22 o ^24.15) |
| npm | 10.x | El lockfile es `package-lock.json` (usar `npm ci`) |
| Podman + podman-compose (o Docker + Docker Compose) | — | Solo para despliegue en contenedores |

> **Podman en macOS:** la máquina virtual por defecto tiene 2 GiB de RAM. Los builds de producción funcionan con esa memoria porque el Dockerfile usa `--parallel=1`, pero si se quita esa bandera pueden fallar por OOM (ver [Troubleshooting](#troubleshooting)).

## Instalación y desarrollo local

```bash
# 1. Clonar e instalar dependencias
git clone https://github.com/lordmkichavi-andes/PoC-microfront.git
cd PoC-microfront
npm ci

# 2. Levantar el shell (arranca también los dev-servers de los remotos)
npx nx serve shell
```

| App | URL local | Rol |
|---|---|---|
| shell | http://localhost:4200 | Host |
| mf-cuentas | http://localhost:4201 | Remoto — Productos de Ahorro |
| mf-gestion | http://localhost:4202 | Remoto — Gestión de Oficinas |

También se puede servir un remoto de forma aislada para desarrollarlo sin el shell:

```bash
npx nx serve mf-cuentas   # http://localhost:4201
```

Para recompilar en caliente solo algunos remotos mientras el resto se sirve estático, Nx usa la variable `NX_MF_DEV_REMOTES`:

```bash
NX_MF_DEV_REMOTES=mf-cuentas npx nx serve shell
```

## Comandos útiles

```bash
# Pruebas unitarias
npx nx test shell                 # una app/lib
npx nx run-many -t test           # todo el workspace
npx nx run-many -t test -c ci     # modo CI con cobertura

# Lint
npx nx run-many -t lint

# Build de producción
npx nx build shell --configuration=production
npx nx run-many -t build -c production

# Visualizar el grafo de dependencias del monorepo
npx nx graph

# Ejecutar solo lo afectado por los cambios (ideal para CI)
npx nx affected -t lint test build
```

Los artefactos de build quedan en `dist/apps/<app>/`. Nx cachea builds, tests y lint; para invalidar la caché: `npx nx reset`.

## Guía de despliegue

### Opción A — Contenedores con Compose (recomendada)

Cada app se construye y despliega como un contenedor Nginx independiente. El `Dockerfile` es multi-stage y se parametriza con el build-arg `APP`:

1. **Stage `builder`** (node:24-alpine): `npm ci` + `npx nx build ${APP} --configuration=production --parallel=1`.
2. **Stage `runtime`** (nginx:1.27-alpine): copia `dist/apps/${APP}` y la config de `podman/nginx.conf`.

```bash
# Construir y levantar los 3 servicios
podman compose up --build -d      # o: docker compose up --build -d

# Ver estado y logs
podman compose ps
podman compose logs -f shell

# Detener
podman compose down
```

| Servicio | Puerto host | Depende de |
|---|---|---|
| shell | 4200 → 80 | mf-cuentas, mf-gestion |
| mf-cuentas | 4201 → 80 | — |
| mf-gestion | 4202 → 80 | — |

Verificación post-despliegue:

```bash
curl -I http://localhost:4200                     # shell responde 200
curl -I http://localhost:4201/remoteEntry.mjs     # remoto expone su entry
curl -I http://localhost:4202/remoteEntry.mjs
```

Luego abrir http://localhost:4200 y navegar a los módulos "Productos de Ahorro" y "Gestión de Oficinas".

Detalles importantes de la configuración de Nginx (`podman/nginx.conf`):

- Sirve los `*.mjs` con `Content-Type: application/javascript` (los `remoteEntry.mjs` de Module Federation son módulos ES y fallan si el MIME type es incorrecto).
- Envía `Access-Control-Allow-Origin: *` porque el shell (puerto 4200) descarga los `remoteEntry.mjs` de orígenes distintos (4201/4202).
- `try_files ... /index.html` habilita el enrutamiento SPA con deep-links.

### Opción B — Build manual + servidor estático propio

Si el despliegue se hace sobre infraestructura existente (S3/CDN, Nginx corporativo, etc.):

```bash
npm ci
npx nx run-many -t build -c production
```

Publicar cada carpeta `dist/apps/<app>/` como sitio estático independiente y garantizar en el servidor las tres mismas condiciones de la Opción A: MIME type correcto para `.mjs`, CORS desde el origen del shell hacia los remotos, y fallback SPA a `index.html`.

### Cambiar las URLs de los remotos por ambiente

Las URLs que el shell usa en producción están fijas en `apps/shell/webpack.prod.config.ts`:

```12:17:apps/shell/webpack.prod.config.ts
    // Ports published by compose.yaml for each remote's Podman container.
    remotes: [
      ['mf-cuentas', 'http://localhost:4201'],
      ['mf-gestion', 'http://localhost:4202'],
    ],
```

Para desplegar en certificación/producción hay que apuntar esas entradas al dominio real de cada remoto (ej. `https://mf-cuentas.<dominio>`) y reconstruir el shell. Los remotos no necesitan reconstruirse cuando solo cambia su URL de publicación.

### Inspección y rastreo de los contenedores

Guía rápida para verificar que cada contenedor Podman sirve su microfrontend y rastrear qué microfrontend atiende cada petición. El paso a paso completo, con las salidas reales de cada comando, está en [`docs/inspeccion-podman.md`](docs/inspeccion-podman.md).

**1. Listar contenedores y puertos**

```bash
podman ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
```

Deben aparecer los 3 en estado `Up`: `soluciones-oficina-shell-1` (4200), `soluciones-oficina-mf-cuentas-1` (4201) y `soluciones-oficina-mf-gestion-1` (4202).

**2. Verificar que cada uno responde su microfrontend**

```bash
curl -I http://localhost:4200                    # shell → 200 OK
curl -I http://localhost:4201/remoteEntry.mjs    # mf-cuentas → 200 + application/javascript
curl -I http://localhost:4202/remoteEntry.mjs    # mf-gestion → 200 + application/javascript
```

Los `remoteEntry.mjs` son la prueba clave: es el archivo que el shell descarga de cada remoto, y debe llegar con `Content-Type: application/javascript`.

**3. Ver los archivos que sirve cada contenedor**

```bash
podman exec soluciones-oficina-mf-cuentas-1 ls /usr/share/nginx/html
# sesión interactiva: podman exec -it <contenedor> sh
```

Cada contenedor debe tener su propio build (los hashes de los bundles son distintos entre contenedores).

**4. Rastrear en vivo qué microfrontend atiende cada petición**

```bash
# Todos a la vez, cada línea prefijada con el servicio que la atendió
podman compose logs -f

# Un microfrontend específico
podman logs -f soluciones-oficina-mf-cuentas-1
```

Cada línea es formato de acceso Nginx: `"GET /remoteEntry.mjs" 200 201832` = método, ruta, código HTTP y bytes. Un `404`/`403` identifica de inmediato el remoto que falla.

También se puede rastrear desde el navegador: F12 → pestaña **Network** en http://localhost:4200; la columna **Domain** muestra qué origen sirvió cada archivo (`:4200` shell, `:4201` mf-cuentas, `:4202` mf-gestion). Al entrar a un módulo se ve el lazy loading real: primero los chunks del shell y luego el `remoteEntry.mjs` y chunks del remoto correspondiente.

**5. Recursos y red**

```bash
podman stats --no-stream    # CPU/memoria (~5-10 MB por Nginx)
podman port soluciones-oficina-shell-1
podman network inspect soluciones-oficina_soluciones-oficina
```

### Personalización de cada contenedor (memoria, CPU, volumetría)

Toda la personalización se hace **por servicio** en `compose.yaml`, así que cada microfrontend puede tener límites y configuración distintos según su carga.

#### Memoria y CPU

```yaml
services:
  mf-cuentas:
    build: ...
    ports:
      - "4201:80"
    mem_limit: 256m          # tope duro de RAM
    mem_reservation: 64m     # reserva mínima garantizada
    cpus: 0.5                # medio núcleo máximo
    restart: unless-stopped  # se reinicia solo si falla
```

Referencia de dimensionamiento: cada contenedor es un Nginx sirviendo estáticos y consume ~5–10 MB en reposo, por lo que 128–256 MB por contenedor es holgado. Se puede asignar más al microfrontend de mayor tráfico y menos al resto.

> **macOS:** los contenedores viven dentro de la VM de Podman, que impone el techo global de memoria (2 GiB por defecto, visible como `LIMIT` en `podman stats`). Los límites por contenedor reparten esa memoria; para ampliar el techo:
>
> ```bash
> podman machine stop
> podman machine set --memory 4096 --cpus 4
> podman machine start
> ```

#### Volumetría (capacidad de tráfico)

La capacidad de peticiones se ajusta en `podman/nginx.conf`. Para más tráfico, agregar compresión y caché de estáticos:

```nginx
# Compresión (reduce ~70% el peso de los bundles JS)
gzip on;
gzip_types application/javascript text/css application/json;

# Los bundles tienen hash en el nombre: se pueden cachear "para siempre"
location ~* \.(js|mjs|css|png|svg|woff2)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

Para configs distintas por microfrontend (ej. caché más agresiva en el módulo más visitado), crear `podman/nginx-<app>.conf` y copiar una u otra en el Dockerfile según el build-arg `APP`.

Si un contenedor se queda corto, se escala horizontalmente con `podman compose up -d --scale mf-cuentas=3`, aunque eso requiere un balanceador delante (en producción real lo resuelve Kubernetes/OpenShift, no compose).

#### Healthchecks y arranque ordenado

```yaml
  mf-cuentas:
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://localhost/remoteEntry.mjs"]
      interval: 30s
      timeout: 3s
      retries: 3
```

Con healthchecks, el `depends_on` del shell puede esperar a que los remotos estén realmente listos y no solo arrancados:

```yaml
  shell:
    depends_on:
      mf-cuentas:
        condition: service_healthy
      mf-gestion:
        condition: service_healthy
```

#### Volúmenes (montajes de disco)

Para estáticos normalmente no se necesitan (el build va dentro de la imagen), pero son útiles en dos casos:

```yaml
    volumes:
      # Cambiar la config de Nginx sin reconstruir la imagen
      - ./podman/nginx.conf:/etc/nginx/conf.d/default.conf:ro
      # Persistir los logs de acceso fuera del contenedor
      - ./logs/mf-cuentas:/var/log/nginx
```

#### Verificar que los límites quedaron aplicados

```bash
podman inspect soluciones-oficina-mf-cuentas-1 --format '{{.HostConfig.Memory}} {{.HostConfig.NanoCpus}}'
podman stats --no-stream    # el LIMIT ahora muestra el tope del contenedor, no el de la VM
```

> **Importante:** los cambios de `compose.yaml` requieren recrear los contenedores (`podman compose up -d`); los de `nginx.conf` o `Dockerfile` requieren reconstruir las imágenes (`podman compose up --build -d`).

### Checklist de despliegue

- [ ] `npx nx affected -t lint test build` en verde.
- [ ] URLs de remotos en `webpack.prod.config.ts` apuntando al ambiente correcto.
- [ ] `apiBaseUrl` del environment correcto en `libs/data-access/src/lib/environments/`.
- [ ] Los tres `remoteEntry.mjs` accesibles desde el origen del shell (CORS + MIME type).
- [ ] Navegación verificada: home, `/cuentas`, `/gestion` y deep-links con recarga.

## Cómo agregar un nuevo microfrontend

1. Generar el remoto conectado al shell:

```bash
npx nx g @nx/angular:remote apps/mf-nuevo --host=shell --standalone
```

2. Registrar la ruta en `apps/shell/src/app/app.routes.ts` con su guard y su `SO_APP_ID`:

```typescript
{
  path: 'nuevo',
  canActivate: [grupoGuard('GRUPO_NUEVO')],
  providers: [{ provide: SO_APP_ID, useValue: 'nuevo' }],
  loadChildren: () => import('mf-nuevo/Routes').then((m) => m.remoteRoutes),
},
```

3. Agregar el módulo a `MODULOS_DISPONIBLES` en `apps/shell/src/app/config/modulos.ts` (id, label, ruta y grupo requerido) para que aparezca en el menú del shell.
4. Agregar la URL del remoto en `apps/shell/webpack.prod.config.ts` y el servicio en `compose.yaml` (nuevo puerto host).
5. Usar las libs compartidas (`core`, `data-access`, `ui`) solo para concerns transversales; la lógica/mocks de dominio van dentro del microfrontend (`apps/mf-nuevo/...`). Comunicar eventos solo por `ChannelBus` con canales `so.nuevo.<evento>`.
6. Etiquetar el nuevo proyecto con tags Nx (`type:app`, `scope:<nombre>`) para que `@nx/enforce-module-boundaries` impida acoplarlo a otro MF.

## Convenciones del equipo

- **Prefijo de componentes:** `so` (definido en los `project.json`).
- **Canales del bus:** siempre `so.<mf>.<evento>`; suscripciones con comodín permitidas (`so.*.error`).
- **Imports entre proyectos:** solo vía los alias `@soluciones-oficina/*`; nunca rutas relativas entre apps/libs. Respetar tags Nx (`scope:*`, `type:*`): un microfrontend no importa a otro.
- **Dominio vs transversal:** mocks y lógica de un solo MF viven en `apps/mf-*`; en `libs/` solo shared kernel (bus, sesión, API, UI).
- **Contrato de API:** toda respuesta sigue `SoApiResponse<T>` (`codigo` `'0'` = éxito, `'99'` = error), evaluada por el interceptor de `data-access`.
- **Formato:** Prettier (config en `.prettierrc`) + ESLint 9 flat config. Ejecutar `npx nx run-many -t lint` antes de abrir PR.
- **Tests:** Jest por proyecto (`npx nx test <proyecto>`); los targets tienen `passWithNoTests`, pero todo código nuevo de libs debería llevar spec.

## Troubleshooting

| Síntoma | Causa probable | Solución |
|---|---|---|
| El build del contenedor muere con OOM / exit 137 | El build del shell dispara en paralelo el de los remotos y la VM de Podman (2 GiB) se queda sin memoria | Mantener `--parallel=1` en el `RUN npx nx build` del Dockerfile, o subir la memoria: `podman machine set --memory 4096` |
| El shell carga pero `/cuentas` o `/gestion` fallan con error de módulo | El `remoteEntry.mjs` no es alcanzable, o el MIME type / CORS es incorrecto | Verificar `curl -I http://localhost:4201/remoteEntry.mjs`; revisar `podman/nginx.conf` y las URLs de `webpack.prod.config.ts` |
| 404 al recargar una ruta interna en el contenedor | Falta el fallback SPA | Confirmar `try_files $uri $uri/ /index.html` en la config de Nginx |
| Un módulo no aparece en el menú | El usuario no tiene el grupo requerido | Revisar `MODULOS_DISPONIBLES` en `apps/shell/src/app/config/modulos.ts` y los grupos del usuario en `SessionStore` (o usar `loginMock`) |
| Cambios que no se reflejan en builds locales | Caché de Nx | `npx nx reset` y reconstruir |
| Errores raros de dependencias | `node_modules` desincronizado con el lockfile | Borrar `node_modules` y ejecutar `npm ci` |
