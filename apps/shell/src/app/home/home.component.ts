import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionStore } from '@soluciones-oficina/core';

@Component({
  standalone: true,
  imports: [RouterLink],
  selector: 'so-home',
  templateUrl: './home.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './home.component.css',
})
export class HomeComponent {
  readonly session = inject(SessionStore);
}
