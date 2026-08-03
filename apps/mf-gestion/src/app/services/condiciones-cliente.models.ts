/**
 * Tipos alineados a
 * contracts/PJBA_Crm_consultarCondicionesClienteV02.yaml
 * (components.schemas ConsultaClienteRequest / Response).
 */

export interface ConsultaClienteRequest {
  codRedOrigen: string;
  tipoCanalDispositivo: string;
  tipoCanalLocalizacion: string;
  identificacionDispositivo: string;
  tokenUsuario: string;
  tokenGrupo: string;
  fechaTransaccion: string;
  horaTransaccion: string;
  idFuncionario: string;
  oficina: string;
  tipoDocumento: 'C' | 'E' | 'N' | 'T';
  nroDocumento: string;
  codTransaccionMonitor?: string;
  codAplicacion?: string;
}

export interface ConsultaClienteResponse {
  codRespuesta: string;
  msjRespuesta: string;
  esCliente?: string;
  indInfoActualizada?: string;
  fechaUltActualizacion?: string;
  factorAutenticacion?: string;
  indListasRestrSarlaft?: string;
  indListasRestrCredito?: string;
  indPEP?: string;
  nroCelular?: string;
  oficinaConsulta?: string;
}

export const CONDICIONES_CLIENTE_CONTRACT =
  'contracts/PJBA_Crm_consultarCondicionesClienteV02.yaml';

export const CONDICIONES_CLIENTE_PATH =
  '/PJBA_Crm_consultarCondicionesClienteV02/resources/consultarCliente';
