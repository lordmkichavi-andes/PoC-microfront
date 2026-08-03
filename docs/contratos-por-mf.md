# Contratos OpenAPI: por MF + capa transversal

## Regla

| Dónde | Qué |
|-------|-----|
| `libs/data-access` | HTTP transversal: `ApiService`, interceptor `codigo`, `SoApiResponse`, environments |
| Cada microfrontend | 1 contrato de **dominio** + servicio tipado + mock alineado al YAML |
| Carpeta raíz `contratos/` (fuera del monorepo) | Inventario completo del banco (~130 YAML) |

No se copian los 130 contratos al monorepo. Solo los que un MF usa en la PoC.

## Mapeo PoC

| MF | YAML embebido | Servicio |
|----|---------------|----------|
| `mf-cuentas` | `apps/mf-cuentas/src/app/contracts/WRBA_AhorrosyCtaCte_consultarCuentasCliente.yaml` | `ConsultarCuentasService` |
| `mf-gestion` | `apps/mf-gestion/src/app/contracts/PJBA_Crm_consultarCondicionesClienteV02.yaml` | `CondicionesClienteService` |

Copia servida en build: `src/assets/contracts/*.yaml` → URL `contracts/...` (raíz del MF).

## Flujo

```
UI del MF
  → *Service del MF (tipos del YAML)
    → mock offline (PoC)  ──o──► ApiService.post(path)  [futuro ESB]
      → SoApiResponse { codigo, mensaje, data }
        → ChannelBus so.<mf>.*
```

- `consultar(...)` hoy usa mock con forma del contrato.
- `consultarRemoto(...)` ya llama `ApiService` con el path del YAML.

## Cómo probar

1. Shell + remotos arriba (`podman compose up` o `nx serve shell`).
2. **Productos de Ahorro** → botón *Consultar cuentas (contrato)*.
3. **Gestión de Oficinas** → botón *Consultar condiciones (contrato CRM)*.
4. Debe verse JSON con `codRespuesta: "0"` y datos demo.

## Qué queda transversal (sin YAML de dominio)

En `libs/data-access` no viven estos OpenAPI. Cualquier MF reutiliza el mismo cliente HTTP e interceptor; el contrato y el caso de uso son del scope del MF (`scope:cuentas` / `scope:gestion`).
