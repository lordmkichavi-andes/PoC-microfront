import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'so-stepper',
  standalone: true,
  templateUrl: './so-stepper.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './so-stepper.component.css',
})
export class SoStepperComponent {
  /** Etiquetas de cada paso, ej. ['Datos cliente', 'Producto', 'Documentos', 'Confirmación'] */
  @Input() steps: string[] = [];
  /** Índice del paso activo (0-based) */
  @Input() activeStep = 0;

  stepState(index: number): 'done' | 'active' | 'pending' {
    if (index < this.activeStep) return 'done';
    if (index === this.activeStep) return 'active';
    return 'pending';
  }
}
