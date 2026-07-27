import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GestionMockService, HistorialCdt } from '@soluciones-oficina/data-access';

/** Informe de Oficinas: historial CDT (Gestión). */
@Component({
  standalone: true,
  imports: [CommonModule],
  selector: 'so-mf-gestion-entry',
  templateUrl: './entry.component.html',
  styleUrl: './entry.component.css',
})
export class RemoteEntryComponent {
  readonly historial = signal<HistorialCdt[]>([]);

  constructor(private readonly gestionMock: GestionMockService) {
    this.gestionMock.consultarHistorial().subscribe((res) => {
      if (res.codigo === '0') {
        this.historial.set(res.data);
      }
    });
  }
}
