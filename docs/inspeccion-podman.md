# Inspección de los contenedores Podman — paso a paso

Guía para verificar que cada contenedor Podman está corriendo y sirviendo su microfrontend correcto, y para rastrear en vivo qué microfrontend atiende cada petición.

Los bloques de **Resultado** son salidas reales capturadas el 27/07/2026 sobre el despliegue de `compose.yaml` (shell + mf-cuentas + mf-gestion).

---

## Paso 1 — Listar los contenedores y sus puertos

```bash
podman ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}"
```

**Resultado:**

```
NAMES                            IMAGE                                                   STATUS       PORTS
soluciones-oficina-mf-cuentas-1  docker.io/library/soluciones-oficina-mf-cuentas:latest  Up 43 hours  0.0.0.0:4201->80/tcp
soluciones-oficina-mf-gestion-1  docker.io/library/soluciones-oficina-mf-gestion:latest  Up 43 hours  0.0.0.0:4202->80/tcp
soluciones-oficina-shell-1       docker.io/library/soluciones-oficina-shell:latest       Up 43 hours  0.0.0.0:4200->80/tcp
```

**Qué verificar:** los 3 contenedores en estado `Up`, cada uno con su puerto host correcto:

| Contenedor | Microfrontend | Puerto host |
|---|---|---|
| `soluciones-oficina-shell-1` | shell (host) | 4200 |
| `soluciones-oficina-mf-cuentas-1` | Productos de Ahorro | 4201 |
| `soluciones-oficina-mf-gestion-1` | Gestión de Oficinas | 4202 |

---

## Paso 2 — Verificar que cada uno responde su microfrontend

El shell debe responder su `index.html`; cada remoto debe entregar su `remoteEntry.mjs` (el archivo que el shell descarga para montar el microfrontend vía Module Federation).

```bash
curl -I http://localhost:4200                    # shell
curl -I http://localhost:4201/remoteEntry.mjs    # mf-cuentas
curl -I http://localhost:4202/remoteEntry.mjs    # mf-gestion
```

**Resultado:**

```
=== shell (4200) ===
HTTP/1.1 200 OK
Server: nginx/1.27.5

=== mf-cuentas (4201) ===
HTTP/1.1 200 OK
Server: nginx/1.27.5
Content-Type: application/javascript

=== mf-gestion (4202) ===
HTTP/1.1 200 OK
Server: nginx/1.27.5
Content-Type: application/javascript
```

**Qué verificar:**

- Los tres responden `200 OK`.
- Los `remoteEntry.mjs` llegan con `Content-Type: application/javascript`. Esto es crítico: son módulos ES y el navegador los rechaza si el MIME type es incorrecto (lo garantiza la regla `location ~ \.mjs$` de `podman/nginx.conf`).

---

## Paso 3 — Ver los archivos que sirve cada contenedor

Cada contenedor debe contener el build de producción de **su** app (copiado desde `dist/apps/<app>` por el Dockerfile).

```bash
podman exec soluciones-oficina-shell-1 ls /usr/share/nginx/html
podman exec soluciones-oficina-mf-cuentas-1 ls /usr/share/nginx/html
podman exec soluciones-oficina-mf-gestion-1 ls /usr/share/nginx/html
```

**Resultado (extracto):**

```
=== soluciones-oficina-shell-1 ===
177.8f333801f5e75901.js
345.4890d4fc1282d6c3.js
488.a859a095bcc12223.js
...

=== soluciones-oficina-mf-cuentas-1 ===
177.5836a4151d92c17e.js
345.ffa4ca052be87025.js
417.caf00dc5257af9d4.js
...

=== soluciones-oficina-mf-gestion-1 ===
142.edb569550574da9b.js
177.fc890a82547fc650.js
345.dd1b773406956425.js
...
```

**Qué verificar:** los hashes de los bundles son **distintos** en cada contenedor — cada uno tiene su propio build, no una copia del mismo. Para explorar más a fondo se puede abrir una sesión interactiva:

```bash
podman exec -it soluciones-oficina-mf-cuentas-1 sh
```

---

## Paso 4 — Rastrear en vivo qué microfrontend atiende cada petición

### Opción A: todos a la vez (recomendada)

