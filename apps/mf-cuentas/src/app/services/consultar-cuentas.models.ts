/**
 * Tipos alineados a
 * contracts/WRBA_AhorrosyCtaCte_consultarCuentasCliente.yaml
 * (definitions ConsultarCuentasRequest / Response / CuentaCliente).
 */

export interface ConsultarCuentasRequest {
  codRedOrigen: string;
  tipoCanalDispositivo: string;
  tipoCanalLocalizacion: string;
  identificacionDispositivo?: string;
  fechaTransaccion: string;
  horaTransaccion: string;
  nroSecuencia?: string;
  fechaCompensacion?: string;
  tipoDocumento: 'C' | 'E' | 'N' | 'T' | 'P' | 'R';
  nroDocumento: string;
  clave?: string;
  claveAlterna?: string;
  tokenUsuario?: string;
  tokenGrupo?: string;
  nroDocumentoFuncionario: string;
  codOficina: string;
}

export interface CuentaCliente {
  tipoProducto: string;
  subTipoProducto: string;
  nroProductoOrigen: string;
  estadoProducto?: string;
}

export interface ConsultarCuentasResponse {
  codRedOrigen: string;
  codRespuesta: string;
  mensajeRespuesta: string;
  costoTransaccion?: string;
  cuentasCliente: CuentaCliente[];
}

/** Path del contrato OpenAPI (asset servido en build). */
export const CONSULTAR_CUENTAS_CONTRACT =
  'contracts/WRBA_AhorrosyCtaCte_consultarCuentasCliente.yaml';

/** Path REST del YAML (basePath + /consultar). PoC usa mock; ApiService listo para ESB. */
export const CONSULTAR_CUENTAS_PATH =
  '/PJBA_AhorrosyCtaCte_consultarCuentasCliente/WRBA_AhorrosyCtaCte_consultarCuentasCliente/resources/consultar';
