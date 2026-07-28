# Despliegue Independiente con Podman

Guía paso a paso para desplegar cada microfrontend **de forma independiente** en un servidor Linux con Podman, sin depender de `compose.yaml`.

---

## Índice

1. [Arquitectura de despliegue](#1-arquitectura-de-despliegue)
2. [Prerrequisitos](#2-prerrequisitos)
3. [Build de imágenes](#3-build-de-imágenes)
4. [Push a un registry (opcional)](#4-push-a-un-registry-opcional)
5. [Red Podman](#5-red-podman)
6. [Desplegar los remotos (mf-cuentas, mf-gestion)](#6-desplegar-los-remotos)
7. [Desplegar el shell](#7-desplegar-el-shell)
8. [Despliegue en servidores separados](#8-despliegue-en-servidores-separados)
9. [Verificación](#9-verificación)
10. [Actualizar un solo microfrontend](#10-actualizar-un-solo-microfrontend)
11. [Integración con systemd](#11-integración-con-systemd)
12. [Resolución de problemas](#12-resolución-de-problemas)

---

## 1. Arquitectura de despliegue

Cada microfrontend vive en su propia imagen de contenedor y se despliega como un contenedor independiente. Se comunican a través de una **red Podman bridge** compartida.

```
┌─────────────────────────────────────────────────────────┐
│                   Servidor Linux                         │
│                                                          │
│  ┌──────────────┐   ┌──────────────┐   ┌──────────────┐│
│  │   shell       │   │  mf-cuentas  │   │  mf-gestion  ││
│  │   :4200 → 80  │   │  :4201 → 80  │   │  :4202 → 80  ││
│  │               │   │              │   │              ││
│  │ MF_CUENTAS_URL│   │              │   │              ││
│  │ MF_GESTION_URL│   │              │   │              ││
│  └──────┬────────┘   └──────┬───────┘   └──────┬───────┘│
│         └──────────────────┼──────────────────┘         │
│                            │                            │
│                    red: soluciones-oficina               │
└─────────────────────────────────────────────────────────┘
```

**Comunicación entre contenedores**: dentro de la red Podman, los contenedores se resuelven por nombre. El shell accede a `http://mf-cuentas:80/remoteEntry.json` (NO localhost).

**Puertos expuestos al host**: cada contenedor mapea su puerto 80 a un puerto único del host para que el navegador del usuario pueda acceder.

---

## 2. Prerrequisitos

En el servidor Linux:

```bash
# Podman instalado
podman --version

# Opcional: podman-compose (solo si mezclas con Compose)
pip3 install podman-compose

# Opcional: registry para distribuir imágenes
#   - Podman Registry (local):   podman run -d -p 5000:5000 --name registry registry:2
#   - Externo:                   Docker Hub, GitHub Container Registry, etc.
```

En tu máquina de desarrollo (donde tenés el código):

- Node.js ≥ 24
- Nx CLI (`npx nx`)
- Podman (para builds locales) o Docker (para builds cross-platform)

---

## 3. Build de imágenes

Cada imagen se construye desde el mismo `Dockerfile` pero con distinto `--build-arg APP` y un tag único.

```bash
# Desde la raíz del repositorio

# Build del shell
podman build \
  --build-arg APP=shell \
  -t soluciones-oficina/shell:latest \
  -t soluciones-oficina/shell:1.0.0 \
  .

# Build de mf-cuentas
podman build \
  --build-arg APP=mf-cuentas \
  -t soluciones-oficina/mf-cuentas:latest \
  -t soluciones-oficina/mf-cuentas:1.0.0 \
  .

# Build de mf-gestion
podman build \
  --build-arg APP=mf-gestion \
  -t soluciones-oficina/mf-gestion:latest \
  -t soluciones-oficina/mf-gestion:1.0.0 \
  .
```

> **Consejo**: etiquetá siempre con un número de versión (`1.0.0`) además de `latest`. Así podés hacer rollback si algo sale mal.

> **Rendimiento**: el flag `--parallel=1` en el Dockerfile evita Out-Of-Memory con 2 GiB de RAM. En un servidor Linux con más memoria podés sacarlo para acelerar el build.

### Build para arquitectura diferente

Si desarrollás en macOS/ARM y deployás en Linux AMD64:

```bash
podman build \
  --platform linux/amd64 \
  --build-arg APP=shell \
  -t soluciones-oficina/shell:latest \
  .
```

---

## 4. Push a un registry (opcional)

Si el servidor de producción es distinto a tu máquina de desarrollo, necesitás un registry intermedio.

### Registry local en el servidor

```bash
# En el servidor
podman run -d -p 5000:5000 --name registry registry:2
```

```bash
# Desde tu máquina de desarrollo
podman push soluciones-oficina/shell:latest <IP_SERVIDOR>:5000/soluciones-oficina/shell:latest
podman push soluciones-oficina/mf-cuentas:latest <IP_SERVIDOR>:5000/soluciones-oficina/mf-cuentas:latest
podman push soluciones-oficina/mf-gestion:latest <IP_SERVIDOR>:5000/soluciones-oficina/mf-gestion:latest
```

### Registry externo (Docker Hub, GHCR, etc.)

```bash
podman push soluciones-oficina/shell:latest docker.io/tu-usuario/soluciones-oficina-shell:latest
```

---

## 5. Red Podman

Creá una red para que los contenedores se descubran entre sí por nombre de contenedor:

```bash
# En el servidor
podman network create soluciones-oficina
```

Verificá que se creó:

```bash
podman network ls
podman network inspect soluciones-oficina
```

> Si los contenedores están en distintos servidores físicos no podés usar una red Podman bridge.
> En ese caso saltá al [§8 — Servidores separados](#8-despliegue-en-servidores-separados).

---

## 6. Desplegar los remotos

Los remotos (`mf-cuentas` y `mf-gestion`) **NO necesitan variables de entorno**. Se despliegan igual.

### mf-cuentas

```bash
podman run -d \
  --name mf-cuentas \
  --network soluciones-oficina \
  -p 4201:80 \
  soluciones-oficina/mf-cuentas:latest
```

### mf-gestion

```bash
podman run -d \
  --name mf-gestion \
  --network soluciones-oficina \
  -p 4202:80 \
  soluciones-oficina/mf-gestion:latest
```

**Verificación rápida**:

```bash
curl -I http://localhost:4201/remoteEntry.json
curl -I http://localhost:4202/remoteEntry.json
```

Ambos deben responder `HTTP/1.1 200 OK`.

---

## 7. Desplegar el shell

El shell necesita saber dónde están los remotos. El entrypoint script reemplaza las URLs del `federation.manifest.json` usando variables de entorno.

Dentro de la red Podman, los contenedores se resuelven por su `--name`:

```bash
podman run -d \
  --name shell \
  --network soluciones-oficina \
  -p 4200:80 \
  -e MF_CUENTAS_URL="http://mf-cuentas:80" \
  -e MF_GESTION_URL="http://mf-gestion:80" \
  soluciones-oficina/shell:latest
```

**Explicación**:

| Variable | Valor | Efecto |
|----------|-------|--------|
| `MF_CUENTAS_URL` | `http://mf-cuentas:80` | Reemplaza `http://localhost:4201` por la URL interna del contenedor `mf-cuentas` |
| `MF_GESTION_URL` | `http://mf-gestion:80` | Reemplaza `http://localhost:4202` por la URL interna del contenedor `mf-gestion` |

El entrypoint modifica el manifest **al arrancar el contenedor**:

```
Manifest original:
  mf-cuentas → http://localhost:4201/remoteEntry.json
  mf-gestion → http://localhost:4202/remoteEntry.json

Manifest modificado:
  mf-cuentas → http://mf-cuentas:80/remoteEntry.json
  mf-gestion → http://mf-gestion:80/remoteEntry.json
```

### Verificación post-despliegue

```bash
# El shell responde
curl -I http://localhost:4200

# El manifest se actualizó con las URLs correctas
curl http://localhost:4200/assets/federation.manifest.json
# → {"mf-cuentas":"http://mf-cuentas:80/remoteEntry.json","mf-gestion":"http://mf-gestion:80/remoteEntry.json"}
```

---

## 8. Despliegue en servidores separados

Si cada microfrontend vive en un servidor distinto, la red Podman bridge no funciona. En ese caso:

1. Cada servidor tiene su propio contenedor sin red compartida
2. El shell usa las IPs/dominios públicos de cada remoto
3. Los remotos deben permitir CORS desde el origen del shell

### En Servidor A — mf-cuentas (IP: 192.168.1.10)

```bash
podman run -d \
  --name mf-cuentas \
  -p 4201:80 \
  soluciones-oficina/mf-cuentas:latest
```

### En Servidor B — mf-gestion (IP: 192.168.1.11)

```bash
podman run -d \
  --name mf-gestion \
  -p 4202:80 \
  soluciones-oficina/mf-gestion:latest
```

### En Servidor C — shell (IP: 192.168.1.12)

```bash
podman run -d \
  --name shell \
  -p 4200:80 \
  -e MF_CUENTAS_URL="http://192.168.1.10:4201" \
  -e MF_GESTION_URL="http://192.168.1.11:4202" \
  soluciones-oficina/shell:latest
```

> **Importante**: el `nginx.conf` ya incluye `Access-Control-Allow-Origin: *`, lo que permite que el shell en un servidor distinto pueda descargar los `remoteEntry.mjs` de los remotos. Si necesitás restringir orígenes por seguridad, ajustá el `*` al dominio específico del shell.

### Con DNS y reverse proxy (recomendado para producción real)

En lugar de IPs, usá dominios:

```bash
podman run -d \
  --name shell \
  -p 4200:80 \
  -e MF_CUENTAS_URL="https://mf-cuentas.tudominio.com" \
  -e MF_GESTION_URL="https://mf-gestion.tudominio.com" \
  soluciones-oficina/shell:latest
```

Y agregá un reverse proxy (nginx, Caddy, Traefik) enfrente de cada contenedor para manejar SSL y terminar HTTPS.

---

## 9. Verificación

### Batería de tests post-despliegue

```bash
# 1. Todos los contenedores están corriendo
podman ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

# 2. Los remotos responden remoteEntry.json
curl -s -o /dev/null -w "%{http_code}" http://localhost:4201/remoteEntry.json   # → 200
curl -s -o /dev/null -w "%{http_code}" http://localhost:4202/remoteEntry.json   # → 200

# 3. El shell responde y tiene el manifest correcto
curl -s http://localhost:4200/assets/federation.manifest.json | jq .

# 4. El shell carga los remotos (probá en el navegador)
# Abrí http://<IP_SERVIDOR>:4200 y navegá a /cuentas y /gestion

# 5. Los MIME types de .mjs son correctos
curl -s -o /dev/null -w "%{content_type}" http://localhost:4201/remoteEntry.mjs
# → application/javascript
```

---

## 10. Actualizar un solo microfrontend

Una de las ventajas del despliegue independiente: actualizás un solo MF sin tocar los demás.

### Ejemplo: actualizar mf-cuentas a v1.1.0

```bash
# 1. Build de la nueva versión (en máquina de desarrollo)
podman build --build-arg APP=mf-cuentas -t soluciones-oficina/mf-cuentas:1.1.0 .

# 2. Push al registry
podman push soluciones-oficina/mf-cuentas:1.1.0 <registry>/soluciones-oficina/mf-cuentas:1.1.0

# 3. En el servidor, bajar y reemplazar SOLO mf-cuentas
podman stop mf-cuentas
podman rm mf-cuentas

podman run -d \
  --name mf-cuentas \
  --network soluciones-oficina \
  -p 4201:80 \
  soluciones-oficina/mf-cuentas:1.1.0

# 4. (Opcional) actualizar la etiqueta latest
podman tag soluciones-oficina/mf-cuentas:1.1.0 soluciones-oficina/mf-cuentas:latest
```

**El shell y mf-gestion siguen funcionando durante la actualización**. No necesitan reinicio porque el shell resuelve el remote vía URL en runtime.

> **Excepción**: si el cambio en el remoto es incompatible (ej. cambia la estructura de las rutas expuestas), el shell puede fallar al cargar. En ese caso también hay que actualizar el shell.

### Rollback

Si la versión nueva falla, revertís al tag anterior:

```bash
podman stop mf-cuentas && podman rm mf-cuentas
podman run -d \
  --name mf-cuentas \
  --network soluciones-oficina \
  -p 4201:80 \
  soluciones-oficina/mf-cuentas:1.0.0   # ← versión anterior
```

---

## 11. Integración con systemd

Podman puede generar archivos de servicio systemd para que los contenedores arranquen automáticamente al iniciar el servidor.

### Generar servicios

```bash
# Como root o con podman --user
mkdir -p ~/.config/systemd/user

# Generar servicio para cada contenedor
podman generate systemd --name mf-cuentas --files --new
podman generate systemd --name mf-gestion --files --new
podman generate systemd --name shell --files --new

# Mover los archivos generados
mv container-*.service ~/.config/systemd/user/
```

### Habilitar y arrancar

```bash
systemctl --user daemon-reload

# Los remotos primero (el shell los necesita)
systemctl --user enable --now container-mf-cuentas.service
systemctl --user enable --now container-mf-gestion.service
systemctl --user enable --now container-shell.service

# Habilitar lingering para que los servicios de usuario corran sin sesión activa
sudo loginctl enable-linger $USER
```

### Administrar

```bash
# Status
systemctl --user status container-shell.service

# Logs
journalctl --user -u container-shell.service -f

# Reiniciar un MF independientemente
systemctl --user restart container-mf-cuentas.service
```

---

## 12. Resolución de problemas

### El shell no carga los remotos (error en la consola del navegador)

```bash
# 1. Verificar que los remotos son accesibles desde DENTRO de la red Podman
podman exec shell curl -s http://mf-cuentas:80/remoteEntry.json

# 2. Verificar el manifest que el shell está sirviendo
curl http://localhost:4200/assets/federation.manifest.json

# 3. Verificar CORS
curl -H "Origin: http://localhost:4200" -I http://localhost:4201/remoteEntry.json
# → Debe incluir: access-control-allow-origin: *
```

### Error 404 en remoteEntry.json

```bash
# Verificar que el archivo existe dentro del contenedor
podman exec mf-cuentas ls -la /usr/share/nginx/html/remoteEntry.json
```

### El contenedor no arranca

```bash
# Ver logs
podman logs shell

# Verificar que la red existe
podman network inspect soluciones-oficina
```

### Conexión rechazada entre contenedores

```bash
# Asegurate de que están en la MISMA red
podman inspect shell --format '{{range .NetworkSettings.Networks}}{{.NetworkID}}{{end}}'
podman inspect mf-cuentas --format '{{range .NetworkSettings.Networks}}{{.NetworkID}}{{end}}'
# Deben mostrar el mismo ID de red
```

### Cambiar URLs sin reconstruir la imagen

Si necesitás URLs distintas sin pasar env vars, podés montar un manifest personalizado:

```bash
# Preparar un manifest local en el servidor
cat > /opt/shell/manifest.json << 'EOF'
{
  "mf-cuentas": "https://mf-cuentas.midominio.com/remoteEntry.json",
  "mf-gestion": "https://mf-gestion.midominio.com/remoteEntry.json"
}
EOF

# Montarlo como volumen (reemplaza el del build)
podman run -d \
  --name shell \
  --network soluciones-oficina \
  -p 4200:80 \
  -v /opt/shell/manifest.json:/usr/share/nginx/html/assets/federation.manifest.json:ro \
  soluciones-oficina/shell:latest
```

---

## Resumen de comandos rápidos

```bash
# ───── Build ─────
podman build --build-arg APP=shell       -t so/shell:latest       .
podman build --build-arg APP=mf-cuentas  -t so/mf-cuentas:latest  .
podman build --build-arg APP=mf-gestion  -t so/mf-gestion:latest  .

# ───── Red ─────
podman network create soluciones-oficina

# ───── Run independiente ─────
podman run -d --name mf-cuentas  --network soluciones-oficina -p 4201:80 so/mf-cuentas:latest
podman run -d --name mf-gestion  --network soluciones-oficina -p 4202:80 so/mf-gestion:latest
podman run -d --name shell       --network soluciones-oficina -p 4200:80 \
  -e MF_CUENTAS_URL="http://mf-cuentas:80" \
  -e MF_GESTION_URL="http://mf-gestion:80" \
  so/shell:latest

# ───── Limpiar ─────
podman stop shell mf-cuentas mf-gestion && podman rm shell mf-cuentas mf-gestion
podman network rm soluciones-oficina
```
