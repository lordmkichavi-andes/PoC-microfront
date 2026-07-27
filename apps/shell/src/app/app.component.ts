import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterModule } from '@angular/router';
import { SoModalErrorComponent } from '@soluciones-oficina/ui';
import { ErrorModalStore, SessionStore } from '@soluciones-oficina/core';

@Component({
  standalone: true,
  imports: [RouterModule, RouterLink, RouterLinkActive, SoModalErrorComponent],
  selector: 'so-root',
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './app.component.css',
})
export class AppComponent {
  title = 'shell';

  readonly session = inject(SessionStore);
  readonly errorModal = inject(ErrorModalStore);
}
