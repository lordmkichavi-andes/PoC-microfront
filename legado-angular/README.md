# legado-angular (Angular 6.2 + Node 12.20)

App **independiente** del monorepo Nx. Simula un front Angular antiguo con **cookies**
`so_legado_*`, integrada al shell moderno solo por **iframe + postMessage**.

## Requisitos

- Node **12.20.0** (ver `.nvmrc`)
- npm 6.x

```bash
cd legado-angular
nvm use
npm install
npm start
```

Queda en [http://localhost:4203](http://localhost:4203).

## Cookies PoC

| Cookie | Ejemplo |
|--------|---------|
| `so_legado_usuario` | asesor.legado |
| `so_legado_token` | tok-legado-… |
| `so_legado_oficina` | Oficina 0145 |
| `so_legado_angular` | 6.2.0 |
| `so_legado_node` | 12.20.0 |

En `localhost` las cookies no distinguen puerto: el shell (`:4200`) puede leerlas con
`document.cookie` y también las recibe en el payload de `postMessage`.
