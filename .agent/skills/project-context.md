---
name: project-context
description: Soluciones Oficina — Angular 22 Native Federation monorepo context, conventions, and pre-coding checklist. WHEN: editing any file in this workspace, asking about architecture, troubleshooting federation, or before implementing features.
---

## Token Economy — READ THIS FIRST

**Short answers by default.** Only expand when asked or when complexity demands it. Edit files silently — don't print codeblocks of changes you're about to make. Don't repeat info already visible in the conversation.

---

## Stack Snapshot

| Layer | Tech |
|-------|------|
| Framework | Angular 22 — standalone, signals, **zoneless CD** (no zone.js) |
| Monorepo | Nx 23.1 |
| MF Layer | `@angular-architects/native-federation` 22.0.6 |
| Builder | `@angular/build:application` wrapped by `@angular-architects/native-federation:build` |
| Polyfill | `es-module-shims` (required for dynamic imports) |
| Containers | Nginx 1.27-alpine via Podman/Docker Compose |

## App Map

| App | Port | Role |
|-----|------|------|
| `shell` | 4200 | Host — layout, menu, guards, `loadRemoteModule` |
| `mf-cuentas` | 4201 | Remote — exposes `./Routes` |
| `mf-gestion` | 4202 | Remote — exposes `./Routes` |

## Lib Map

| Lib | Import | Purpose |
|-----|--------|---------|
| `core` | `@soluciones-oficina/core` | `ChannelBus`, `SessionStore`, `SessionTimer`, `ErrorModalStore` |
| `data-access` | `@soluciones-oficina/data-access` | `ApiService`, `SO_API_BASE_URL`, `SO_APP_ID`, interceptors |
| `ui` | `@soluciones-oficina/ui` | `so-button`, `so-modal-error`, `so-stepper`, styles |

## Critical Architecture Rules

### project.json Targets (DO NOT ALTER THIS STRUCTURE)

Every app has 4 targets:
```
build-original  → @angular/build:application
serve-original  → @angular/build:dev-server
build           → @angular-architects/native-federation:build
serve           → @angular-architects/native-federation:build
```

- `build` wraps `build-original`, generates `remoteEntry.json`.
- `serve` wraps `serve-original`, adds Vite dev server + federation middleware.
- `serve` has NO `defaultConfiguration` — delegates via `options.target` directly.
- `build-original.options.polyfills` MUST include `"es-module-shims"`. Do NOT add `"zone.js"`.

### Federation Flow

```
main.ts → initFederation(manifest) → import('./bootstrap') → bootstrapApplication
```

- Shell's `federation.manifest.json`: maps remote names → `remoteEntry.json` URLs.
- Remote's `federation.manifest.json`: empty `{}`.
- Shell loads remotes: `loadRemoteModule('mf-cuentas', './Routes')`.
- Remote `federation.config.js` exposes: `{ './Routes': '.../entry.routes.ts' }`.

## Pre-Coding Checklist

Before writing ANY code, verify:

1. **project.json** — am I editing the right target? (`build-original` vs `build` vs `serve`)
2. **polyfills** — does `build-original.options.polyfills` include `"es-module-shims"`?
3. **app.config.ts** — no `provideZoneChangeDetection` (zoneless is default)
4. **federation.config.js** — if remote, `exposes` matches what shell loads with `loadRemoteModule`
5. **Routes** — shell uses `loadRemoteModule`, not standard `import()`
6. **Imports** — only via `@soluciones-oficina/*`, never relative paths between apps/libs

## Before Debugging Federation

```bash
# 1. Is the remote alive?
curl http://localhost:4201/remoteEntry.json

# 2. Is es-module-shims in polyfills?
grep "es-module-shims" apps/mf-cuentas/project.json

# 3. Is the executor chain correct?
# build → @angular-architects/native-federation:build → target: build-original
# serve → @angular-architects/native-federation:build → target: serve-original

# 4. Clear caches if stale
npx nx reset
```
