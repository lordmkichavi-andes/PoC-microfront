import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Modal única de error del shell, parametrizada por origen.
 * Cualquier respuesta de servicio con codigo !== "0" debe mostrarla
 * (ver libs/data-access interceptor + libs/core ErrorModalStore).
 */
@Component({
  selector: 'so-modal-error',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './so-modal-error.component.html',
  styleUrl: './so-modal-error.component.css',
})
export class SoModalErrorComponent {
  @Input() open = false;
  @Input() codigo = '';
  @Input() mensaje = '';
  /** Microfrontend u origen que disparó el error, ej. "cuentas", "gestion" */
  @Input() origen = '';
  @Output() closed = new EventEmitter<void>();

  onClose(): void {
    this.closed.emit();
  }
}
