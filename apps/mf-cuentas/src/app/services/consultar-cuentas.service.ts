import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService, SoApiResponse } from '@soluciones-oficina/data-access';
import { CuentasMockService } from '../mocks/cuentas-mock.service';
import {
  CONSULTAR_CUENTAS_PATH,
  ConsultarCuentasRequest,
  ConsultarCuentasResponse,
} from './consultar-cuentas.models';

/**
 * Caso de uso de dominio cuentas: consultarCuentasCliente.
 * HTTP transversal vía ApiService; respuesta de contrato vía mock offline (PoC).
 */
@Injectable({ providedIn: 'root' })
export class ConsultarCuentasService {
  private readonly api = inject(ApiService);
  private readonly mock = inject(CuentasMockService);

  /** PoC offline. Cambiar a `consultarRemoto` cuando el ESB esté disponible. */
  consultar(request: ConsultarCuentasRequest): Observable<SoApiResponse<ConsultarCuentasResponse>> {
    return this.mock.consultarCuentasCliente(request).pipe(
      map((bank) => ({
        codigo: bank.codRespuesta,
        mensaje: bank.mensajeRespuesta,
        data: bank,
      }))
    );
  }

  /** Invocación real futura (misma forma SoApiResponse). */
  consultarRemoto(
    request: ConsultarCuentasRequest
  ): Observable<SoApiResponse<ConsultarCuentasResponse>> {
    return this.api.post<ConsultarCuentasResponse>(CONSULTAR_CUENTAS_PATH, request);
  }
}
