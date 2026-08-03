import { Component, signal, ChangeDetectionStrategy, inject } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SoButtonComponent, SoStepperComponent } from '@soluciones-oficina/ui';
import { ChannelBus } from '@soluciones-oficina/core';
import { CuentasMockService, SolicitudCuenta } from '../mocks/cuentas-mock.service';
import { ConsultarCuentasService } from '../services/consultar-cuentas.service';
import {
  CONSULTAR_CUENTAS_CONTRACT,
  ConsultarCuentasResponse,
} from '../services/consultar-cuentas.models';

const PASOS = ['Datos cliente', 'Producto', 'Documentos', 'Confirmación'];

const TIPO_DOC_BANCO: Record<string, 'C' | 'E' | 'N'> = {
  CC: 'C',
  CE: 'E',
  NIT: 'N',
};

/** Flujo demo de apertura de cuenta (Personas/Productos de Ahorro). */
@Component({
  standalone: true,
  imports: [ReactiveFormsModule, SoButtonComponent, SoStepperComponent, JsonPipe],
  selector: 'so-mf-cuentas-entry',
  templateUrl: './entry.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './entry.component.css',
})
export class RemoteEntryComponent {
  private readonly fb = inject(FormBuilder);
  private readonly cuentasMock = inject(CuentasMockService);
  private readonly consultarCuentas = inject(ConsultarCuentasService);

  readonly pasos = PASOS;
  readonly activeStep = signal(0);
  readonly radicado = signal<string | null>(null);
  readonly contratoPath = CONSULTAR_CUENTAS_CONTRACT;
  readonly consultaContrato = signal<ConsultarCuentasResponse | null>(null);
  readonly consultaError = signal<string | null>(null);

  readonly form = this.fb.group({
    tipoDocumento: ['CC', Validators.required],
    numeroDocumento: ['13872001', [Validators.required, Validators.minLength(6)]],
    producto: ['Ahorros', Validators.required],
    monto: [0, [Validators.required, Validators.min(1)]],
  });

  siguiente(): void {
    if (this.activeStep() < this.pasos.length - 1) {
      this.activeStep.update((s) => s + 1);
    }
  }

  anterior(): void {
    if (this.activeStep() > 0) {
      this.activeStep.update((s) => s - 1);
    }
  }

  confirmar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.cuentasMock.crearSolicitud(this.form.getRawValue() as SolicitudCuenta).subscribe((res) => {
      if (res.codigo === '0') {
        this.radicado.set(res.data.radicado);
        ChannelBus.publish('so.cuentas.solicitudCreada', { radicado: res.data.radicado });
      } else {
        ChannelBus.publish('so.cuentas.error', { codigo: res.codigo, mensaje: res.mensaje });
      }
    });
  }

  simularError(): void {
    this.cuentasMock.simularError().subscribe((res) => {
      ChannelBus.publish('so.cuentas.error', { codigo: res.codigo, mensaje: res.mensaje });
    });
  }

  /** PoC: invoca el contrato WRBA_AhorrosyCtaCte_consultarCuentasCliente (mock). */
  consultarContratoCuentas(): void {
    const raw = this.form.getRawValue();
    const tipo = TIPO_DOC_BANCO[raw.tipoDocumento ?? 'CC'] ?? 'C';
    const ahora = new Date();
    const fecha = ahora.toISOString().slice(0, 10).replace(/-/g, '');
    const hora = `${ahora.getHours()}${ahora.getMinutes()}`.padStart(4, '0');

    this.consultaError.set(null);
    this.consultarCuentas
      .consultar({
        codRedOrigen: 'AVV',
        tipoCanalDispositivo: 'OFI',
        tipoCanalLocalizacion: 'V',
        identificacionDispositivo: '127.0.0.1',
        fechaTransaccion: fecha,
        horaTransaccion: hora,
        tipoDocumento: tipo,
        nroDocumento: raw.numeroDocumento || '13872001',
        nroDocumentoFuncionario: '1003265100',
        codOficina: '008',
        tokenUsuario: 'poc-token',
        tokenGrupo: 'poc-grupo',
      })
      .subscribe((res) => {
        if (res.codigo === '0') {
          this.consultaContrato.set(res.data);
          ChannelBus.publish('so.cuentas.cuentasConsultadas', {
            contrato: CONSULTAR_CUENTAS_CONTRACT,
            cuentas: res.data.cuentasCliente?.length ?? 0,
          });
        } else {
          this.consultaError.set(`${res.codigo}: ${res.mensaje}`);
          ChannelBus.publish('so.cuentas.error', { codigo: res.codigo, mensaje: res.mensaje });
        }
      });
  }
}
