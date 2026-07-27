import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'so-stepper',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './so-stepper.component.html',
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
