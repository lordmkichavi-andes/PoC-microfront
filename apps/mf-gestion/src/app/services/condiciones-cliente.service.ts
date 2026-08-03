import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService, SoApiResponse } from '@soluciones-oficina/data-access';
import { GestionMockService } from '../mocks/gestion-mock.service';
import {
  CONDICIONES_CLIENTE_PATH,
  ConsultaClienteRequest,
  ConsultaClienteResponse,
} from './condiciones-cliente.models';

/**
 * Caso de uso CRM: consultarCondicionesCliente V02.
 * HTTP transversal vía ApiService; PoC offline con mock alineado al YAML.
 */
@Injectable({ providedIn: 'root' })
export class CondicionesClienteService {
  private readonly api = inject(ApiService);
  private readonly mock = inject(GestionMockService);

  consultar(request: ConsultaClienteRequest): Observable<SoApiResponse<ConsultaClienteResponse>> {
    return this.mock.consultarCondicionesCliente(request).pipe(
      map((bank) => ({
        codigo: bank.codRespuesta,
        mensaje: bank.msjRespuesta,
        data: bank,
      }))
    );
  }

  consultarRemoto(
    request: ConsultaClienteRequest
  ): Observable<SoApiResponse<ConsultaClienteResponse>> {
    return this.api.post<ConsultaClienteResponse>(CONDICIONES_CLIENTE_PATH, request);
  }
}