```bash
cd soluciones-oficina
podman compose logs -f
```

Mezcla los logs de los 3 contenedores, con cada línea prefijada por el servicio (`shell-1 |`, `mf-cuentas-1 |`, `mf-gestion-1 |`). Navegando por la app se ve en tiempo real qué contenedor atiende cada request.

### Opción B: un microfrontend específico

```bash
podman logs -f soluciones-oficina-mf-cuentas-1
```

**Resultado (tras navegar/consultar la app):**

```
=== shell ===
10.89.0.4 - - [27/Jul/2026:13:53:43 +0000] "GET / HTTP/1.1" 200 1410 "-" "curl/8.7.1" "-"

=== mf-cuentas ===
10.89.0.3 - - [27/Jul/2026:13:53:43 +0000] "GET /remoteEntry.mjs HTTP/1.1" 200 201832 "-" "curl/8.7.1" "-"

=== mf-gestion ===
10.89.0.2 - - [27/Jul/2026:13:53:43 +0000] "GET /remoteEntry.mjs HTTP/1.1" 200 199482 "-" "curl/8.7.1" "-"
```

**Cómo leer cada línea:** IP de origen, fecha, `"GET /remoteEntry.mjs" 200 201832` = método, ruta, código HTTP y bytes enviados. Un `404` o `403` aquí identifica de inmediato cuál remoto está fallando.

### Opción C: desde el navegador

1. Abrir http://localhost:4200 y pulsar F12 → pestaña **Network**.
2. Navegar a "Productos de Ahorro" o "Gestión de Oficinas".
3. Mirar la columna **Domain** (o filtrar por `remoteEntry`):
   - `localhost:4200` → lo sirvió el shell (index, bundle principal).
   - `localhost:4201` → lo sirvió el contenedor de mf-cuentas.
   - `localhost:4202` → lo sirvió el contenedor de mf-gestion.

Esta es la forma más clara de ver la federación en acción: el HTML y los chunks iniciales llegan del shell, y solo al entrar a un módulo aparecen las descargas desde el puerto del remoto correspondiente (lazy loading real por microfrontend).

---

## Paso 5 — Recursos y configuración de red

### Consumo de CPU/memoria por microfrontend

```bash
podman stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}"
```

**Resultado:**

```
NAME                             CPU %       MEM USAGE / LIMIT
soluciones-oficina-mf-gestion-1  0.00%       9.159MB / 2.035GB
soluciones-oficina-mf-cuentas-1  0.00%       10.36MB / 2.035GB
soluciones-oficina-shell-1       0.00%       5.235MB / 2.035GB
```

Cada Nginx consume ~5–10 MB: el costo de contenerizar cada microfrontend por separado es mínimo.

### Mapeo de puertos y red compartida

```bash
podman port soluciones-oficina-shell-1
podman network ls
```

**Resultado:**

```
80/tcp -> 0.0.0.0:4200

b4ddd03437f5  soluciones-oficina_soluciones-oficina  bridge
```

Los 3 contenedores comparten la red bridge `soluciones-oficina_soluciones-oficina` definida en `compose.yaml`. Para el detalle completo de un contenedor (variables, montajes, imagen, IP interna):

```bash
podman inspect soluciones-oficina-shell-1
podman network inspect soluciones-oficina_soluciones-oficina
```

---

## Resumen de verificación

| # | Verificación | Comando clave | Estado (27/07/2026) |
|---|---|---|---|
| 1 | 3 contenedores `Up` con puertos 4200/4201/4202 | `podman ps` | OK |
| 2 | Shell responde 200 y remotos entregan `remoteEntry.mjs` como `application/javascript` | `curl -I` | OK |
| 3 | Cada contenedor tiene su propio build (hashes distintos) | `podman exec ... ls` | OK |
| 4 | Los logs muestran qué microfrontend atiende cada request | `podman compose logs -f` | OK |
| 5 | Consumo mínimo (~5–10 MB por contenedor) y red bridge compartida | `podman stats` / `podman network ls` | OK |

> **Nota:** los contenedores sirven el build del momento en que se construyeron las imágenes. Tras cambiar código, reconstruir con `podman compose up --build -d`.
