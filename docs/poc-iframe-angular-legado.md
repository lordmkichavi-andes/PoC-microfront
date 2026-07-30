# PoC: Angular 12 en el shell Angular 22 vía iframe

Evaluación sincera de esfuerzo y qué se tocó realmente.

## Veredicto

**El cambio de producto fue fácil.** Integrar la app legada como una opción más del menú del shell Angular 22 es trabajo de unas pocas horas de código, no un proyecto.

Lo que sí costó tiempo fue el **ruido operativo** alrededor: versiones de Node, builds lentos/colgados, Compose vs app independiente, y reconstruir el shell para ver el menú. Eso no es dificultad de arquitectura; es fricción de entorno.

| Aspecto | Dificultad (1–5) | Comentario |
|--------|------------------|------------|
| Meter opción en menú + ruta | **1** | Dos ediciones triviales |
| Host con `<iframe>` | **1–2** | Un componente standalone |
| Bridge `postMessage` → `ChannelBus` | **2** | Opcional para la PoC; suma valor demo |
| App Angular 12 independiente | **2** | Proyecto aparte; Node 16 obligatorio |
| Meterla en Compose/Podman | **3** (y **innecesario**) | Lo intentamos; sobraba para la PoC |
| Rebuild shell y validar en UI | **2–3** | El código ya estaba; verlo vivo dependió del build |

**Resumen:** ~90 % del valor está en “ruta + menú + iframe”. El resto es maquillaje de PoC o infraestructura.

## Cambios técnicos (detalle por archivo)

### Alcance

| Ámbito | ¿Se tocó? | Notas |
|--------|-----------|--------|
| Shell Angular 22 (`apps/shell`) | Sí | Menú, ruta, host iframe |
| `legado-angular/` (Angular 12) | Sí (proyecto nuevo) | Fuera de Nx |
| `mf-cuentas` / `mf-gestion` | No | Sin cambios |
| `libs/*` | No | Sin libs nuevas ni APIs compartidas |
| Native Federation (`federation.config`, remotes) | No | El legado no es remote |
| `compose.yaml` / `Dockerfile` | No (para el legado) | Corre con `npm start` en `:4203` |

Patrón:

```
Shell Angular 22  →  menú "Angular 12 (iframe)"
                  →  /legado
                  →  <iframe src="http://localhost:4203">
                  →  postMessage ↔ ChannelBus so.legado.*
```

---

### 1. Catálogo de menú — `apps/shell/src/app/config/modulos.ts`

**Tipo de cambio:** edición  
**Qué hace:** añade el módulo al menú lateral / home (inyectado vía `SO_MODULOS` en `app.config.ts`, sin tocar ese archivo).

```ts
{
  id: 'legado',
  label: 'Angular 12 (iframe)',
  ruta: '/legado',
  grupoRequerido: 'ASESOR_CUENTAS',
}
```

- `grupoRequerido: 'ASESOR_CUENTAS'` reutiliza el mismo grupo que Productos de Ahorro (visible con el mismo perfil de PoC).
- El template del menú (`app.component.html` / `home.component.html`) ya itera `modulo.ruta`; **no se modificó**.

---

### 2. Rutas del shell — `apps/shell/src/app/app.routes.ts`

**Tipo de cambio:** edición  
**Qué hace:** registra la ruta lazy/eager local (no `loadRemoteModule`).

```ts
import { LegadoHostComponent } from './legado/legado-host.component';

// ...
{
  path: 'legado',
  canActivate: [grupoGuard('ASESOR_CUENTAS')],
  providers: [{ provide: SO_APP_ID, useValue: 'legado' }],
  component: LegadoHostComponent,
}
```

Diferencia clave vs `cuentas` / `gestion`:

| Módulo | Carga |
|--------|--------|
| `cuentas`, `gestion` | `loadRemoteModule(...)` (Native Federation) |
| `legado` | `component: LegadoHostComponent` (local al shell) |

---

### 3. Host iframe (archivos nuevos) — `apps/shell/src/app/legado/`

| Archivo | Rol técnico |
|---------|-------------|
| `legado-host.component.ts` | Constante `LEGADO_ORIGIN = 'http://localhost:4203'`; sanitiza URL; escucha `window.message`; filtra `origin` + `source === 'mf-legado'`; publica en `ChannelBus` como `so.legado.<type>`; envía ping al iframe |
| `legado-host.component.html` | Barra de estado PoC + `<iframe [src]="safeLegadoUrl">` |
| `legado-host.component.css` | Layout del host (barra + iframe a altura restante) |

Detalle del bridge en el `.ts`:

1. **Entrada (legado → shell):** `MessageEvent` → validar origen → `ChannelBus.publish('so.legado.' + type, payload)`.
2. **Salida (shell → legado):** `iframe.contentWindow.postMessage({ target: 'mf-legado', type, payload }, LEGADO_ORIGIN)`.
3. **Seguridad PoC:** `DomSanitizer.bypassSecurityTrustResourceUrl` solo para la URL fija del legado (requisito de Angular para `[src]` de iframe).

