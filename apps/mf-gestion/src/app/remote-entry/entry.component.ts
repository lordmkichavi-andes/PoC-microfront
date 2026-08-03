import { Component, signal, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChannelBus } from '@soluciones-oficina/core';
import { SoButtonComponent } from '@soluciones-oficina/ui';
import { GestionMockService, HistorialCdt } from '../mocks/gestion-mock.service';
import { CondicionesClienteService } from '../services/condiciones-cliente.service';
import {
  CONDICIONES_CLIENTE_CONTRACT,
  ConsultaClienteResponse,
} from '../services/condiciones-cliente.models';

/** Informe de Oficinas: historial CDT (Gestión) + contrato CRM. */
@Component({
  standalone: true,
  imports: [CommonModule, SoButtonComponent],
  selector: 'so-mf-gestion-entry',
  templateUrl: './entry.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './entry.component.css',
})
export class RemoteEntryComponent {
  readonly historial = signal<HistorialCdt[]>([]);
  readonly contratoPath = CONDICIONES_CLIENTE_CONTRACT;
  readonly consultaContrato = signal<ConsultaClienteResponse | null>(null);
  readonly consultaError = signal<string | null>(null);

  private readonly gestionMock = inject(GestionMockService);
  private readonly condiciones = inject(CondicionesClienteService);

  constructor() {
    this.gestionMock.consultarHistorial().subscribe((res) => {
      if (res.codigo === '0') {
        this.historial.set(res.data);
      }
    });
  }

  /** PoC: invoca PJBA_Crm_consultarCondicionesClienteV02 (mock). */
  consultarContratoCondiciones(): void {
    this.consultaError.set(null);
    this.condiciones
      .consultar({
        codRedOrigen: 'AVV',
        tipoCanalDispositivo: 'OFI',
        tipoCanalLocalizacion: 'V',
        identificacionDispositivo: '127.0.0.1',
        tokenUsuario: 'poc-token-usuario',
        tokenGrupo: 'poc-token-grupo',
        fechaTransaccion: '31-07-2026',
        horaTransaccion: '14:00:00.000Z',
        idFuncionario: '1016034423',
        oficina: '00001',
        tipoDocumento: 'C',
        nroDocumento: '86068761',
        codAplicacion: 'AH',
      })
      .subscribe((res) => {
        if (res.codigo === '0') {
          this.consultaContrato.set(res.data);
          ChannelBus.publish('so.gestion.condicionesConsultadas', {
            contrato: CONDICIONES_CLIENTE_CONTRACT,
            esCliente: res.data.esCliente,
          });
        } else {
          this.consultaError.set(`${res.codigo}: ${res.mensaje}`);
          ChannelBus.publish('so.gestion.error', { codigo: res.codigo, mensaje: res.mensaje });
        }
      });
  }
}
