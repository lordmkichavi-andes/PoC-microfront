import { Component, signal, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GestionMockService, HistorialCdt } from '@soluciones-oficina/data-access';

/** Informe de Oficinas: historial CDT (Gestión). */
@Component({
  standalone: true,
  imports: [CommonModule],
  selector: 'so-mf-gestion-entry',
  templateUrl: './entry.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './entry.component.css',
})
export class RemoteEntryComponent {
  readonly historial = signal<HistorialCdt[]>([]);

  private readonly gestionMock = inject(GestionMockService);

  constructor() {
    this.gestionMock.consultarHistorial().subscribe((res) => {
      if (res.codigo === '0') {
        this.historial.set(res.data);
      }
    });
  }
}
