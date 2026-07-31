# PoC: Angular 6 (CLI 6.2) + Node 12.20 en el shell Angular 22 vía iframe

Evaluación sincera de esfuerzo, detalle técnico y cookies.

## Stack legado (actual)

| Pieza | Versión | Nota |
|-------|---------|------|
| Node.js | **12.20.0** | `.nvmrc` en `legado-angular/` |
| `@angular/*` (framework) | **6.1.10** | Última de la línea 6 en npm (**no existe 6.2.0** del framework) |
| `@angular/cli` | **6.2.9** | Sí existe CLI 6.2 — es lo que se pidió como “Angular 6.2” |
| TypeScript | 2.9.2 | Compatible con Angular 6 |
| Cookies | `so_legado_*` | Set/get con `document.cookie` |

## Veredicto de esfuerzo

**El cambio de producto sigue siendo fácil** (menú + ruta + iframe). Bajar de Angular 12 → 6 + cookies añade fricción de entorno (Node 12, polyfills `Reflect`, deps viejas), no de arquitectura.

| Aspecto | Dificultad (1–5) |
|--------|------------------|
| Menú + ruta en shell | **1** |
| Host iframe + validación cookies | **2** |
| App Angular 6 + Node 12.20 | **2–3** |
| Compose para el legado | **innecesario** |

## Cambios técnicos (archivos)

### Shell Angular 22

| Archivo | Cambio |
|---------|--------|
| `apps/shell/src/app/config/modulos.ts` | Menú `Angular 6 / CLI 6.2 (iframe)` → `/legado` |
| `apps/shell/src/app/app.routes.ts` | Ruta local `LegadoHostComponent` (no Federation) |
| `apps/shell/src/app/legado/legado-host.component.ts` | iframe `:4203` + `postMessage` → `ChannelBus` + validación cookies |
| `apps/shell/src/app/legado/legado-host.component.html` | UI host + paneles de cookies |
| `apps/shell/src/app/legado/legado-host.component.css` | Estilos host |

Validación en el host (cuando llega `payload.cookies`):

1. Existen en el mensaje: `so_legado_usuario`, `so_legado_token`, `so_legado_oficina`, `so_legado_angular`, `so_legado_cli`, `so_legado_node`
2. Mismos nombres visibles en `document.cookie` del shell (localhost no distingue puerto)
3. Valores esperados: angular=`6.1.10`, cli=`6.2.9`, node=`12.20.0`

### App legada — `legado-angular/`

| Archivo | Rol |
|---------|-----|
| `package.json` / `.nvmrc` | Node 12.20 + Angular 6.1.10 + CLI 6.2.9 |
| `src/app/cookie.service.ts` | Set/get cookies `so_legado_*` |
| `src/app/app.component.ts` | UI + escribe cookies + `postMessage` al shell |
| `src/polyfills.ts` | `core-js` Reflect + Zone.js (sin Reflect el bootstrap falla) |

## Cookies PoC

| Cookie | Valor ejemplo |
|--------|----------------|
| `so_legado_usuario` | asesor.legado |
| `so_legado_token` | tok-legado-… |
| `so_legado_oficina` | Oficina 0145 |
| `so_legado_angular` | 6.1.10 |
| `so_legado_cli` | 6.2.9 |
| `so_legado_node` | 12.20.0 |

## Cómo probar

```bash
# Terminal 1 — legado
cd legado-angular
nvm use          # 12.20.0
npm install
npm start        # http://localhost:4203

# Terminal 2 — shell (con host actualizado)
npx nx serve shell
# o: podman compose build shell && podman compose up -d shell
```

1. Abrir http://localhost:4203 → deben verse las cookies JSON.
2. Abrir http://localhost:4200/legado → “Legado conectado” + “Cookies OK”.
3. Botón **Validar cookies** / **Consultar** en el iframe.

## Contrato postMessage

| Dirección | Identificador | `type` |
|-----------|---------------|--------|
| Legado → shell | `source: 'mf-legado'` | `listo`, `cookiesActualizadas`, `clienteConsultado`, `ping` |
| Shell → legado | `target: 'mf-legado'` | `pingDesdeShell`, `pedirCookies` |

Payload relevante: `{ cookies: { so_legado_*: '...' } }`.

## Lo que no se tocó

- `mf-cuentas` / `mf-gestion`
- Native Federation (el legado no es remote)
- `compose.yaml` (el legado no va en Compose)
