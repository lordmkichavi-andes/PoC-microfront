import { Injectable } from '@angular/core';
import { delay, Observable, of } from 'rxjs';
import { SoApiResponse } from '@soluciones-oficina/data-access';

export interface SolicitudCuenta {
  tipoDocumento: string;
  numeroDocumento: string;
  producto: string;
  monto: number;
}

/**
 * Mock offline de dominio de cuentas (PoC).
 * Pertenece a mf-cuentas, no a libs compartidas.
 */
@Injectable({ providedIn: 'root' })
export class CuentasMockService {
  crearSolicitud(payload: SolicitudCuenta): Observable<SoApiResponse<{ radicado: string }>> {
    void payload;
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
