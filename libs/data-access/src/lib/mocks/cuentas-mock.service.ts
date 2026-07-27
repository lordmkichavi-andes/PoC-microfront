import { Injectable } from '@angular/core';
import { delay, Observable, of } from 'rxjs';
import { SoApiResponse } from '../api/api.service';

export interface SolicitudCuenta {
  tipoDocumento: string;
  numeroDocumento: string;
  producto: string;
  monto: number;
}

/**
 * Mock offline de PJBA_AhorrosyCtaCte_actualizarDatosClienteFiducia
 * (servicio real, hoja ListaServicios — "Actualizar datos del cliente").
 */
@Injectable({ providedIn: 'root' })
export class CuentasMockService {
  crearSolicitud(_payload: SolicitudCuenta): Observable<SoApiResponse<{ radicado: string }>> {
    return of({
      codigo: '0',
      mensaje: 'Solicitud creada correctamente',
      data: { radicado: `SO-${Date.now()}` },
    }).pipe(delay(400));
  }

  /** Simula un error de negocio del banco (codigo !== "0") para probar la modal única. */
  simularError(): Observable<SoApiResponse<null>> {
    return of({
      codigo: '99',
      mensaje: 'El servicio de apertura de cuentas no está disponible en este momento',
      data: null,
    }).pipe(delay(300));
  }
}
