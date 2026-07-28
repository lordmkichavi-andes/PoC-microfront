import { Component, signal, ChangeDetectionStrategy, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SoButtonComponent, SoStepperComponent } from '@soluciones-oficina/ui';
import { ChannelBus } from '@soluciones-oficina/core';
import { CuentasMockService, SolicitudCuenta } from '../mocks/cuentas-mock.service';

const PASOS = ['Datos cliente', 'Producto', 'Documentos', 'Confirmación'];

/** Flujo demo de apertura de cuenta (Personas/Productos de Ahorro). */
@Component({
  standalone: true,
  imports: [ReactiveFormsModule, SoButtonComponent, SoStepperComponent],
  selector: 'so-mf-cuentas-entry',
  templateUrl: './entry.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './entry.component.css',
})
export class RemoteEntryComponent {
  private readonly fb = inject(FormBuilder);
  private readonly cuentasMock = inject(CuentasMockService);

  readonly pasos = PASOS;
  readonly activeStep = signal(0);
  readonly radicado = signal<string | null>(null);

  readonly form = this.fb.group({
    tipoDocumento: ['CC', Validators.required],
    numeroDocumento: ['', [Validators.required, Validators.minLength(6)]],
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
}
