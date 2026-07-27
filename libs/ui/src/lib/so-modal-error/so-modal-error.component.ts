import {
  Component,
  EventEmitter,
  HostListener,
  Input,
  Output,
  ChangeDetectionStrategy,
} from '@angular/core';

/**
 * Modal única de error del shell, parametrizada por origen.
 * Cualquier respuesta de servicio con codigo !== "0" debe mostrarla
 * (ver libs/data-access interceptor + libs/core ErrorModalStore).
 */
@Component({
  selector: 'so-modal-error',
  standalone: true,
  templateUrl: './so-modal-error.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './so-modal-error.component.css',
})
export class SoModalErrorComponent {
  @Input() open = false;
  @Input() codigo = '';
  @Input() mensaje = '';
  /** Microfrontend u origen que disparó el error, ej. "cuentas", "gestion" */
  @Input() origen = '';
  @Output() closed = new EventEmitter<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.open) {
      this.onClose();
    }
  }

  onClose(): void {
    this.closed.emit();
  }
}
