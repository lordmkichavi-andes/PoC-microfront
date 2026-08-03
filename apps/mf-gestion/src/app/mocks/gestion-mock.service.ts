import { Injectable } from '@angular/core';
import { delay, Observable, of } from 'rxjs';
import { SoApiResponse } from '@soluciones-oficina/data-access';
import {
  ConsultaClienteRequest,
  ConsultaClienteResponse,
} from '../services/condiciones-cliente.models';

export interface HistorialCdt {
  oficina: string;
  documento: string;
  cliente: string;
  producto: string;
  monto: number;
  plazoMeses: number;
  tasa: number;
  fechaApertura: string;
  fechaVencimiento: string;
  estado: string;
}

const HISTORIAL_MOCK: HistorialCdt[] = Array.from({ length: 8 }, (_, i) => ({
  oficina: `Oficina ${100 + i}`,
  documento: `10${i}45678`,
  cliente: `Cliente Demo ${i + 1}`,
  producto: 'CDT',
  monto: 1_000_000 * (i + 1),
  plazoMeses: [30, 60, 90, 180, 360][i % 5],
  tasa: 8.5 + i * 0.1,
  fechaApertura: '2026-01-15',
  fechaVencimiento: '2026-07-15',
  estado: i % 3 === 0 ? 'Vigente' : 'Cancelado',
}));

/**
 * Mock offline de dominio de gestión (PoC).
 * Pertenece a mf-gestion, no a libs compartidas.
 * consultarCondicionesCliente sigue PJBA_Crm_consultarCondicionesClienteV02.yaml.
 */
@Injectable({ providedIn: 'root' })
export class GestionMockService {
  consultarHistorial(): Observable<SoApiResponse<HistorialCdt[]>> {
    return of({ codigo: '0', mensaje: 'Consulta exitosa', data: HISTORIAL_MOCK }).pipe(delay(400));
  }

  consultarCondicionesCliente(
    request: ConsultaClienteRequest
  ): Observable<ConsultaClienteResponse> {
    return of({
      codRespuesta: '0',
      msjRespuesta: 'Transaccion Exitosa',
      esCliente: '1',
      indInfoActualizada: 'S',
      fechaUltActualizacion: '16-06-2026',
      factorAutenticacion: 'O',
      indListasRestrSarlaft: 'N',
      indListasRestrCredito: 'N',
      indPEP: 'N',
      nroCelular: '3108059644',
      oficinaConsulta: request.oficina,
    }).pipe(delay(350));
  }
}