No hay cambios en `ChannelBus` ni en `@soluciones-oficina/core`: se usa la API existente.

---

### 4. App legada (proyecto nuevo) — `legado-angular/`

Proyecto **independiente** del monorepo Nx (propio `package.json`, Angular 12, Node 16).

| Archivo relevante | Rol |
|-------------------|-----|
| `package.json` | Scripts `start` → `ng serve --port 4203` |
| `src/app/app.module.ts` | `NgModule` clásico + `FormsModule` |
| `src/app/app.component.ts` | UI consulta + `window.parent.postMessage` / listener del shell |
| `src/app/app.component.html` | Formulario demo |
| `src/main.ts` / `polyfills.ts` | Bootstrap `platformBrowserDynamic` + Zone.js |
| `README.md` | Arranque local |

Contrato de mensajes (implementado en `app.component.ts`):

| Dirección | Campo | Valores PoC |
|-----------|--------|-------------|
| Legado → shell | `source` | `'mf-legado'` |
| Legado → shell | `type` | `listo`, `clienteConsultado`, `ping` |
| Shell → legado | `target` | `'mf-legado'` |
| Shell → legado | `type` | `pingDesdeShell` |

Payload de ejemplo al consultar: `{ documento, nombre, estado, producto, origen }`.

```bash
cd legado-angular
nvm use 16
npm install
npm start   # http://localhost:4203
```

Compose **no** incluye este servicio.

---

### 5. Documentación auxiliar

| Archivo | Cambio |
|---------|--------|
| `docs/poc-iframe-angular-legado.md` | Este documento (esfuerzo + detalle técnico) |
| `README.md` | Tabla de URLs + sección breve de arranque del legado |

---

### Lo que deliberadamente no se cambió

- `apps/shell/federation.config.js` (o equivalente): sin remote `legado`
- `compose.yaml`: sin servicio `mf-legado`
- Interceptores HTTP / auth del shell: el iframe no pasa por ellos
- Estilos globales del banco en `libs/ui`: el legado trae su CSS propio

## Por qué iframe y no Federation

Honestamente, Federation con un Angular 12 real sería **mucho más difícil** (runtime distinto, shared deps, build antiguo, riesgos de Zone/Ivy). El iframe evita casi todo eso:

- Orígenes aislados
- Stacks independientes (Node 16 vs Node 24)
- Fallo del legado no tumba el shell
- Contrato explícito: `postMessage`

El trade-off es UX (scroll, focus, deep-linking) y seguridad (orígenes, CSP, `frame-ancestors`). Para coexistencia temporal de un monolito viejo, iframe es el camino barato y creíble.

## Qué fue fácil de verdad

- Añadir el ítem al catálogo `MODULOS_DISPONIBLES`
- Registrar la ruta con el mismo `grupoGuard` que otros módulos
- Apuntar el iframe a `:4203` con `DomSanitizer.bypassSecurityTrustResourceUrl`
- Demostrar ida y vuelta con `postMessage` sin tocar Federation

Si el requisito se reduce a “que aparezca en el menú y se vea la app vieja”, el diff del shell cabe en una PR pequeña.

## Qué no fue el cambio (pero consumió tiempo)

1. **Primera aproximación HTML estático + Compose** — innecesaria; el pedido era “Angular vieja independiente”.
2. **`ng new` Angular 12 colgado** — se scaffoldeó a mano; funciona igual.
3. **Node:** legado en 16, monorepo en 24. Hay que cambiar de versión; no es complejo, sí es fácil olvidarlo.
4. **Rebuild del shell** — sin imagen/serve nuevos, el menú no aparece aunque el código ya esté. Varios builds se colgaron en el entorno; el build en Podman sí completó después.
5. **Documentar Compose para el legado** — se revirtió; la app corre sola en `:4203`.

Eso infla la sensación de esfuerzo sin cambiar la dificultad intrínseca del patrón iframe.

## Esfuerzo realista si se repite

Para otra app legada similar:

| Tarea | Tiempo orientativo |
|-------|--------------------|
| Menú + ruta + host iframe mínimo | 30–60 min |
| Bridge `postMessage` básico | +1–2 h |
| App Angular antigua “demo” usable | medio día (si ya existe el repo viejo: menos) |
| Endurecer orígenes, CSP, auth, deep-link | días / según banco |

**Conclusión sincera:** incluir el legado `:4203` como opción del shell Angular 22 fue un cambio **sencillo**. La PoC se alargó por decisiones de empaquetado y por el entorno de build, no porque el diseño iframe sea difícil.

## Cómo probarlo hoy

1. `legado-angular` en Node 16 → `npm start` (`:4203`)
2. Shell (Podman o `nx serve shell`) con el build que incluye `/legado`
3. Abrir http://localhost:4200 → menú **Angular 12 (iframe)**

Contrato PoC de mensajes:

| Dirección | Identificador | `type` ejemplo |
|-----------|---------------|----------------|
| Legado → shell | `source: 'mf-legado'` | `listo`, `clienteConsultado`, `ping` |
| Shell → legado | `target: 'mf-legado'` | `pingDesdeShell` |
