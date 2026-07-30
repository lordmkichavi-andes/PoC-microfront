# legado-angular (Angular 12)

App **independiente** del monorepo Nx. Simula un front Angular antiguo (NgModules, CLI 12)
que se integra al shell moderno solo por **iframe + postMessage**.

## Requisitos

- Node **16** (recomendado; Angular 12 no soporta Node 24)
- npm 8+

## Arranque

```bash
cd legado-angular
nvm use 16   # si usas nvm
npm install
npm start
```

Queda en [http://localhost:4203](http://localhost:4203).

En otra terminal, levanta el shell (dev o Podman) y abre `/legado`.

## Contrato postMessage

| Dirección | Campo `source` / `target` | `type` |
|-----------|---------------------------|--------|
| Legado → shell | `source: 'mf-legado'` | `listo`, `clienteConsultado`, `ping` |
| Shell → legado | `target: 'mf-legado'` | `pingDesdeShell` |
