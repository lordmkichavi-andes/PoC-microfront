import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { SoModalErrorComponent } from '@soluciones-oficina/ui';
import { ErrorModalStore, SessionStore } from '@soluciones-oficina/core';

@Component({
  standalone: true,
  imports: [CommonModule, RouterModule, RouterLink, RouterLinkActive, SoModalErrorComponent],
  selector: 'so-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  title = 'shell';

  constructor(readonly session: SessionStore, readonly errorModal: ErrorModalStore) {}
}
